import Capacitor
import WidgetKit

/// Reçoit l'état du jour depuis l'appli web et le met à disposition des widgets.
@objc(WidgetBridgePlugin)
public class WidgetBridgePlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "WidgetBridgePlugin"
    public let jsName = "WidgetBridge"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "update", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "pending", returnType: CAPPluginReturnPromise)
    ]

    @objc func update(_ call: CAPPluginCall) {
        guard let json = call.getString("json"), let data = json.data(using: .utf8),
              let shared = UserDefaults(suiteName: "group.com.rocklee921.levelapp") else {
            call.reject("Données du widget invalides")
            return
        }
        shared.set(data, forKey: "snapshot")
        WidgetCenter.shared.reloadAllTimelines()
        let live = call.getBool("live") ?? false
        if #available(iOS 17.0, *) {
            Task { await DayLive.sync(data, enabled: live); call.resolve() }
        } else { call.resolve() }
    }

    /// Missions cochées depuis le widget (« jour|identifiant »), à valider dans l'appli.
    @objc func pending(_ call: CAPPluginCall) {
        let shared = UserDefaults(suiteName: "group.com.rocklee921.levelapp")
        let ids = shared?.stringArray(forKey: "pendingDone") ?? []
        shared?.removeObject(forKey: "pendingDone")
        call.resolve(["ids": ids])
    }
}
