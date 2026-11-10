import Capacitor
import SwiftUI
#if canImport(AlarmKit)
import AlarmKit
#endif

/// Programme le réveil du Système comme une vraie alarme (sonne même en silencieux, iOS 26 et plus).
@objc(AlarmPlugin)
public class AlarmPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "AlarmPlugin"
    public let jsName = "SystemAlarm"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "set", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "clear", returnType: CAPPluginReturnPromise)
    ]
    private let storeKey = "systemAlarmID"

    @objc func set(_ call: CAPPluginCall) {
        guard #available(iOS 26.0, *) else { call.resolve(["ok": false, "reason": "unsupported"]); return }
        let hour = call.getInt("hour") ?? 7, minute = call.getInt("minute") ?? 0
        let title = call.getString("title") ?? "Réveil"
        Task {
            do {
                let manager = AlarmManager.shared
                // L'état lu trop tôt peut être faux : on redemande tant que ce n'est pas autorisé (sans effet si déjà refusé).
                var state = manager.authorizationState
                if state != .authorized { state = try await manager.requestAuthorization() }
                guard state == .authorized else { call.resolve(["ok": false, "reason": "denied"]); return }
                self.cancelStored()
                let stop = AlarmButton(text: "Je suis debout", textColor: .white, systemImageName: "figure.stand")
                let alert = AlarmPresentation.Alert(title: LocalizedStringResource(stringLiteral: title), stopButton: stop)
                let attributes = AlarmAttributes<SystemAlarmData>(presentation: AlarmPresentation(alert: alert), tintColor: .blue)
                let days: [Locale.Weekday] = [.monday, .tuesday, .wednesday, .thursday, .friday, .saturday, .sunday]
                let schedule = Alarm.Schedule.relative(.init(time: .init(hour: hour, minute: minute), repeats: .weekly(days)))
                let id = UUID()
                _ = try await manager.schedule(id: id, configuration: .alarm(schedule: schedule, attributes: attributes))
                UserDefaults.standard.set(id.uuidString, forKey: self.storeKey)
                call.resolve(["ok": true])
            } catch {
                call.resolve(["ok": false, "reason": "\(error)"])
            }
        }
    }

    @objc func clear(_ call: CAPPluginCall) {
        if #available(iOS 26.0, *) { cancelStored() }
        call.resolve(["ok": true])
    }

    @available(iOS 26.0, *)
    private func cancelStored() {
        if let raw = UserDefaults.standard.string(forKey: storeKey), let id = UUID(uuidString: raw) {
            try? AlarmManager.shared.cancel(id: id)
        }
        UserDefaults.standard.removeObject(forKey: storeKey)
    }
}

@available(iOS 26.0, *)
struct SystemAlarmData: AlarmMetadata {}
