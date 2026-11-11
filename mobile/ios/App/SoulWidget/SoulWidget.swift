// SOUL LEVELING — widgets de l'écran d'accueil et de l'écran verrouillé.
// Les données viennent de l'appli (WidgetBridgePlugin) via l'App Group partagé.
import AppIntents
import SwiftUI
import WidgetKit

let appGroup = "group.com.rocklee921.levelapp"

// MARK: - Données envoyées par l'appli

struct Mission: Codable, Hashable {
    var id: String? = nil
    var title: String
    var xp: Int
    var done: Bool
    var prio: Bool? = nil
}

struct Secret: Codable, Hashable {
    let hint: String
    let title: String
    let found: Bool
}

struct Boss: Codable, Hashable {
    var name = ""
    var hp = 0
    var max = 0
    var say = ""
}

struct Snapshot: Codable {
    var ymd = ""
    var day = 1
    var total = 100
    var pct = 0
    var done = 0
    var count = 0
    var validated = false
    var main: Mission? = nil
    var side: [Mission] = []
    var secret: Secret? = nil
    var boss: Boss? = nil
    var streak = 0
    var level = 1
    var rank = "E"
    var xpToday = 0
    var prioDone: Int? = nil
    var prioCount: Int? = nil
    var chapter: String? = nil

    static let sample = Snapshot(ymd: "", day: 12, total: 100, pct: 60, done: 3, count: 5, validated: false,
                                 main: Mission(title: "Séance de musculation", xp: 40, done: false),
                                 side: [Mission(title: "Lire 20 pages", xp: 20, done: true),
                                        Mission(title: "Zéro boisson sucrée", xp: 20, done: false),
                                        Mission(title: "Au lit à heure fixe", xp: 25, done: false)],
                                 secret: Secret(hint: "Une seule chose, sans distraction.", title: "", found: false),
                                 streak: 6, level: 8, rank: "D", xpToday: 85)

    static func load() -> Snapshot? {
        guard let data = UserDefaults(suiteName: appGroup)?.data(forKey: "snapshot") else { return nil }
        return try? JSONDecoder().decode(Snapshot.self, from: data)
    }

    /// Les données datent d'un autre jour : la journée en cours n'a pas encore été ouverte.
    var isStale: Bool {
        guard !ymd.isEmpty else { return false }
        let f = DateFormatter()
        f.calendar = Calendar(identifier: .gregorian)
        f.dateFormat = "yyyy-MM-dd"
        return f.string(from: .now) != ymd
    }

    var left: Int { max(0, count - done) }

    /// Coche une mission tout de suite dans le widget ; l'appli la validera pour de bon à sa prochaine ouverture.
    mutating func markDone(_ id: String) {
        var hit = false
        if main?.id == id, main?.done == false { main?.done = true; hit = true }
        for k in side.indices where side[k].id == id && !side[k].done { side[k].done = true; hit = true }
        guard hit else { return }
        done = min(count, done + 1)
        pct = count > 0 ? done * 100 / count : 0
        if let b = boss, b.hp > 0 { boss?.hp = b.hp - 1 }
    }
}

struct CompleteMissionIntent: AppIntent {
    static var title: LocalizedStringResource = "Valider la mission"
    @Parameter(title: "Mission") var id: String
    init() {}
    init(id: String) { self.id = id }

    func perform() async throws -> some IntentResult {
        let shared = UserDefaults(suiteName: appGroup)
        guard var snap = Snapshot.load() else { return .result() }
        snap.markDone(id)
        if let data = try? JSONEncoder().encode(snap) { shared?.set(data, forKey: "snapshot") }
        var pending = shared?.stringArray(forKey: "pendingDone") ?? []
        let key = "\(snap.ymd)|\(id)"
        if !pending.contains(key) { pending.append(key) }
        shared?.set(pending, forKey: "pendingDone")
        return .result()
    }
}

extension Snapshot {
    var streakAtRisk: Bool { !validated && streak > 0 && Calendar.current.component(.hour, from: .now) >= 18 }
}

// MARK: - Réglage du widget (appui long > Modifier le widget)

enum WidgetContent: String, AppEnum {
    case missions, main, side, progress, secret, streak, boss

