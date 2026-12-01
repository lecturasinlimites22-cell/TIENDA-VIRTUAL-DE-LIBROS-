package com.example.ventadelibrosdigitales.data.remote.models.prueba

import com.example.ventadelibrosdigitales.MenuRecord
import com.google.gson.JsonArray
import com.google.gson.JsonObject
import com.google.gson.JsonParser

/** Adapts Laravel's resource routes to the table rows used by the Android admin screens. */
class RemoteMenuRepository(private val api: ApiService) {
    private val endpoints = mapOf(
        "libro" to "libros", "metodo_pago" to "metodos-pago", "pago" to "pagos",
        "rol" to "roles", "rol_usuario" to "rol-usuarios", "usuario" to "usuarios",
        "venta" to "ventas", "categoria" to "categorias", "editorial" to "editoriales",
        "cliente" to "clientes", "empleado" to "empleados"
    )

    suspend fun fetch(key: String, primaryKey: String, columns: List<String>): List<MenuRecord> {
        val response = api.list(endpoints.getValue(key))
        if (response.code() == 404) return emptyList()
        check(response.isSuccessful) { "No se pudo cargar ${key.replace('_', ' ')} (${response.code()})." }
        val body = response.body() ?: return emptyList()
        if (!body.isJsonArray) return emptyList()
        return body.asJsonArray.mapNotNull { element ->
            if (!element.isJsonObject) return@mapNotNull null
            val row = element.asJsonObject
            val id = primaryKey.split(',').joinToString("_") { row.value(it) }
            MenuRecord(id, columns.map { row.value(it) })
        }
    }

    suspend fun save(key: String, primaryKey: String, columns: List<String>, values: List<String>, recordId: String?): MenuRecord {
        val data = linkedMapOf<String, Any?>()
        columns.forEachIndexed { index, column ->
            val value = values.getOrElse(index) { "" }
            if (column != "password" || value.isNotBlank()) {
                data[column] = if (value.isBlank()) null else value
            }
        }
        val endpoint = endpoints.getValue(key)
        val response = if (recordId == null) api.create(endpoint, data) else {
            val ids = recordId.split('_')
            if (ids.size == 2) api.updateComposite(endpoint, ids[0], ids[1], data)
            else api.update(endpoint, recordId, data)
        }
        check(response.isSuccessful) { response.errorBody()?.string()?.let(::messageFrom) ?: "No se pudo guardar (${response.code()})." }
        val json = response.body()?.takeIf { it.isJsonObject }?.asJsonObject
        val row = json?.let { obj ->
            val resource = when (key) {
                "libro" -> "libro"; "usuario" -> "usuario"; "rol" -> "rol"
                "metodo_pago" -> "metodo_pago"; "pago" -> "pago"; "venta" -> "venta"
                else -> null
            }
            resource?.let { obj.getAsJsonObject(it) } ?: obj
        }
        val id = if (key == "rol_usuario") columns.mapIndexed { i, c -> c to values.getOrElse(i) { "" } }.toMap().let { "${it["id_rol"]}_${it["id_usuario"]}" }
        else row?.value(primaryKey) ?: recordId ?: row?.get("id")?.asString.orEmpty()
        return MenuRecord(id, columns.filter { it != "password" }.map { row?.value(it) ?: data[it]?.toString().orEmpty() })
    }

    suspend fun delete(key: String, recordId: String) {
        val endpoint = endpoints.getValue(key)
        val ids = recordId.split('_')
        val response = if (ids.size == 2) api.deleteComposite(endpoint, ids[0], ids[1]) else api.delete(endpoint, recordId)
        check(response.isSuccessful) { response.errorBody()?.string()?.let(::messageFrom) ?: "No se pudo eliminar (${response.code()})." }
    }

    private fun JsonObject.value(key: String): String = get(key)?.takeUnless { it.isJsonNull }?.let { if (it.isJsonPrimitive) it.asString else it.toString() }.orEmpty()

    private fun messageFrom(raw: String): String = try {
        JsonParser().parse(raw).asJsonObject.get("message")?.asString ?: "Error de servidor"
    } catch (_: Exception) { "Error de servidor" }
}
