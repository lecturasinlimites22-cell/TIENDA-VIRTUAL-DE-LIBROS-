package com.example.ventadelibrosdigitales

import android.content.Context
import android.util.Base64
import java.security.MessageDigest

class CuentaLocalStore(context: Context) {
    private val preferencias = context.getSharedPreferences(NOMBRE_PREFERENCIAS, Context.MODE_PRIVATE)

    fun hayCuenta(): Boolean = preferencias.contains(CLAVE_USUARIO)

    fun validarCredenciales(usuario: String, clave: String): Boolean {
        val usuarioGuardado = preferencias.getString(CLAVE_USUARIO, null) ?: return false
        val claveGuardada = preferencias.getString(CLAVE_HASH, null) ?: return false
        return normalizarUsuario(usuario) == normalizarUsuario(usuarioGuardado) && hash(clave) == claveGuardada
    }

    fun registrar(usuario: String, clave: String): Boolean {
        if (hayCuenta()) return false

        preferencias.edit()
            .putString(CLAVE_USUARIO, normalizarUsuario(usuario))
            .putString(CLAVE_HASH, hash(clave))
            .apply()
        return true
    }

    fun actualizarClave(usuario: String, nuevaClave: String): Boolean {
        val usuarioGuardado = preferencias.getString(CLAVE_USUARIO, null) ?: return false
        if (normalizarUsuario(usuario) != normalizarUsuario(usuarioGuardado)) return false

        preferencias.edit()
            .putString(CLAVE_HASH, hash(nuevaClave))
            .apply()
        return true
    }

    private fun hash(texto: String): String {
        val digest = MessageDigest.getInstance("SHA-256").digest(texto.toByteArray())
        return Base64.encodeToString(digest, Base64.NO_WRAP)
    }

    private fun normalizarUsuario(usuario: String): String = usuario.trim().lowercase()

    private companion object {
        const val NOMBRE_PREFERENCIAS = "cuenta_local"
        const val CLAVE_USUARIO = "usuario"
        const val CLAVE_HASH = "clave_hash"
    }
}