    static var typeDisplayRepresentation: TypeDisplayRepresentation = "Contenu"
    static var caseDisplayRepresentations: [WidgetContent: DisplayRepresentation] = [
        .missions: "Missions à faire",
        .main: "Quêtes principales",
        .side: "Quêtes secondaires",
        .progress: "Avancée du jour",
        .secret: "Mission secrète",
        .streak: "Série et niveau",
        .boss: "Boss du jour",
    ]
}

struct SoulConfig: WidgetConfigurationIntent {
    static var title: LocalizedStringResource = "Soul Leveling"
    static var description = IntentDescription("Choisis ce que le widget affiche.")

    @Parameter(title: "Contenu", default: .missions)
    var content: WidgetContent
}

// MARK: - Chronologie

struct SoulEntry: TimelineEntry {
    let date: Date
    let snap: Snapshot
    let content: WidgetContent
    let empty: Bool
}

struct Provider: AppIntentTimelineProvider {
    func placeholder(in context: Context) -> SoulEntry {
        SoulEntry(date: .now, snap: .sample, content: .missions, empty: false)
    }

    func snapshot(for configuration: SoulConfig, in context: Context) async -> SoulEntry {
        SoulEntry(date: .now, snap: Snapshot.load() ?? .sample, content: configuration.content, empty: false)
    }

    func timeline(for configuration: SoulConfig, in context: Context) async -> Timeline<SoulEntry> {
        let snap = Snapshot.load()
        let entry = SoulEntry(date: .now, snap: snap ?? Snapshot(), content: configuration.content, empty: snap == nil)
        // Rafraîchit toutes les 30 min (alerte de série du soir) et juste après minuit (nouvelle journée).
        let midnight = Calendar.current.startOfDay(for: .now.addingTimeInterval(86_400))
        return Timeline(entries: [entry], policy: .after(min(midnight, .now.addingTimeInterval(1800))))
    }
}

// MARK: - Style

enum Palette {
    static let cyan = Color(red: 0.22, green: 0.84, blue: 1.0)
    static let blue = Color(red: 0.15, green: 0.39, blue: 1.0)
    static let text = Color(red: 0.91, green: 0.94, blue: 1.0)
    static let muted = Color(red: 0.54, green: 0.61, blue: 0.75)
    static let ember = Color(red: 1.0, green: 0.54, blue: 0.36)
    static let violet = Color(red: 0.77, green: 0.65, blue: 1.0)
    static let background = LinearGradient(colors: [Color(red: 0.05, green: 0.09, blue: 0.2), Color(red: 0.01, green: 0.02, blue: 0.06)],
                                           startPoint: .top, endPoint: .bottom)
}

struct Tag: View {
    let text: String
    var color: Color = Palette.cyan
    var body: some View {
        Text(text).font(.system(size: 9, weight: .semibold, design: .monospaced)).tracking(1.6).foregroundStyle(color)
    }
}

struct Ring: View {
    let pct: Int
    var size: CGFloat = 64
    var line: CGFloat = 7
    var body: some View {
        ZStack {
            Circle().stroke(Palette.text.opacity(0.12), lineWidth: line)
            Circle().trim(from: 0, to: CGFloat(pct) / 100)
                .stroke(AngularGradient(colors: [Palette.blue, Palette.cyan], center: .center), style: StrokeStyle(lineWidth: line, lineCap: .round))
                .rotationEffect(.degrees(-90))
                .shadow(color: Palette.cyan.opacity(0.6), radius: 4)
            Text("\(pct)%").font(.system(size: size * 0.26, weight: .heavy, design: .rounded)).foregroundStyle(Palette.text)
        }
        .frame(width: size, height: size)
    }
}

struct MissionRow: View {
    let mission: Mission
    var main = false
    var body: some View {
        if let id = mission.id, !mission.done {
            Button(intent: CompleteMissionIntent(id: id)) { row }.buttonStyle(.plain)
        } else { row }
    }
    var row: some View {
        HStack(spacing: 7) {
            Image(systemName: mission.done ? "checkmark.circle.fill" : (main ? "diamond.fill" : "circle"))
                .font(.system(size: main ? 11 : 12, weight: .bold))
                .foregroundStyle(mission.done ? Palette.cyan : (main ? Palette.cyan : Palette.muted))
            Text(mission.title)
                .font(.system(size: 12.5, weight: main ? .bold : .medium))
                .foregroundStyle(mission.done ? Palette.muted : Palette.text)
                .strikethrough(mission.done, color: Palette.muted)
                .lineLimit(1)
            Spacer(minLength: 2)
            Text("+\(mission.xp)").font(.system(size: 10, weight: .semibold, design: .monospaced)).foregroundStyle(Palette.cyan.opacity(mission.done ? 0.4 : 0.9))
        }
    }
}

