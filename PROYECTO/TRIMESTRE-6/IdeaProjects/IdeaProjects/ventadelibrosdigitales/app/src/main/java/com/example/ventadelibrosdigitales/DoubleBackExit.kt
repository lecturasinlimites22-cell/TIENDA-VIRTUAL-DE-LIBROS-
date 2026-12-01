package com.example.ventadelibrosdigitales

import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback

internal fun ComponentActivity.configureDoubleBackExit(
    onNavigateBack: () -> Boolean
) {
    var lastBackPress = 0L
    onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
        override fun handleOnBackPressed() {
            if (onNavigateBack()) {
                lastBackPress = 0L
                return
            }

            val now = System.currentTimeMillis()
            if (now - lastBackPress <= EXIT_CONFIRMATION_WINDOW_MS) {
                isEnabled = false
                finishAffinity()
            } else {
                lastBackPress = now
                Toast.makeText(
                    this@configureDoubleBackExit,
                    R.string.presione_dos_veces_salir,
                    Toast.LENGTH_SHORT
                ).show()
            }
        }
    })
}

private const val EXIT_CONFIRMATION_WINDOW_MS = 2000L
