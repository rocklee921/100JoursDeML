import ActivityKit
import AppIntents
import SwiftUI
import WidgetKit

/// Écran verrouillé et Dynamic Island pendant une séance : étape, chrono et bouton façon Thermomix.
struct SeanceLiveWidget: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: SeanceAttributes.self) { context in
            SeanceLockView(title: context.attributes.title, state: context.state)
                .activityBackgroundTint(Color(red: 0.03, green: 0.05, blue: 0.12))
                .activitySystemActionForegroundColor(Palette.text)
        } dynamicIsland: { context in
            DynamicIsland {
                DynamicIslandExpandedRegion(.leading) {
                    Text(context.state.phase == "rest" ? "REPOS" : "ÉTAPE \(context.state.index + 1)/\(context.state.count)")
                        .font(.caption2.weight(.heavy)).foregroundStyle(Palette.cyan)
                }
                DynamicIslandExpandedRegion(.trailing) { SeanceClock(state: context.state).font(.title3.monospacedDigit().weight(.bold)) }
                DynamicIslandExpandedRegion(.bottom) {
                    VStack(alignment: .leading, spacing: 8) {
                        Text(context.state.step).font(.headline).foregroundStyle(Palette.text).lineLimit(2)
                        if !context.state.sub.isEmpty { Text(context.state.sub).font(.caption.weight(.bold)).foregroundStyle(Palette.cyan).lineLimit(1) }
                        SeanceSegments(state: context.state)
                        SeanceButton(state: context.state)
                    }
                }
            } compactLeading: {
                Text("\(min(context.state.index + 1, context.state.count))/\(context.state.count)").font(.caption.weight(.bold)).foregroundStyle(Palette.cyan)
            } compactTrailing: {
                SeanceClock(state: context.state).font(.caption.monospacedDigit().weight(.bold)).frame(maxWidth: 52)
            } minimal: {
                Image(systemName: context.state.phase == "rest" ? "hourglass" : "bolt.fill").foregroundStyle(Palette.cyan)
            }
        }
    }
}

struct SeanceClock: View {
    let state: SeanceAttributes.ContentState
    var body: some View {
        if let end = state.end, end > Date() {
            Text(timerInterval: Date()...end, countsDown: true).foregroundStyle(state.phase == "rest" ? Palette.ember : Palette.cyan)
        } else if state.phase == "fin" {
            Image(systemName: "checkmark").foregroundStyle(Palette.cyan)
        } else {
            Image(systemName: state.phase == "rest" ? "play.fill" : "bolt.fill").foregroundStyle(Palette.cyan)
        }
    }
}

struct SeanceButton: View {
    let state: SeanceAttributes.ContentState
    var body: some View {
        if state.phase == "fin" {
            Text("Ouvre l'appli pour valider ta récompense").font(.caption).foregroundStyle(Palette.muted)
        } else {
            Button(intent: SeanceNextIntent()) {
                Text(state.phase == "rest" ? "Passer le repos" : "Terminé")
                    .font(.subheadline.weight(.heavy)).foregroundStyle(.white).frame(maxWidth: .infinity).padding(.vertical, 6)
            }
            .buttonStyle(.borderedProminent)
            .tint(state.phase == "rest" ? Palette.ember : Palette.blue)
        }
    }
}

/// Une case par étape : ce qui est fait passe en couleur, l'étape en cours est soulignée.
struct SeanceSegments: View {
    let state: SeanceAttributes.ContentState
    var body: some View {
        if state.count <= 30 {
            HStack(spacing: 2) {
                ForEach(0..<max(state.count, 1), id: \.self) { i in
                    Capsule().fill(i < state.done ? Color(red: 0.29, green: 0.87, blue: 0.5) : i == state.done ? Palette.cyan : Palette.muted.opacity(0.25))
                        .frame(height: 5)
                }
            }
        } else {
            ProgressView(value: Double(state.done), total: Double(max(state.count, 1))).tint(Color(red: 0.29, green: 0.87, blue: 0.5))
        }
    }
}

