package br.com.ronaldjump.app

import android.content.Intent
import android.net.Uri
import androidx.activity.result.ActivityResultLauncher
import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.PermissionController
import androidx.health.connect.client.permission.HealthPermission
import androidx.health.connect.client.records.ActiveCaloriesBurnedRecord
import androidx.health.connect.client.records.ExerciseSessionRecord
import androidx.health.connect.client.records.metadata.Device
import androidx.health.connect.client.records.metadata.Metadata
import androidx.health.connect.client.units.Energy
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import com.google.android.gms.wearable.Node
import com.google.android.gms.wearable.Wearable
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.launch
import org.json.JSONObject
import java.time.Instant
import java.time.ZoneId

/**
 * Ponte do Ronald Jump com o Health Connect (Android) e com o relógio Wear OS (Samsung Galaxy Watch,
 * Pixel Watch e outros).
 *
 * - salvarTreino: grava o treino no Health Connect (sessão de exercício "Pular corda" + calorias).
 *   Dali ele aparece no Samsung Health, Google Fit, Fitbit e outros apps conectados.
 *   O app só GRAVA; não lê nada do Health Connect.
 * - aoVivo: manda a contagem ao vivo para o app do relógio (Wear OS).
 */
@CapacitorPlugin(name = "RJSaude")
class RJSaudePlugin : Plugin() {

    companion object {
        const val PACOTE_HEALTH_CONNECT = "com.google.android.apps.healthdata"
        const val CAMINHO_AO_VIVO = "/rj/aovivo"
    }

    private val escopo = CoroutineScope(SupervisorJob() + Dispatchers.Main)
    private val permissaoTreino = HealthPermission.getWritePermission(ExerciseSessionRecord::class)
    private val permissaoCalorias = HealthPermission.getWritePermission(ActiveCaloriesBurnedRecord::class)
    private val permissoes = setOf(permissaoTreino, permissaoCalorias)

    private var pedido: ActivityResultLauncher<Set<String>>? = null
    private var chamadaPermissao: PluginCall? = null

    // relógios conectados (atualizados de tempos em tempos)
    @Volatile private var relogios: List<Node> = emptyList()
    @Volatile private var relogiosEm = 0L

    override fun load() {
        pedido = activity.registerForActivityResult(
            PermissionController.createRequestPermissionResultContract()
        ) { concedidas ->
            val c = chamadaPermissao ?: return@registerForActivityResult
            chamadaPermissao = null
            val ok = concedidas.contains(permissaoTreino)
            c.resolve(JSObject().put("permitido", ok).put("motivo", if (ok) "" else "negado"))
        }
        atualizarRelogios()
    }

    override fun handleOnDestroy() {
        escopo.cancel()
    }

    // ---------- Health Connect ----------

    private fun statusSaude(): Int = HealthConnectClient.getSdkStatus(context, PACOTE_HEALTH_CONNECT)

    private fun nomeStatus(st: Int) = when (st) {
        HealthConnectClient.SDK_AVAILABLE -> "disponivel"
        HealthConnectClient.SDK_UNAVAILABLE_PROVIDER_UPDATE_REQUIRED -> "instalar"
        else -> "indisponivel"
    }

    private suspend fun permitido(): Boolean = runCatching {
        HealthConnectClient.getOrCreate(context).permissionController
            .getGrantedPermissions().contains(permissaoTreino)
    }.getOrDefault(false)

    @PluginMethod
    fun estado(call: PluginCall) {
        val st = statusSaude()
        escopo.launch {
            val ok = st == HealthConnectClient.SDK_AVAILABLE && permitido()
            call.resolve(
                JSObject()
                    .put("plataforma", "android")
                    .put("saude", nomeStatus(st))
                    .put("permitido", ok)
                    .put("relogio", relogios.isNotEmpty())
            )
        }
    }

    @PluginMethod
    fun pedirPermissao(call: PluginCall) {
        val st = statusSaude()
        if (st == HealthConnectClient.SDK_UNAVAILABLE_PROVIDER_UPDATE_REQUIRED) {
            // Android 13 ou mais antigo sem o app Health Connect: abre a Play Store para instalar.
            val loja = Intent(
                Intent.ACTION_VIEW,
                Uri.parse("market://details?id=$PACOTE_HEALTH_CONNECT&url=healthconnect%3A%2F%2Fonboarding")
            ).setPackage("com.android.vending").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            runCatching { context.startActivity(loja) }
            call.resolve(JSObject().put("permitido", false).put("motivo", "instalar"))
            return
        }
        if (st != HealthConnectClient.SDK_AVAILABLE) {
            call.resolve(JSObject().put("permitido", false).put("motivo", "indisponivel"))
            return
        }
        escopo.launch {
            if (permitido()) {
                call.resolve(JSObject().put("permitido", true).put("motivo", ""))
                return@launch
            }
            val lancador = pedido
            if (lancador == null) {
                call.resolve(JSObject().put("permitido", false).put("motivo", "erro"))
                return@launch
            }
            chamadaPermissao?.resolve(JSObject().put("permitido", false).put("motivo", "cancelado"))
            chamadaPermissao = call
            lancador.launch(permissoes)
        }
    }

