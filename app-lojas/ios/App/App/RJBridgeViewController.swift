import Capacitor

/// Tela principal do app: a mesma do Capacitor, com o plugin próprio do Ronald Jump registrado.
class RJBridgeViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(RJSaudePlugin())
    }
}
