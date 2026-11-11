import ActivityKit
import AppIntents
import Foundation
import UserNotifications

// Partagé entre l'appli et le widget : la séance en cours, sa Live Activity et le bouton « Terminé ».
// L'état vit dans le groupe partagé pour que l'écran verrouillé avance même quand l'appli dort.

let seanceGroup = "group.com.rocklee921.levelapp"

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
