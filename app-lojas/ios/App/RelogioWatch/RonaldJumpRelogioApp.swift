import SwiftUI
import WatchConnectivity
import WatchKit

/// App do Apple Watch do Ronald Jump (fase 1): mostra no pulso a contagem que o iPhone
/// está fazendo pela câmera. O relógio não conta sozinho; ele só recebe os números.
@main
struct RonaldJumpRelogioApp: App {
    @StateObject private var placar = Placar()

    var body: some Scene {
        WindowGroup {
            ContagemView().environmentObject(placar)
        }
    }
}

final class Placar: NSObject, ObservableObject, WCSessionDelegate {
    @Published var estado = "aguardando"   // aguardando | treinando | parado
    @Published var pulos = 0
    @Published var segundos = 0
    @Published var kcal = 0.0

    override init() {
        super.init()
        if WCSession.isSupported() {
            WCSession.default.delegate = self
            WCSession.default.activate()
        }
    }

    private func aplicar(_ d: [String: Any]) {
        DispatchQueue.main.async {
            let antes = self.pulos
            if let e = d["estado"] as? String { self.estado = e }
            if let p = (d["pulos"] as? NSNumber)?.intValue { self.pulos = p }
            if let s = (d["segundos"] as? NSNumber)?.intValue { self.segundos = s }
            if let k = (d["kcal"] as? NSNumber)?.doubleValue { self.kcal = k }
            // vibra no pulso a cada 50 pulos
            if self.estado == "treinando", self.pulos > antes, self.pulos % 50 == 0 {
                WKInterfaceDevice.current().play(.success)
            }
        }
    }

    func session(_ session: WCSession, activationDidCompleteWith activationState: WCSessionActivationState, error: Error?) {
        let ultimo = session.receivedApplicationContext
        if !ultimo.isEmpty { aplicar(ultimo) }
    }
    func session(_ session: WCSession, didReceiveMessage message: [String: Any]) { aplicar(message) }
    func session(_ session: WCSession, didReceiveApplicationContext applicationContext: [String: Any]) { aplicar(applicationContext) }
}

struct ContagemView: View {
    @EnvironmentObject var placar: Placar
    private let amarelo = Color(red: 232 / 255, green: 194 / 255, blue: 49 / 255)

    private var tempo: String { String(format: "%02d:%02d", placar.segundos / 60, placar.segundos % 60) }
    private var calorias: String { String(format: "%.1f", placar.kcal).replacingOccurrences(of: ".", with: ",") }

    var body: some View {
        VStack(spacing: 2) {
            if placar.estado == "aguardando" {
                Image(systemName: "figure.jumprope").font(.system(size: 34)).foregroundStyle(amarelo)
                Text("Ronald Jump").font(.headline)
                Text("Comece o treino no iPhone e a contagem aparece aqui.")
                    .font(.footnote).multilineTextAlignment(.center).foregroundStyle(.secondary)
            } else {
                Text(placar.estado == "parado" ? "TREINO FINAL" : "PULOS")
                    .font(.caption2).foregroundStyle(.secondary)
                Text("\(placar.pulos)")
                    .font(.system(size: 64, weight: .heavy, design: .rounded))
                    .foregroundStyle(amarelo)
                    .minimumScaleFactor(0.5)
                    .contentTransition(.numericText())
                    .animation(.snappy, value: placar.pulos)
                HStack {
                    Label(tempo, systemImage: "timer")
                    Spacer()
                    Label(calorias, systemImage: "flame.fill")
                }
                .font(.footnote.monospacedDigit())
                .padding(.horizontal, 6)
            }
        }
        .padding(.horizontal, 4)
    }
}