struct SeanceLockView: View {
    let title: String
    let state: SeanceAttributes.ContentState
    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            HStack {
                Text("[SYSTÈME] \(title.uppercased())").font(.caption2.weight(.heavy)).foregroundStyle(Palette.cyan).lineLimit(1)
                Spacer()
                Text(state.phase == "fin" ? "TERMINÉ" : state.phase == "rest" ? "REPOS" : "\(state.index + 1)/\(state.count)")
                    .font(.caption2.weight(.heavy)).foregroundStyle(Palette.muted)
            }
            HStack(alignment: .center, spacing: 12) {
                VStack(alignment: .leading, spacing: 2) {
                    Text(state.phase == "fin" ? "Séance terminée" : (state.phase == "rest" ? "Ensuite : " : "") + state.step)
                        .font(.headline).foregroundStyle(Palette.text).lineLimit(state.breath.isEmpty ? 2 : 1)
                    if !state.sub.isEmpty && state.phase != "fin" { Text(state.sub).font(.subheadline.weight(.bold)).foregroundStyle(Palette.cyan).lineLimit(1) }
                }
                Spacer(minLength: 0)
                SeanceClock(state: state).font(.title.monospacedDigit().weight(.heavy)).frame(maxWidth: 110, alignment: .trailing)
            }
            if state.phase != "fin" && (!state.cue.isEmpty || !state.breath.isEmpty) {
                VStack(alignment: .leading, spacing: 1) {
                    if !state.cue.isEmpty { Label(state.cue, systemImage: "figure.strengthtraining.traditional").lineLimit(1) }
                    if !state.breath.isEmpty { Label(state.breath, systemImage: "wind").lineLimit(1) }
                }
                .font(.caption2).foregroundStyle(Palette.muted).labelStyle(.titleAndIcon)
            }
            SeanceSegments(state: state)
            SeanceButton(state: state)
        }
        .padding(12)
    }
}

// MARK: - Quête du jour

enum DayInk {
    static let gold = Color(red: 1.0, green: 0.78, blue: 0.32)
    static let green = Color(red: 0.29, green: 0.87, blue: 0.5)
}

/// Grande bannière de l'écran verrouillé : les quêtes principales puis secondaires qui restent, à cocher d'un geste.
@available(iOS 17.0, *)
struct DayLiveWidget: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: DayAttributes.self) { context in
            DayLockView(state: context.state)
                .activityBackgroundTint(Color(red: 0.02, green: 0.03, blue: 0.08).opacity(0.92))
                .activitySystemActionForegroundColor(Palette.text)
        } dynamicIsland: { context in
            let st = context.state, next = st.quests.first { !$0.done && $0.main } ?? st.quests.first { !$0.done }
            return DynamicIsland {
                DynamicIslandExpandedRegion(.leading) {
                    Text("JOUR \(st.day)").font(.caption.weight(.black)).foregroundStyle(DayInk.gold)
                }
                DynamicIslandExpandedRegion(.trailing) {
                    Text("\(st.done)/\(st.count)").font(.caption.weight(.black).monospacedDigit()).foregroundStyle(Palette.cyan)
                }
                DynamicIslandExpandedRegion(.bottom) {
                    if let next { DayRow(q: next, big: true) } else { Label("Journée accomplie", systemImage: "checkmark.seal.fill").font(.headline).foregroundStyle(DayInk.green) }
                }
            } compactLeading: {
                Image(systemName: "diamond.fill").foregroundStyle(DayInk.gold)
            } compactTrailing: {
                Text("\(st.done)/\(st.count)").font(.caption.weight(.heavy).monospacedDigit()).foregroundStyle(Palette.cyan)
            } minimal: {
                Text("\(st.count - st.done)").font(.caption.weight(.heavy)).foregroundStyle(DayInk.gold)
            }
        }
    }
}

