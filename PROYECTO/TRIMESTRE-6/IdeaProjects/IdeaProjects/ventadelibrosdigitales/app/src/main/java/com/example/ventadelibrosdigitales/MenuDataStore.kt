package com.example.ventadelibrosdigitales

import android.content.Context
import android.content.res.AssetManager
import org.json.JSONArray
import org.json.JSONObject
import java.util.UUID

data class MenuRecord(val id: String, val values: List<String>)

class MenuDataStore(context: Context) {
    private val preferences = context.getSharedPreferences("datos_menu", Context.MODE_PRIVATE)

    /** Seeds the exported sample records once, while preserving data already edited on this device. */
    fun seedFromAsset(assets: AssetManager, schema: Map<String, Pair<String, List<String>>>) {
        val modules = try {
            JSONObject(assets.open("datos_modulos.json").bufferedReader().use { it.readText() })
        } catch (_: Exception) {
            return
        }
        val editor = preferences.edit()
        var changed = false
        schema.forEach { (moduleKey, definition) ->
            val (primaryKeys, columns) = definition
            if (preferences.contains(moduleKey) && records(moduleKey).all { it.values.size == columns.size }) return@forEach
            val source = modules.optJSONArray(moduleKey) ?: return@forEach
            val rows = JSONArray()
            for (index in 0 until source.length()) {
                val row = source.optJSONObject(index) ?: continue
                val id = primaryKeys.split(',').joinToString("_") { row.optString(it, "") }
                val values = JSONArray()
                columns.forEach { column ->
                    val value = row.opt(column)
                    values.put(if (value == null || value == JSONObject.NULL) "" else value.toString())
                }
                rows.put(JSONObject().put("id", id.ifBlank { (index + 1).toString() }).put("values", values))
            }
            editor.putString(moduleKey, rows.toString())
            changed = true
        }
        if (changed) editor.apply()
    }

    fun records(menuKey: String): List<MenuRecord> {
        val json = read(menuKey)
        return (0 until json.length()).mapNotNull { index ->
            val item = json.optJSONObject(index) ?: return@mapNotNull null
            val values = item.optJSONArray("values") ?: JSONArray()
            MenuRecord(
                id = item.optString("id"),
                values = (0 until values.length()).map { valueIndex -> values.optString(valueIndex) }
            )
        }
    }

    fun save(menuKey: String, values: List<String>, recordId: String? = null): String {
        val json = read(menuKey)
        val id = recordId ?: UUID.randomUUID().toString()
        val item = JSONObject()
            .put("id", id)
            .put("values", JSONArray(values))

        if (recordId == null) {
            json.put(item)
        } else {
            val index = (0 until json.length()).firstOrNull {
                json.optJSONObject(it)?.optString("id") == recordId
            }
            if (index == null) json.put(item) else json.put(index, item)
        }

        preferences.edit().putString(menuKey, json.toString()).apply()
        return id
    }

    fun delete(menuKey: String, recordId: String) {
        val current = records(menuKey).filterNot { it.id == recordId }
        val json = JSONArray()
        current.forEach { record ->
            json.put(JSONObject().put("id", record.id).put("values", JSONArray(record.values)))
        }
        preferences.edit().putString(menuKey, json.toString()).apply()
    }

    fun replace(menuKey: String, records: List<MenuRecord>) {
        val json = JSONArray()
        records.forEach { record ->
            json.put(JSONObject().put("id", record.id).put("values", JSONArray(record.values)))
        }
        preferences.edit().putString(menuKey, json.toString()).apply()
    }

    private fun read(menuKey: String): JSONArray = try {
        JSONArray(preferences.getString(menuKey, "[]"))
    } catch (_: Exception) {
        JSONArray()
    }
}