// MARK: - Vues par contenu

struct EmptyState: View {
    let stale: Bool
    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            Tag(text: "[SYSTÈME]")
            Text(stale ? "Une nouvelle journée commence." : "Ouvre Soul Leveling pour afficher tes missions.")
                .font(.system(size: 14, weight: .bold)).foregroundStyle(Palette.text)
            if stale { Text("Ouvre l'appli pour la lancer.").font(.system(size: 11)).foregroundStyle(Palette.muted) }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
    }
}

struct MissionsView: View {
    let s: Snapshot
    @Environment(\.widgetFamily) var family
    var body: some View {
        switch family {
        case .systemSmall:
            VStack(alignment: .leading, spacing: 5) {
                Tag(text: "MISSION PRINCIPALE")
                if let main = s.main {
                    Text(main.title).font(.system(size: 15, weight: .heavy)).foregroundStyle(main.done ? Palette.muted : Palette.text)
                        .strikethrough(main.done).lineLimit(3)
                    Text(main.done ? "Accomplie" : "+\(main.xp) XP").font(.system(size: 10, weight: .semibold, design: .monospaced)).foregroundStyle(Palette.cyan)
                }
                Spacer(minLength: 0)
                HStack(spacing: 6) {
                    Ring(pct: s.pct, size: 30, line: 4)
                    Text("\(s.done)/\(s.count) missions").font(.system(size: 11, weight: .semibold)).foregroundStyle(Palette.muted)
                }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        default:
            let rows = family == .systemLarge ? 6 : 3
            VStack(alignment: .leading, spacing: family == .systemLarge ? 9 : 6) {
                HStack(alignment: .center, spacing: 12) {
                    Ring(pct: s.pct, size: family == .systemLarge ? 70 : 58, line: family == .systemLarge ? 8 : 6)
                    VStack(alignment: .leading, spacing: 3) {
                        Tag(text: "JOUR \(s.day)/\(s.total)")
                        Text(s.validated ? "Journée validée" : "Encore \(s.left) mission\(s.left > 1 ? "s" : "")")
                            .font(.system(size: 15, weight: .heavy)).foregroundStyle(Palette.text)
                        StreakLine(s: s)
                    }
                    Spacer(minLength: 0)
                }
                if let main = s.main { MissionRow(mission: main, main: true) }
                ForEach(Array(s.side.prefix(rows).enumerated()), id: \.offset) { _, m in MissionRow(mission: m) }
                if family == .systemLarge, let secret = s.secret {
                    Spacer(minLength: 0)
                    SecretBlock(secret: secret, compact: true)
                }
            }
        }
    }
}

struct StreakLine: View {
    let s: Snapshot
    var body: some View {
        if s.streakAtRisk {
            Label("Série de \(s.streak) j en danger", systemImage: "flame.fill").font(.system(size: 10.5, weight: .bold)).foregroundStyle(Palette.ember)
        } else if s.streak > 0 {
            Label("Série de \(s.streak) j", systemImage: "flame.fill").font(.system(size: 10.5, weight: .semibold)).foregroundStyle(Palette.cyan)
        }
    }
}

struct ProgressCard: View {
    let s: Snapshot
    @Environment(\.widgetFamily) var family
    var body: some View {
        if family == .systemSmall {
            VStack(spacing: 6) {
                Ring(pct: s.pct, size: 78, line: 8)
                Text(s.validated ? "Journée validée" : "Encore \(s.left)").font(.system(size: 12, weight: .bold)).foregroundStyle(Palette.text)
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity)
        } else {
            HStack(spacing: 16) {
                Ring(pct: s.pct, size: 92, line: 9)
                VStack(alignment: .leading, spacing: 5) {
                    Tag(text: "AVANCÉE DU JOUR")
                    Text("\(s.done) sur \(s.count) missions").font(.system(size: 16, weight: .heavy)).foregroundStyle(Palette.text)
                    Text("+\(s.xpToday) XP aujourd'hui").font(.system(size: 11.5, weight: .semibold, design: .monospaced)).foregroundStyle(Palette.cyan)
                    StreakLine(s: s)
                }
                Spacer(minLength: 0)
            }
        }
    }
}

struct SecretBlock: View {
    let secret: Secret
    var compact = false
    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            Tag(text: "MISSION SECRÈTE", color: Palette.violet)
            Text(secret.found ? secret.title : "? ? ?").font(.system(size: compact ? 13 : 18, weight: .heavy)).tracking(secret.found ? 0 : 3).foregroundStyle(Palette.text)
            Text(secret.found ? "Accomplie · +40 XP" : secret.hint).font(.system(size: 11)).foregroundStyle(Palette.muted).lineLimit(compact ? 1 : 3)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }
}

