package br.com.ronaldjump.relogio;

import android.app.Activity;
import android.os.Bundle;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.view.WindowManager;
import android.widget.TextView;
import com.google.android.gms.wearable.MessageClient;
import com.google.android.gms.wearable.MessageEvent;
import com.google.android.gms.wearable.Wearable;
import org.json.JSONObject;
import java.nio.charset.StandardCharsets;
import java.util.Locale;

/**
 * Tela do relógio: mostra os pulos, o tempo e as calorias que o celular manda ao vivo.
 * Fica com a tela acesa enquanto está aberta durante o treino.
 */
public class ContagemActivity extends Activity implements MessageClient.OnMessageReceivedListener {

    private static final String CAMINHO_AO_VIVO = "/rj/aovivo";

    private TextView titulo, pulos, detalhe;
    private int ultimosPulos = 0;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.contagem);
        titulo = findViewById(R.id.titulo);
        pulos = findViewById(R.id.pulos);
        detalhe = findViewById(R.id.detalhe);
    }

    @Override
    protected void onResume() {
        super.onResume();
        Wearable.getMessageClient(this).addListener(this);
    }

    @Override
    protected void onPause() {
        Wearable.getMessageClient(this).removeListener(this);
        super.onPause();
    }

    @Override
    public void onMessageReceived(MessageEvent evento) {
        if (!CAMINHO_AO_VIVO.equals(evento.getPath())) return;
        try {
            JSONObject d = new JSONObject(new String(evento.getData(), StandardCharsets.UTF_8));
            final String estado = d.optString("estado", "treinando");
            final int p = d.optInt("pulos", 0);
            final int s = d.optInt("segundos", 0);
            final double k = d.optDouble("kcal", 0);
            runOnUiThread(() -> mostrar(estado, p, s, k));
        } catch (Exception ignorado) {
            // mensagem estranha: ignora
        }
    }

    private void mostrar(String estado, int p, int s, double k) {
        boolean treinando = "treinando".equals(estado);
        if (treinando) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);

        titulo.setText(treinando ? "PULOS" : "TREINO FINAL");
        pulos.setText(String.valueOf(p));
        detalhe.setText(String.format(new Locale("pt", "BR"), "%02d:%02d   ·   %.1f kcal", s / 60, s % 60, k));

        // vibra no pulso a cada 50 pulos
        if (treinando && p > ultimosPulos && p % 50 == 0) vibrar();
        ultimosPulos = p;
    }

    private void vibrar() {
        Vibrator v = getSystemService(Vibrator.class);
        if (v != null && v.hasVibrator()) v.vibrate(VibrationEffect.createOneShot(120, VibrationEffect.DEFAULT_AMPLITUDE));
    }
}
