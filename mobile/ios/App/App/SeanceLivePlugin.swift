import Capacitor
import Foundation

/// Pont entre le moteur de séance web et la Live Activity de l'écran verrouillé.
@objc(SeanceLivePlugin)
public class SeanceLivePlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "SeanceLivePlugin"
    public let jsName = "SeanceLive"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "start", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "update", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "end", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "get", returnType: CAPPluginReturnPromise)
    ]

    private func decode(_ call: CAPPluginCall) -> SeanceSaved? {
        guard let json = call.getString("json"), let data = json.data(using: .utf8) else { return nil }
        return try? JSONDecoder().decode(SeanceSaved.self, from: data)
    }

    @objc func start(_ call: CAPPluginCall) {
        guard #available(iOS 17.0, *), let s = decode(call) else { call.resolve(["ok": false]); return }
        let notify = call.getBool("notify") ?? false
        Task { call.resolve(["ok": await SeanceStore.start(s, notify: notify)]) }
    }

    @objc func update(_ call: CAPPluginCall) {
        guard #available(iOS 17.0, *), let s = decode(call) else { call.resolve(["ok": false]); return }
        let notify = call.getBool("notify") ?? false
        SeanceStore.save(s)
        Task { await SeanceStore.push(s, notify: notify); call.resolve(["ok": true]) }
    }

    @objc func end(_ call: CAPPluginCall) {
        guard #available(iOS 17.0, *) else { call.resolve(); return }
        Task { await SeanceStore.end(); call.resolve() }
    }

    @objc func get(_ call: CAPPluginCall) {
        guard #available(iOS 17.0, *), let s = SeanceStore.load() else { call.resolve(["seq": 0]); return }
        var out: [String: Any] = ["seq": s.seq, "index": s.index, "phase": s.phase]
        if let end = s.end { out["end"] = end }
        call.resolve(out)
    }
}