struct StreakView: View {
    let s: Snapshot
    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            HStack(spacing: 6) {
                Image(systemName: "flame.fill").font(.system(size: 20, weight: .bold)).foregroundStyle(s.streakAtRisk ? Palette.ember : Palette.cyan)
                Text("\(s.streak)").font(.system(size: 32, weight: .heavy, design: .rounded)).foregroundStyle(Palette.text)
                Text("jours").font(.system(size: 12, weight: .semibold)).foregroundStyle(Palette.muted)
            }
            Tag(text: "NIVEAU \(s.level) · RANG \(s.rank)")
            Text("+\(s.xpToday) XP aujourd'hui").font(.system(size: 11, weight: .semibold, design: .monospaced)).foregroundStyle(Palette.cyan)
            if s.streakAtRisk { Text("Valide ta journée avant minuit").font(.system(size: 10.5, weight: .bold)).foregroundStyle(Palette.ember) }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
    }
}

/// Boss du jour : une barre de vie en segments, qui se vide à chaque quête validée.
struct BossView: View {
    let boss: Boss
    @Environment(\.widgetFamily) var family
    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            Tag(text: boss.hp > 0 ? "BOSS DU JOUR" : "BOSS VAINCU")
            Text(boss.name).font(.system(size: family == .systemSmall ? 16 : 20, weight: .heavy)).foregroundStyle(Palette.text).lineLimit(2).minimumScaleFactor(0.8)
            HStack(spacing: 3) {
                ForEach(0..<max(boss.max, 1), id: \.self) { i in
                    Capsule().fill(i < boss.hp ? Palette.ember : Palette.muted.opacity(0.25)).frame(height: 8)
                }
            }
            Text(boss.hp > 0 ? "\(boss.hp) PV · 1 quête = 1 coup" : "Ouvre ton coffre dans l'appli")
                .font(.system(size: 10.5, weight: .bold, design: .monospaced)).foregroundStyle(boss.hp > 0 ? Palette.ember : Palette.cyan)
            if family != .systemSmall, !boss.say.isEmpty {
                Text("« \(boss.say) »").font(.system(size: 12).italic()).foregroundStyle(Palette.muted).lineLimit(2)
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
    }
}

// MARK: - Écran verrouillé

struct AccessoryView: View {
    let s: Snapshot
    let content: WidgetContent
    @Environment(\.widgetFamily) var family

    /// Quêtes principales : les prioritaires du jour, sinon la mission principale. Le reste est secondaire.
    var all: [Mission] { [s.main].compactMap { $0 } + s.side }
    var mains: [Mission] { all.contains { $0.prio == true } ? all.filter { $0.prio == true } : Array(all.prefix(1)) }
    var sides: [Mission] { all.filter { m in !mains.contains(m) } }
    var mainDone: Int { mains.filter(\.done).count }
    var sideDone: Int { max(0, s.done - mainDone) }
    var sideCount: Int { max(sides.count, s.count - mains.count) }
    var todo: [Mission] { mains.filter { !$0.done } + sides.filter { !$0.done } }
    var bossHp: Int { s.boss?.hp ?? 0 }

    var body: some View {
        switch family {
        case .accessoryCircular: circular
        case .accessoryInline: inline
        default: rectangular
        }
    }

