import Foundation
import Capacitor
import HealthKit
import WatchConnectivity

/// Ponte do Ronald Jump com o Apple Saúde (HealthKit) e com o Apple Watch.
///
/// - salvarTreino: grava o treino como "Pular corda" no Apple Saúde (tempo, calorias e,
///   nos detalhes, o número de pulos). O app só GRAVA; não lê nada do Apple Saúde.
/// - aoVivo: manda a contagem ao vivo para o app do relógio (se estiver aberto).
@objc(RJSaudePlugin)
public class RJSaudePlugin: CAPPlugin, CAPBridgedPlugin, WCSessionDelegate {
    public let identifier = "RJSaudePlugin"
    public let jsName = "RJSaude"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "estado", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "pedirPermissao", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "salvarTreino", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "aoVivo", returnType: CAPPluginReturnPromise)
    ]

    private let saude = HKHealthStore()
    private var tiposParaGravar: Set<HKSampleType> {
        [HKObjectType.workoutType(), HKQuantityType(.activeEnergyBurned)]
    }

    override public func load() {
        if WCSession.isSupported() {
            WCSession.default.delegate = self
            WCSession.default.activate()
        }
    }

    // MARK: - Apple Saúde

    private var permitido: Bool {
        saude.authorizationStatus(for: HKObjectType.workoutType()) == .sharingAuthorized
    }

    @objc func estado(_ call: CAPPluginCall) {
        var relogio = false
        if WCSession.isSupported() {
            let s = WCSession.default
            relogio = s.activationState == .activated && s.isPaired && s.isWatchAppInstalled
        }
        call.resolve([
            "plataforma": "ios",
            "saude": HKHealthStore.isHealthDataAvailable() ? "disponivel" : "indisponivel",
            "permitido": permitido,
            "relogio": relogio
        ])
    }

    @objc func pedirPermissao(_ call: CAPPluginCall) {
        guard HKHealthStore.isHealthDataAvailable() else {
            call.resolve(["permitido": false, "motivo": "indisponivel"])
            return
        }
        saude.requestAuthorization(toShare: tiposParaGravar, read: nil) { [weak self] _, erro in
            guard let self = self else { return }
            if let erro = erro {
                call.resolve(["permitido": false, "motivo": erro.localizedDescription])
            } else {
                call.resolve(["permitido": self.permitido, "motivo": self.permitido ? "" : "negado"])
            }
        }
    }

    @objc func salvarTreino(_ call: CAPPluginCall) {
        guard let iniMs = call.getDouble("inicio"), let fimMs = call.getDouble("fim"), fimMs > iniMs else {
            call.reject("Treino sem horário de início e fim")
            return
        }
        guard permitido else {
            call.reject("Sem permissão para gravar no Apple Saúde", "SEM_PERMISSAO")
            return
        }
        let inicio = Date(timeIntervalSince1970: iniMs / 1000)
        let fim = Date(timeIntervalSince1970: fimMs / 1000)
        let pulos = call.getInt("pulos") ?? 0
        let kcal = call.getDouble("kcal") ?? 0

        let config = HKWorkoutConfiguration()
        config.activityType = .jumpRope
        config.locationType = .indoor
        let builder = HKWorkoutBuilder(healthStore: saude, configuration: config, device: .local())

        let falhar: (Error?) -> Void = { erro in
            call.reject("Não consegui salvar no Apple Saúde: " + (erro?.localizedDescription ?? "erro desconhecido"))
        }

        builder.beginCollection(withStart: inicio) { ok, erro in
            guard ok else { return falhar(erro) }
            // O Apple Saúde não tem um campo próprio para "número de pulos": ele vai nos detalhes do treino.
            let detalhes: [String: Any] = [
                HKMetadataKeyIndoorWorkout: true,
                "RonaldJumpPulos": pulos
            ]
            builder.addMetadata(detalhes) { _, _ in
                let terminar = {
                    builder.endCollection(withEnd: fim) { ok, erro in
                        guard ok else { return falhar(erro) }
                        builder.finishWorkout { treino, erro in
                            if treino != nil { call.resolve(["salvo": true]) } else { falhar(erro) }
                        }
                    }
                }
                if kcal > 0 {
                    let amostra = HKQuantitySample(
                        type: HKQuantityType(.activeEnergyBurned),
                        quantity: HKQuantity(unit: .kilocalorie(), doubleValue: kcal),
                        start: inicio, end: fim)
                    // Se a pessoa liberou só o treino (e não as calorias), o treino é salvo mesmo assim.
                    builder.add([amostra]) { _, _ in terminar() }
                } else {
                    terminar()
                }
            }
        }
    }

    // MARK: - Apple Watch (contagem ao vivo)

    @objc func aoVivo(_ call: CAPPluginCall) {
        let dados: [String: Any] = [
            "estado": call.getString("estado") ?? "treinando",
            "pulos": call.getInt("pulos") ?? 0,
            "segundos": call.getInt("segundos") ?? 0,
            "kcal": call.getDouble("kcal") ?? 0,
            "t": Date().timeIntervalSince1970
        ]
        guard WCSession.isSupported() else { call.resolve(["enviado": false]); return }
        let s = WCSession.default
        guard s.activationState == .activated, s.isPaired, s.isWatchAppInstalled else {
            call.resolve(["enviado": false])
            return
        }
        // Mudança de estado (começou/terminou) fica guardada para o relógio ver mesmo se abrir depois.
        if call.getBool("forte") ?? false {
            try? s.updateApplicationContext(dados)
        }
        if s.isReachable {
            s.sendMessage(dados, replyHandler: nil, errorHandler: nil)
            call.resolve(["enviado": true])
        } else {
            call.resolve(["enviado": false])
        }
    }

    public func session(_ session: WCSession, activationDidCompleteWith activationState: WCSessionActivationState, error: Error?) {}
    public func sessionDidBecomeInactive(_ session: WCSession) {}
    public func sessionDidDeactivate(_ session: WCSession) {
        // Troca de relógio: reativa para falar com o novo.
        WCSession.default.activate()
    }
}
