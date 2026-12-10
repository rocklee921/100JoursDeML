import ActivityKit
import AppIntents
import Foundation
import UserNotifications
import WidgetKit

// Partagé entre l'appli et le widget : la séance en cours, sa Live Activity et le bouton « Terminé ».
// L'état vit dans le groupe partagé pour que l'écran verrouillé avance même quand l'appli dort.

let seanceGroup = "group.com.molabs.soulleveling"

@available(iOS 17.0, *)
struct SeanceAttributes: ActivityAttributes {
    struct ContentState: Codable, Hashable {
        var step: String
        var sub: String
        var index: Int
        var count: Int
        var phase: String
        var end: Date?
        var next: String
        var cue = ""
        var breath = ""
        var done = 0
    }
    var title: String
    var kind: String
}

struct SeanceStep: Codable {
    var t: String
    var s: String
    var sec: Int
    var rest: Int
    var auto: Bool?
    var cue: String?
    var br: String?
}

struct SeanceSaved: Codable {
    var title: String
    var kind: String
    var steps: [SeanceStep]
    var index: Int
    var phase: String
    var end: Double?
    var seq: Int
}

@available(iOS 17.0, *)
enum SeanceStore {
    static let key = "seance"
    static let noteId = "seance-timer"

    static func load() -> SeanceSaved? {
        guard let data = UserDefaults(suiteName: seanceGroup)?.data(forKey: key) else { return nil }
        return try? JSONDecoder().decode(SeanceSaved.self, from: data)
    }

    static func save(_ s: SeanceSaved?) {
        let d = UserDefaults(suiteName: seanceGroup)
        if let s, let data = try? JSONEncoder().encode(s) { d?.set(data, forKey: key) } else { d?.removeObject(forKey: key) }
    }

    static func content(_ s: SeanceSaved) -> SeanceAttributes.ContentState {
        let i = min(max(s.index, 0), max(s.steps.count - 1, 0))
        let cur = s.steps.isEmpty ? SeanceStep(t: "", s: "", sec: 0, rest: 0, auto: nil, cue: nil, br: nil) : s.steps[i]
        let nextStep = s.phase == "rest" ? i + 1 : i + 1
        let next = nextStep < s.steps.count ? s.steps[nextStep].t : ""
        let end = s.end.map { Date(timeIntervalSince1970: $0 / 1000) }
        if s.phase == "rest" {
            let up = nextStep < s.steps.count ? s.steps[nextStep] : cur
            return .init(step: next, sub: up.s, index: nextStep, count: s.steps.count, phase: "rest", end: end, next: next,
                         cue: "", breath: up.br ?? "", done: i + 1)
        }
        return .init(step: cur.t, sub: cur.s, index: i, count: s.steps.count, phase: s.phase, end: end, next: next,
                     cue: cur.cue ?? "", breath: cur.br ?? "", done: s.phase == "fin" ? s.steps.count : i)
    }

    /// Bouton de l'écran verrouillé : termine l'étape, lance le repos ou passe à la suite.
    static func advance() async {
        guard var s = load(), !s.steps.isEmpty else { return }
        let last = s.index >= s.steps.count - 1
        if s.phase == "step" {
            if last { s.phase = "fin"; s.end = nil }
            else if s.steps[s.index].rest > 0 {
                s.phase = "rest"
                s.end = (Date().timeIntervalSince1970 + Double(s.steps[s.index].rest)) * 1000
            } else { goTo(&s, s.index + 1) }
        } else if s.phase == "rest" {
            goTo(&s, s.index + 1)
        }
        s.seq += 1
        save(s)
        await push(s, notify: true)
    }

    /// Étape suivante ; une étape minutée automatique lance son chrono tout de suite.
    static func goTo(_ s: inout SeanceSaved, _ i: Int) {
        s.index = min(i, s.steps.count - 1); s.phase = "step"; s.end = nil
        let st = s.steps[s.index]
        if st.auto == true && st.sec > 0 { s.end = (Date().timeIntervalSince1970 + Double(st.sec)) * 1000 }
    }