    @ViewBuilder var circular: some View {
        ZStack {
            AccessoryWidgetBackground()
            switch content {
            case .streak:
                VStack(spacing: -1) { Image(systemName: "flame.fill").font(.system(size: 14, weight: .heavy)).widgetAccentable(); Text("\(s.streak)").font(.system(size: 24, weight: .heavy, design: .rounded)).minimumScaleFactor(0.6) }
            case .secret:
                VStack(spacing: 1) { Image(systemName: s.secret?.found == true ? "checkmark.seal.fill" : "eye.fill").font(.system(size: 20, weight: .heavy)).widgetAccentable(); Text(s.secret?.found == true ? "TROUVÉE" : "SECRET").font(.system(size: 9, weight: .heavy)) }
            case .boss:
                Gauge(value: Double(bossHp), in: 0...Double(max(s.boss?.max ?? 1, 1))) { Image(systemName: "bolt.heart.fill") } currentValueLabel: { Text(bossHp > 0 ? "\(bossHp)" : "KO").font(.system(size: 20, weight: .heavy, design: .rounded)) }
                    .gaugeStyle(.accessoryCircular).widgetAccentable()
            case .side:
                CircleCount(icon: "circle.circle", value: sideDone, total: sideCount)
            case .progress:
                CircleCount(icon: "bolt.fill", value: s.done, total: s.count)
            default:
                CircleCount(icon: "diamond.fill", value: mainDone, total: mains.count)
            }
        }
    }

    var inline: some View {
        switch content {
        case .secret: return Text(s.secret?.found == true ? "Mission secrète accomplie" : "Secrète : \(s.secret?.hint ?? "")")
        case .boss: return Text(bossHp > 0 ? "\(s.boss?.name ?? "Boss") · \(bossHp) PV" : "Boss du jour vaincu")
        case .streak: return Text("Série de \(s.streak) j · Niveau \(s.level)")
        default:
            if let next = todo.first { return Text("\(next.prio == true || mains.contains(next) ? "◆" : "○") \(next.title)") }
            return Text("Jour \(s.day) · journée réussie")
        }
    }

    @ViewBuilder var rectangular: some View {
        switch content {
        case .secret:
            VStack(alignment: .leading, spacing: 1) {
                Label(s.secret?.found == true ? "SECRÈTE TROUVÉE" : "MISSION SECRÈTE", systemImage: "eye.fill").font(.system(size: 12, weight: .heavy)).widgetAccentable()
                Text(s.secret?.found == true ? (s.secret?.title ?? "") : (s.secret?.hint ?? "Ouvre l'appli")).font(.system(size: 15, weight: .bold)).lineLimit(3).minimumScaleFactor(0.8)
            }.frame(maxWidth: .infinity, alignment: .leading)
        case .boss:
            VStack(alignment: .leading, spacing: 3) {
                Label(bossHp > 0 ? "BOSS · \(bossHp) PV" : "BOSS VAINCU", systemImage: "bolt.heart.fill").font(.system(size: 12, weight: .heavy)).widgetAccentable()
                Text(s.boss?.name ?? "").font(.system(size: 16, weight: .heavy)).lineLimit(1).minimumScaleFactor(0.7)
                HStack(spacing: 2) { ForEach(0..<max(s.boss?.max ?? 1, 1), id: \.self) { i in Capsule().fill(i < bossHp ? Color.primary : Color.primary.opacity(0.25)).frame(height: 8) } }
                Text(bossHp > 0 ? "1 quête principale = 1 coup" : "Ouvre ton coffre").font(.system(size: 11, weight: .bold))
            }.frame(maxWidth: .infinity, alignment: .leading)
        case .streak:
            VStack(alignment: .leading, spacing: 0) {
                Label("SÉRIE · RANG \(s.rank)", systemImage: "flame.fill").font(.system(size: 12, weight: .heavy)).widgetAccentable()
                Text("\(s.streak) jour\(s.streak > 1 ? "s" : "")").font(.system(size: 26, weight: .heavy, design: .rounded))
                Text("Niveau \(s.level) · +\(s.xpToday) XP").font(.system(size: 12, weight: .bold))
            }.frame(maxWidth: .infinity, alignment: .leading)
        case .main:
            QuestList(title: "PRINCIPALES", icon: "diamond.fill", done: mainDone, total: mains.count,
                      rows: mains.filter { !$0.done }, isMain: { _ in true }, finished: "Principales accomplies")
        case .side:
            QuestList(title: "SECONDAIRES", icon: "circle.circle", done: sideDone, total: sideCount,
                      rows: sides.filter { !$0.done }, isMain: { _ in false }, finished: "Secondaires accomplies")
        default:
            QuestList(title: "JOUR \(s.day)", icon: "diamond.fill", done: s.done, total: s.count, rows: todo,
                      isMain: { m in mains.contains(m) }, finished: s.validated ? "Journée validée" : "Tout est fait",
                      extra: "◆ \(mainDone)/\(mains.count)  ○ \(sideDone)/\(sideCount)")
        }
    }
}