@available(iOS 17.0, *)
struct DayRow: View {
    let q: DayAttributes.Quest
    var big = false
    var body: some View {
        Button(intent: DayQuestIntent(id: q.id)) {
            HStack(spacing: 9) {
                Image(systemName: q.main ? "diamond.fill" : "circle.fill")
                    .font(.system(size: q.main ? 11 : 7, weight: .black)).foregroundStyle(q.main ? DayInk.gold : Palette.cyan).frame(width: 12)
                Text(q.title).font(.system(size: big ? 17 : 16, weight: q.main ? .heavy : .semibold)).foregroundStyle(Palette.text)
                    .lineLimit(1).minimumScaleFactor(0.8)
                Spacer(minLength: 4)
                Image(systemName: "circle").font(.system(size: 21, weight: .medium)).foregroundStyle((q.main ? DayInk.gold : Palette.cyan).opacity(0.9))
            }
            .padding(.vertical, 3)
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
    }
}

@available(iOS 17.0, *)
struct DayLockView: View {
    let state: DayAttributes.ContentState
    var mains: [DayAttributes.Quest] { state.quests.filter(\.main) }
    var sides: [DayAttributes.Quest] { state.quests.filter { !$0.main } }
    var todo: [DayAttributes.Quest] { mains.filter { !$0.done } + sides.filter { !$0.done } }
    var mainDone: Int { mains.filter(\.done).count }
    var sideDone: Int { max(0, state.done - mainDone) }
    var sideCount: Int { max(sides.count, state.count - mains.count) }

    var body: some View {
        VStack(alignment: .leading, spacing: 5) {
            HStack(spacing: 6) {
                Text("[SYSTÈME] JOUR \(state.day)").font(.system(size: 12, weight: .black)).foregroundStyle(Palette.cyan)
                if !state.chapter.isEmpty { Text(state.chapter.uppercased()).font(.system(size: 10, weight: .heavy)).foregroundStyle(Palette.muted).lineLimit(1) }
                Spacer(minLength: 0)
                Label("\(mainDone)/\(mains.count)", systemImage: "diamond.fill").foregroundStyle(DayInk.gold)
                Label("\(sideDone)/\(sideCount)", systemImage: "circle.fill").foregroundStyle(Palette.cyan)
            }
            .font(.system(size: 12, weight: .heavy).monospacedDigit())
            .labelStyle(DayLabel())
            // Une case par quête : principales en or, secondaires en bleu, faites en vert.
            HStack(spacing: 3) {
                ForEach(Array((mains + sides).enumerated()), id: \.offset) { _, q in
                    Capsule().fill(q.done ? DayInk.green : (q.main ? DayInk.gold : Palette.cyan).opacity(0.3)).frame(height: 5)
                }
            }
            if todo.isEmpty {
                HStack(spacing: 10) {
                    Image(systemName: "checkmark.seal.fill").font(.system(size: 30, weight: .bold)).foregroundStyle(DayInk.green)
                    VStack(alignment: .leading, spacing: 1) {
                        Text(state.validated ? "Journée validée" : "Tout est fait").font(.system(size: 19, weight: .black)).foregroundStyle(Palette.text)
                        Text("Ouvre l'appli pour encaisser ton XP.").font(.system(size: 12, weight: .semibold)).foregroundStyle(Palette.muted)
                    }
                }
                .padding(.vertical, 6)
            } else {
                if mains.allSatisfy(\.done) {
                    Label("Principales accomplies", systemImage: "checkmark.seal.fill").font(.system(size: 12, weight: .heavy)).foregroundStyle(DayInk.green)
                }
                VStack(alignment: .leading, spacing: 0) {
                    ForEach(todo.prefix(mains.allSatisfy(\.done) ? 3 : 4), id: \.id) { q in DayRow(q: q) }
                }
                if todo.count > 4 { Text("+\(todo.count - 4) dans l'appli").font(.system(size: 11, weight: .bold)).foregroundStyle(Palette.muted) }
            }
        }
        .padding(.horizontal, 14)
        .padding(.vertical, 11)
    }
}

struct DayLabel: LabelStyle {
    func makeBody(configuration: Configuration) -> some View {
        HStack(spacing: 3) { configuration.icon.font(.system(size: 8, weight: .black)); configuration.title }
    }
}
