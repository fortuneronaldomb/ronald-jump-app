package br.com.ronaldjump.app

import android.app.Activity
import android.content.Intent
import android.net.Uri
import android.os.Bundle

/**
 * Exigência do Health Connect: quando a pessoa toca em "Política de privacidade" na tela de
 * permissões do Health Connect, o Android abre esta tela, que leva à política do Ronald Jump.
 */
class PrivacidadeSaudeActivity : Activity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        runCatching {
            startActivity(Intent(Intent.ACTION_VIEW, Uri.parse("https://app.ronaldjump.com.br/privacidade.html")))
        }
        finish()
    }
}