/// Cercle de l'écran verrouillé : une icône et un compte en gros.
struct CircleCount: View {
    let icon: String
    let value: Int
    let total: Int
    var body: some View {
        Gauge(value: Double(value), in: 0...Double(max(total, 1))) { EmptyView() } currentValueLabel: {
            VStack(spacing: -2) {
                Image(systemName: value >= total && total > 0 ? "checkmark" : icon).font(.system(size: 11, weight: .heavy))
                Text("\(value)/\(total)").font(.system(size: 17, weight: .heavy, design: .rounded)).minimumScaleFactor(0.6)
            }
        }
        .gaugeStyle(.accessoryCircularCapacity).widgetAccentable()
    }
}

/// Bloc rectangulaire : ce qu'il reste à faire, en gros, sans les quêtes déjà barrées.
struct QuestList: View {
    let title: String
    let icon: String
    let done: Int
    let total: Int
    let rows: [Mission]
    let isMain: (Mission) -> Bool
    let finished: String
    var extra = ""
    var body: some View {
        VStack(alignment: .leading, spacing: 1) {
            HStack(spacing: 4) {
                Text(title).font(.system(size: 12, weight: .black))
                Text(extra.isEmpty ? "\(done)/\(total)" : extra).font(.system(size: 12, weight: .heavy, design: .rounded))
                Spacer(minLength: 0)
            }.widgetAccentable()
            if rows.isEmpty {
                Label(finished, systemImage: "checkmark.seal.fill").font(.system(size: 17, weight: .heavy)).lineLimit(2).minimumScaleFactor(0.7)
            } else {
                ForEach(Array(rows.prefix(3).enumerated()), id: \.offset) { _, m in
                    HStack(spacing: 5) {
                        Image(systemName: isMain(m) ? "diamond.fill" : "circle").font(.system(size: isMain(m) ? 10 : 9, weight: .heavy)).widgetAccentable()
                        Text(m.title).font(.system(size: 15, weight: isMain(m) ? .heavy : .semibold)).lineLimit(1).minimumScaleFactor(0.75)
                    }
                }
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    }
}

// MARK: - Widget

struct SoulWidgetView: View {
    let entry: SoulEntry
    @Environment(\.widgetFamily) var family
    var body: some View {
        Group {
            if [.accessoryCircular, .accessoryRectangular, .accessoryInline].contains(family) {
                AccessoryView(s: entry.snap, content: entry.content)
            } else if entry.empty || entry.snap.isStale {
                EmptyState(stale: entry.snap.isStale)
            } else {
                switch entry.content {
                case .missions, .main, .side: MissionsView(s: entry.snap)
                case .progress: ProgressCard(s: entry.snap)
                case .secret: if let secret = entry.snap.secret { SecretBlock(secret: secret) } else { EmptyState(stale: false) }
                case .streak: StreakView(s: entry.snap)
                case .boss: if let boss = entry.snap.boss { BossView(boss: boss) } else { EmptyState(stale: false) }
                }
            }
        }
        .containerBackground(for: .widget) {
            if [.accessoryCircular, .accessoryRectangular, .accessoryInline].contains(family) { Color.clear } else { Palette.background }
        }
    }
}

struct SoulWidget: Widget {
    var body: some WidgetConfiguration {
        AppIntentConfiguration(kind: "SoulWidget", intent: SoulConfig.self, provider: Provider()) { entry in
            SoulWidgetView(entry: entry)
        }
        .configurationDisplayName("Soul Leveling")
        .description("Tes missions, ton avancée et ta série, sans ouvrir l'appli.")
        .supportedFamilies([.systemSmall, .systemMedium, .systemLarge, .accessoryCircular, .accessoryRectangular, .accessoryInline])
    }
}

@main
struct SoulWidgetBundle: WidgetBundle {
    var body: some Widget {
        SoulWidget()
        SeanceLiveWidget()
        DayLiveWidget()
    }
}