    static func push(_ s: SeanceSaved, notify: Bool) async {
        let state = content(s)
        for activity in Activity<SeanceAttributes>.activities {
            await activity.update(ActivityContent(state: state, staleDate: nil))
        }
        let center = UNUserNotificationCenter.current()
        center.removePendingNotificationRequests(withIdentifiers: [noteId])
        guard notify, let end = state.end, end.timeIntervalSinceNow > 1 else { return }
        let note = UNMutableNotificationContent()
        note.title = s.phase == "rest" ? "[SYSTÈME] Repos terminé" : "[SYSTÈME] Minuteur terminé"
        note.body = s.phase == "rest" ? "Ensuite : \(state.step)" : "Passe à l'étape suivante."
        note.sound = .default
        note.interruptionLevel = .timeSensitive
        let trigger = UNTimeIntervalNotificationTrigger(timeInterval: end.timeIntervalSinceNow, repeats: false)
        try? await center.add(UNNotificationRequest(identifier: noteId, content: note, trigger: trigger))
    }

    static func start(_ s: SeanceSaved, notify: Bool) async -> Bool {
        save(s)
        for activity in Activity<SeanceAttributes>.activities { await activity.end(nil, dismissalPolicy: .immediate) }
        guard ActivityAuthorizationInfo().areActivitiesEnabled else { return false }
        do {
            _ = try Activity.request(attributes: SeanceAttributes(title: s.title, kind: s.kind), content: ActivityContent(state: content(s), staleDate: nil), pushType: nil)
        } catch { return false }
        await push(s, notify: notify)
        return true
    }

    static func end() async {
        save(nil)
        UNUserNotificationCenter.current().removePendingNotificationRequests(withIdentifiers: [noteId])
        for activity in Activity<SeanceAttributes>.activities { await activity.end(nil, dismissalPolicy: .immediate) }
    }
}

@available(iOS 17.0, *)
struct SeanceNextIntent: LiveActivityIntent {
    static var title: LocalizedStringResource = "Étape suivante"
    init() {}
    func perform() async throws -> some IntentResult {
        await SeanceStore.advance()
        return .result()
    }
}

// MARK: - Quête du jour : grande bannière de l'écran verrouillé, cochable sans ouvrir l'appli

@available(iOS 17.0, *)
struct DayAttributes: ActivityAttributes {
    struct Quest: Codable, Hashable {
        var id: String
        var title: String
        var done: Bool
        var main: Bool
    }
    struct ContentState: Codable, Hashable {
        var day: Int
        var chapter: String
        var quests: [Quest]
        var done: Int
        var count: Int
        var boss: Int
        var bossMax: Int
        var validated: Bool
    }
    var ymd: String
}

@available(iOS 17.0, *)
enum DayLive {
    /// Lit l'instantané envoyé par l'appli (le même que celui des widgets).
    static func state(_ data: Data) -> (String, DayAttributes.ContentState)? {
        guard let o = try? JSONSerialization.jsonObject(with: data) as? [String: Any], let ymd = o["ymd"] as? String else { return nil }
        let raw = ([o["main"]].compactMap { $0 as? [String: Any] }) + ((o["side"] as? [[String: Any]]) ?? [])
        let anyPrio = raw.contains { $0["prio"] as? Bool == true }
        let quests = raw.enumerated().compactMap { k, q -> DayAttributes.Quest? in
            guard let id = q["id"] as? String, let t = q["title"] as? String else { return nil }
            return .init(id: id, title: t, done: q["done"] as? Bool ?? false, main: anyPrio ? q["prio"] as? Bool == true : k == 0)
        }
        let boss = o["boss"] as? [String: Any]
        return (ymd, .init(day: o["day"] as? Int ?? 1, chapter: o["chapter"] as? String ?? "", quests: quests,
                           done: o["done"] as? Int ?? 0, count: o["count"] as? Int ?? quests.count,
                           boss: boss?["hp"] as? Int ?? 0, bossMax: boss?["max"] as? Int ?? 0, validated: o["validated"] as? Bool ?? false))
    }

