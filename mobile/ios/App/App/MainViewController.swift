import Capacitor

/// Contrôleur principal : enregistre les plugins propres à l'appli.
class MainViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(WidgetBridgePlugin())
        bridge?.registerPluginInstance(AlarmPlugin())
        bridge?.registerPluginInstance(SeanceLivePlugin())
        bridge?.registerPluginInstance(SoulStorePlugin())
    }
}