    @PluginMethod
    fun salvarTreino(call: PluginCall) {
        val d = call.data
        val ini = d.optDouble("inicio", 0.0).toLong()
        val fim = d.optDouble("fim", 0.0).toLong()
        val pulos = d.optInt("pulos", 0)
        val kcal = d.optDouble("kcal", 0.0)
        if (ini <= 0 || fim <= ini) {
            call.reject("Treino sem horário de início e fim")
            return
        }
        if (statusSaude() != HealthConnectClient.SDK_AVAILABLE) {
            call.reject("Health Connect indisponível", "INDISPONIVEL")
            return
        }
        escopo.launch {
            try {
                val cliente = HealthConnectClient.getOrCreate(context)
                val concedidas = cliente.permissionController.getGrantedPermissions()
                if (!concedidas.contains(permissaoTreino)) {
                    call.reject("Sem permissão para gravar no Health Connect", "SEM_PERMISSAO")
                    return@launch
                }
                val tIni = Instant.ofEpochMilli(ini)
                val tFim = Instant.ofEpochMilli(fim)
                val regras = ZoneId.systemDefault().rules
                val celular = Device(type = Device.TYPE_PHONE)
                val id = "ronaldjump-$ini" // evita duplicar o mesmo treino se for enviado duas vezes

                // O Health Connect não tem o tipo "pular corda" nem um campo para número de pulos:
                // o treino vai como "outro exercício", com o título "Pular corda" e os pulos na anotação.
                val sessao = ExerciseSessionRecord(
                    startTime = tIni,
                    startZoneOffset = regras.getOffset(tIni),
                    endTime = tFim,
                    endZoneOffset = regras.getOffset(tFim),
                    metadata = Metadata.activelyRecorded(celular, id),
                    exerciseType = ExerciseSessionRecord.EXERCISE_TYPE_OTHER_WORKOUT,
                    title = "Pular corda",
                    notes = "$pulos pulos · Ronald Jump",
                )
                cliente.insertRecords(listOf(sessao))

                if (kcal > 0 && concedidas.contains(permissaoCalorias)) {
                    runCatching {
                        cliente.insertRecords(
                            listOf(
                                ActiveCaloriesBurnedRecord(
                                    startTime = tIni,
                                    startZoneOffset = regras.getOffset(tIni),
                                    endTime = tFim,
                                    endZoneOffset = regras.getOffset(tFim),
                                    energy = Energy.kilocalories(kcal),
                                    metadata = Metadata.activelyRecorded(celular, "$id-kcal"),
                                )
                            )
                        )
                    }
                }
                call.resolve(JSObject().put("salvo", true))
            } catch (e: Exception) {
                call.reject("Não consegui salvar no Health Connect: " + (e.message ?: "erro"), e)
            }
        }
    }

    // ---------- Relógio Wear OS (contagem ao vivo) ----------

    private fun atualizarRelogios() {
        relogiosEm = System.currentTimeMillis()
        Wearable.getNodeClient(context).connectedNodes
            .addOnSuccessListener { relogios = it }
            .addOnFailureListener { relogios = emptyList() } // celular sem Google Play / sem relógio
    }

    @PluginMethod
    fun aoVivo(call: PluginCall) {
        val d = call.data
        val forte = d.optBoolean("forte", false)
        if (forte || System.currentTimeMillis() - relogiosEm > 15_000) atualizarRelogios()
        val alvo = relogios
        if (alvo.isEmpty()) {
            call.resolve(JSObject().put("enviado", false))
            return
        }
        val dados = JSONObject()
            .put("estado", d.optString("estado", "treinando"))
            .put("pulos", d.optInt("pulos", 0))
            .put("segundos", d.optInt("segundos", 0))
            .put("kcal", d.optDouble("kcal", 0.0))
            .toString().toByteArray(Charsets.UTF_8)
        val mensagens = Wearable.getMessageClient(context)
        for (n in alvo) mensagens.sendMessage(n.id, CAMINHO_AO_VIVO, dados)
        call.resolve(JSObject().put("enviado", true))
    }
}