    /// Démarre la bannière du jour ou la met à jour ; une nouvelle journée en remplace l'ancienne.
    static func sync(_ data: Data, enabled: Bool) async {
        let acts = Activity<DayAttributes>.activities
        guard enabled, let (ymd, st) = state(data) else {
            for a in acts { await a.end(nil, dismissalPolicy: .immediate) }
            return
        }
        let midnight = Calendar.current.startOfDay(for: .now.addingTimeInterval(86_400))
        if let a = acts.first(where: { $0.attributes.ymd == ymd && $0.activityState == .active }) {
            await a.update(ActivityContent(state: st, staleDate: midnight))
            for o in acts where o.id != a.id { await o.end(nil, dismissalPolicy: .immediate) }
            return
        }
        for a in acts { await a.end(nil, dismissalPolicy: .immediate) }
        guard ActivityAuthorizationInfo().areActivitiesEnabled else { return }
        _ = try? Activity.request(attributes: DayAttributes(ymd: ymd), content: ActivityContent(state: st, staleDate: midnight), pushType: nil)
    }

    /// Coche une quête depuis l'écran verrouillé : l'instantané avance tout de suite, l'appli valide à sa prochaine ouverture.
    static func complete(_ id: String) async {
        let shared = UserDefaults(suiteName: seanceGroup)
        guard let data = shared?.data(forKey: "snapshot"), var o = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
              let ymd = o["ymd"] as? String else { return }
        var hit = false, prio = false
        if var m = o["main"] as? [String: Any], m["id"] as? String == id, m["done"] as? Bool != true {
            m["done"] = true; hit = true; prio = m["prio"] as? Bool == true; o["main"] = m
        }
        if var side = o["side"] as? [[String: Any]] {
            for k in side.indices where side[k]["id"] as? String == id && side[k]["done"] as? Bool != true {
                side[k]["done"] = true; hit = true; prio = side[k]["prio"] as? Bool == true
            }
            o["side"] = side
        }
        guard hit else { return }
        let count = o["count"] as? Int ?? 0, done = min(count, (o["done"] as? Int ?? 0) + 1)
        o["done"] = done
        o["pct"] = count > 0 ? done * 100 / count : 0
        if prio { o["prioDone"] = (o["prioDone"] as? Int ?? 0) + 1 }
        if var b = o["boss"] as? [String: Any], let hp = b["hp"] as? Int, hp > 0, prio || (o["prioCount"] as? Int ?? 0) == 0 { b["hp"] = hp - 1; o["boss"] = b }
        guard let out = try? JSONSerialization.data(withJSONObject: o) else { return }
        shared?.set(out, forKey: "snapshot")
        var pending = shared?.stringArray(forKey: "pendingDone") ?? []
        if !pending.contains("\(ymd)|\(id)") { pending.append("\(ymd)|\(id)") }
        shared?.set(pending, forKey: "pendingDone")
        WidgetCenter.shared.reloadAllTimelines()
        if let (_, st) = state(out) {
            for a in Activity<DayAttributes>.activities where a.attributes.ymd == ymd { await a.update(ActivityContent(state: st, staleDate: a.content.staleDate)) }
        }
    }
}

@available(iOS 17.0, *)
struct DayQuestIntent: LiveActivityIntent {
    static var title: LocalizedStringResource = "Quête accomplie"
    @Parameter(title: "Quête") var id: String
    init() {}
    init(id: String) { self.id = id }
    func perform() async throws -> some IntentResult {
        await DayLive.complete(id)
        return .result()
    }
}
