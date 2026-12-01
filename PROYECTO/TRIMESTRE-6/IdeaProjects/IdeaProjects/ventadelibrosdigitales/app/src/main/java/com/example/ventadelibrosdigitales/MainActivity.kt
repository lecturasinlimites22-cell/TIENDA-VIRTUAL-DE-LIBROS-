package com.example.ventadelibrosdigitales

import android.app.AlertDialog
import android.content.Intent
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Bundle
import android.text.InputType
import android.view.Gravity
import android.view.View
import android.widget.Button
import android.widget.EditText
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.HorizontalScrollView
import android.widget.FrameLayout
import android.widget.ScrollView
import android.widget.Spinner
import android.widget.TextView
import android.widget.Toast
import android.widget.ArrayAdapter
import androidx.activity.ComponentActivity
import androidx.lifecycle.lifecycleScope
import com.example.ventadelibrosdigitales.data.remote.models.prueba.RemoteMenuRepository
import com.example.ventadelibrosdigitales.data.remote.models.prueba.RetrofitClient
import com.example.ventadelibrosdigitales.data.remote.models.prueba.TokenManager
import kotlinx.coroutines.launch
import java.text.SimpleDateFormat
import java.text.NumberFormat
import java.math.BigDecimal
import java.util.Locale
import java.util.TimeZone

private data class AdminField(val column: String, val label: String, val numeric: Boolean = false, val referenceKey: String? = null)
private data class AdminModule(val key: String, val title: String, val description: String, val primaryKey: String, val fields: List<AdminField>)

class MainActivity : ComponentActivity() {
    private val store by lazy(LazyThreadSafetyMode.NONE) { MenuDataStore(this) }
    private val remote by lazy(LazyThreadSafetyMode.NONE) { RemoteMenuRepository(RetrofitClient.create(this)) }
    private var nombreUsuario: String = ""
    private var moduloAbierto = false

    private val modules = listOf(
        AdminModule("libro", "Libros", "Explora el catálogo y administra el inventario.", "id_libro", listOf(
            AdminField("titulo", "Título"), AdminField("precio", "Precio", true), AdminField("stock", "Existencias", true), AdminField("id_categoria", "Categoría", referenceKey = "categoria"), AdminField("id_editorial", "Editorial", referenceKey = "editorial")
        )),
        AdminModule("metodo_pago", "Métodos de pago", "Administra los medios de pago disponibles.", "id_metodo_pago", listOf(
            AdminField("nombre", "Nombre")
        )),
        AdminModule("pago", "Pagos", "Revisa los pagos registrados.", "id_pago", listOf(
            AdminField("id_venta", "Venta", referenceKey = "venta"), AdminField("id_metodo_pago", "Método de pago", referenceKey = "metodo_pago"), AdminField("monto", "Monto", true), AdminField("fecha_pago", "Fecha y hora de pago")
        )),
        AdminModule("rol", "Roles", "Administra los roles del sistema.", "id_rol", listOf(
            AdminField("nombre", "Nombre"), AdminField("descripcion", "Descripción")
        )),
        AdminModule("rol_usuario", "Roles de usuario", "Consulta la asignación de roles.", "id_rol,id_usuario", listOf(
            AdminField("id_rol", "Rol", referenceKey = "rol"), AdminField("id_usuario", "Usuario", referenceKey = "usuario")
        )),
        AdminModule("usuario", "Usuarios", "Consulta las cuentas de acceso registradas.", "id_usuario", listOf(
            AdminField("username", "Usuario"), AdminField("correo", "Correo electrónico"), AdminField("nombre", "Nombre completo"), AdminField("telefono", "Teléfono"), AdminField("direccion", "Dirección"), AdminField("password", "Contraseña")
        )),
        AdminModule("venta", "Ventas", "Revisa y administra las ventas realizadas.", "id_venta", listOf(
            AdminField("id_cliente", "Cliente", referenceKey = "cliente"), AdminField("id_empleado", "Empleado", referenceKey = "empleado"), AdminField("fecha", "Fecha y hora"), AdminField("total", "Total", true)
        ))
    )

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        configureDoubleBackExit {
            if (moduloAbierto) {
                mostrarPanel()
                true
            } else {
                false
            }
        }
        nombreUsuario = intent.getStringExtra(EXTRA_USUARIO).orEmpty()
        val supportData = mapOf(
            "categoria" to ("id_categoria" to listOf("nombre")),
            "editorial" to ("id_editorial" to listOf("nombre")),
            "cliente" to ("id_cliente" to listOf("nombre")),
            "empleado" to ("id_empleado" to listOf("nombre", "apellido"))
        )
        store.seedFromAsset(assets, supportData + modules.associate { it.key to (it.primaryKey to it.fields.map(AdminField::column).filter { column -> column != "password" }) })
        mostrarPanel()
    }

    private fun mostrarPanel() {
        moduloAbierto = false
        setContentView(R.layout.activity_menu)
        findViewById<TextView>(R.id.tvBienvenida).text = if (nombreUsuario.isBlank()) {
            getString(R.string.panel_etiqueta)
        } else {
            getString(R.string.panel_bienvenido_usuario, nombreUsuario.uppercase())
        }
        val cardIds = mapOf(
            "libro" to R.id.cardMenuLibro,
            "metodo_pago" to R.id.cardMenuMetodoPago,
            "pago" to R.id.cardMenuPago,
            "rol" to R.id.cardMenuRol,
            "rol_usuario" to R.id.cardMenuRolUsuario,
            "usuario" to R.id.cardMenuUsuario,
            "venta" to R.id.cardMenuVenta
        )
        modules.forEach { module ->
            findViewById<View>(cardIds.getValue(module.key)).setOnClickListener { mostrarModulo(module) }
        }
        findViewById<Button>(R.id.btnCerrarSesion).setOnClickListener {
            lifecycleScope.launch {
                try { RetrofitClient.create(this@MainActivity).logout() } catch (_: Exception) { }
                TokenManager(this@MainActivity).clearToken()
                startActivity(Intent(this@MainActivity, LoginActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_NEW_TASK))
                finish()
            }
        }
    }

    private fun mostrarModulo(module: AdminModule, recargar: Boolean = true) {
        moduloAbierto = true
        val records = store.records(module.key)
        val root = ScrollView(this).apply { setBackgroundColor(Color.rgb(15, 16, 28)); isFillViewport = true }
        val page = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(dp(8), dp(18), dp(8), dp(24)) }
        root.addView(page)

        val panel = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(dp(10), dp(14), dp(10), dp(12)); background = panelBackground() }
        page.addView(panel)
        val back = TextView(this).apply {
            text = "← Volver al inicio"
            setTextColor(CYAN)
            textSize = 11f
            setOnClickListener { mostrarPanel() }
        }
        panel.addView(back)
        panel.addView(TextView(this).apply {
            text = module.title
            setTextColor(Color.WHITE)
            textSize = 22f
            setTypeface(typeface, Typeface.BOLD)
            setPadding(0, dp(2), 0, 0)
        })
        panel.addView(TextView(this).apply {
            text = "${records.size} registros guardados localmente"
            setTextColor(Color.rgb(207, 218, 238))
            textSize = 10f
        })
        val add = Button(this).apply {
            text = "Nuevo registro"
            textSize = 10f
            background = actionBackground()
            backgroundTintList = null
            setTextColor(Color.rgb(4, 20, 35))
            isAllCaps = false
            setPadding(dp(10), 0, dp(10), 0)
            setOnClickListener { editarRegistro(module, null) }
        }
        panel.addView(add, LinearLayout.LayoutParams(-2, dp(34)).apply { topMargin = dp(8); bottomMargin = dp(8) })

        val includeId = module.key != "rol_usuario"
        val visibleIndices = if (module.key == "usuario") listOf(0, 1) else module.fields.indices.toList()
        val headers = when (module.key) {
            "libro" -> listOf("LIBRO", "TÍTULO", "PRECIO", "EXISTENCIAS", "CATEGORÍA", "EDITORIAL")
            "metodo_pago" -> listOf("MÉTODO", "NOMBRE")
            "pago" -> listOf("PAGO", "VENTA", "MÉTODO", "MONTO", "FECHA Y HORA")
            "rol" -> listOf("ROL", "NOMBRE", "DESCRIPCIÓN")
            "rol_usuario" -> listOf("ROL", "USUARIO")
            "usuario" -> listOf("USUARIO", "USERNAME", "CORREO")
            else -> listOf("VENTA", "CLIENTE", "EMPLEADO", "FECHA Y HORA", "TOTAL")
        }
        val idWidth = if (includeId) dp(if (module.key == "metodo_pago") 78 else 42) else 0
        val actionWidth = dp(112)
        val preferredWidths = when (module.key) {
            "libro" -> listOf(140, 90, 92, 112, 120)
            "metodo_pago" -> listOf(160)
            "pago" -> listOf(84, 160, 100, 180)
            "rol" -> listOf(140, 180)
            "rol_usuario" -> listOf(140, 150)
            "usuario" -> listOf(130, 200)
            "venta" -> listOf(140, 140, 180, 100)
            else -> emptyList()
        }
        val fieldWidths = visibleIndices.map { fieldIndex ->
            dp(preferredWidths.getOrNull(fieldIndex) ?: 120)
        }
        val table = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
        val headerRow = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            minimumHeight = dp(28)
            setPadding(0, dp(3), 0, dp(3))
        }
        if (includeId) headerRow.addView(cell(headers.first(), idWidth, CYAN, 8f, true, singleLine = true))
        visibleIndices.forEachIndexed { position, fieldIndex ->
            val headerIndex = if (includeId) fieldIndex + 1 else fieldIndex
            val label = headers.getOrElse(headerIndex) { module.fields[fieldIndex].label.uppercase() }
            headerRow.addView(cell(label, fieldWidths[position], CYAN, 8f, true, singleLine = true))
        }
        headerRow.addView(cell("ACCIONES", actionWidth, CYAN, 8f, true, singleLine = true))
        table.addView(headerRow)
        table.addView(divider())

        if (records.isEmpty()) {
            table.addView(TextView(this).apply {
                text = "Aún no hay registros guardados."
                setTextColor(Color.WHITE)
                textSize = 11f
                setPadding(dp(4), dp(12), dp(4), dp(12))
            })
        }
        records.forEachIndexed { index, record ->
            val row = LinearLayout(this).apply {
                orientation = LinearLayout.HORIZONTAL
                gravity = Gravity.CENTER_VERTICAL
                minimumHeight = dp(40)
                setPadding(0, dp(2), 0, dp(2))
                setBackgroundColor(if (index % 2 == 0) Color.rgb(7, 9, 15) else Color.rgb(10, 12, 19))
            }
            if (includeId) {
                val id = record.id.takeIf { it.toLongOrNull() != null } ?: (index + 1).toString()
                row.addView(cell(id, idWidth, Color.WHITE, 9f))
            }
            visibleIndices.forEachIndexed { visiblePosition, fieldIndex ->
                val field = module.fields[fieldIndex]
                val raw = record.values.getOrElse(fieldIndex) { "" }
                row.addView(cell(displayValue(field, raw), fieldWidths[visiblePosition], Color.WHITE, 8.5f))
            }
            val actions = LinearLayout(this).apply {
                orientation = LinearLayout.HORIZONTAL
                gravity = Gravity.CENTER_VERTICAL
                layoutParams = LinearLayout.LayoutParams(actionWidth, -2)
            }
            actions.addView(actionButton("Editar", "Editar", true) { editarRegistro(module, record) })
            actions.addView(actionButton("Eliminar", "Eliminar", false) { confirmarEliminacion(module, record) })
            row.addView(actions)
            table.addView(row)
            table.addView(divider())
        }
        val horizontal = HorizontalScrollView(this).apply {
            isHorizontalScrollBarEnabled = true
            addView(table)
        }
        panel.addView(horizontal, LinearLayout.LayoutParams(-1, -2))
        setContentView(root)

        if (recargar) lifecycleScope.launch {
            try {
                val schemas = listOf(
                    "categoria" to ("id_categoria" to listOf("nombre")),
                    "editorial" to ("id_editorial" to listOf("nombre")),
                    "cliente" to ("id_cliente" to listOf("nombre")),
                    "empleado" to ("id_empleado" to listOf("nombre", "apellido")),
                    "venta" to ("id_venta" to listOf("id_cliente", "id_empleado", "fecha", "total")),
                    "metodo_pago" to ("id_metodo_pago" to listOf("nombre")),
                    "rol" to ("id_rol" to listOf("nombre", "descripcion")),
                    "usuario" to ("id_usuario" to listOf("username", "correo", "nombre", "telefono", "direccion"))
                ).toMap()
                val needed = (module.fields.mapNotNull(AdminField::referenceKey) + module.key).distinct()
                needed.forEach { key ->
                    val schema = schemas[key] ?: (module.primaryKey to module.fields.map(AdminField::column).filter { it != "password" })
                    store.replace(key, remote.fetch(key, schema.first, schema.second))
                }
                mostrarModulo(module, recargar = false)
            } catch (error: Exception) {
                Toast.makeText(this@MainActivity, error.message ?: "No se pudo actualizar desde el servidor.", Toast.LENGTH_LONG).show()
            }
        }
    }

    private fun editarRegistro(module: AdminModule, record: MenuRecord?) {
        if (module.key == "pago") {
            lifecycleScope.launch {
                try {
                    store.replace("metodo_pago", remote.fetch("metodo_pago", "id_metodo_pago", listOf("nombre")))
                } catch (error: Exception) {
                    Toast.makeText(this@MainActivity, "No se pudo actualizar la lista de métodos: ${error.message ?: "sin conexión"}", Toast.LENGTH_LONG).show()
                }
                mostrarFormularioRegistro(module, record)
            }
            return
        }
        mostrarFormularioRegistro(module, record)
    }

    private fun mostrarFormularioRegistro(module: AdminModule, record: MenuRecord?) {
        val form = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(20), dp(8), dp(20), dp(8))
        }
        val inputValues = mutableListOf<() -> String>()
        module.fields.forEachIndexed { index, field ->
            form.addView(TextView(this).apply {
                text = field.label
                setTextColor(Color.WHITE)
                textSize = 13f
                setPadding(0, dp(7), 0, dp(3))
            })
            if (field.referenceKey != null) {
                val options = store.records(field.referenceKey)
                if (field.column == "id_metodo_pago") {
                    val labels = options.map { referenceTitle(field.referenceKey, it) }
                    var selectedIndex = options.indexOfFirst { it.id == record?.values?.getOrNull(index) }.coerceAtLeast(0)
                    val selector = Button(this).apply {
                        text = labels.getOrNull(selectedIndex)?.let { "$it   ▾" } ?: "Seleccionar método de pago   ▾"
                        textSize = 14f
                        isAllCaps = false
                        gravity = Gravity.CENTER_VERTICAL
                        setTextColor(Color.rgb(4, 20, 35))
                        background = actionBackground()
                        backgroundTintList = null
                        setPadding(dp(14), 0, dp(14), 0)
                        contentDescription = "Abrir lista de métodos de pago"
                        setOnClickListener {
                            if (labels.isEmpty()) {
                                Toast.makeText(this@MainActivity, "No hay métodos de pago disponibles.", Toast.LENGTH_SHORT).show()
                            } else {
                                AlertDialog.Builder(this@MainActivity)
                                    .setTitle("Selecciona un método de pago")
                                    .setItems(labels.toTypedArray()) { _, which ->
                                        selectedIndex = which
                                        text = "${labels[which]}   ▾"
                                    }
                                    .show()
                            }
                        }
                    }
                    form.addView(selector, LinearLayout.LayoutParams(-1, dp(52)))
                    inputValues.add { options.getOrNull(selectedIndex)?.id.orEmpty() }
                    return@forEachIndexed
                }
                val spinner = Spinner(this).apply {
                    val labels = options.map { "${referenceTitle(field.referenceKey, it)}  ·  #${it.id}" }
                    adapter = ArrayAdapter(this@MainActivity, android.R.layout.simple_spinner_item, labels).also {
                        it.setDropDownViewResource(android.R.layout.simple_spinner_dropdown_item)
                    }
                    background = actionBackground()
                    contentDescription = "${field.label}, desplegable"
                    setPadding(dp(8), 0, dp(38), 0)
                    val selectedId = record?.values?.getOrNull(index).orEmpty()
                    val selectedIndex = options.indexOfFirst { it.id == selectedId }
                    if (selectedIndex >= 0) setSelection(selectedIndex)
                }
                val selector = FrameLayout(this).apply {
                    addView(spinner, FrameLayout.LayoutParams(-1, dp(46)))
                    addView(TextView(this@MainActivity).apply {
                        text = "▾"
                        textSize = 20f
                        gravity = Gravity.CENTER
                        setTextColor(Color.rgb(4, 20, 35))
                        isClickable = false
                        isFocusable = false
                    }, FrameLayout.LayoutParams(dp(40), dp(46), Gravity.END or Gravity.CENTER_VERTICAL))
                }
                form.addView(selector, LinearLayout.LayoutParams(-1, dp(46)))
                inputValues.add { options.getOrNull(spinner.selectedItemPosition)?.id.orEmpty() }
            } else {
                val input = EditText(this).apply {
                    hint = field.label
                    setSingleLine(true)
                    inputType = when {
                        field.column == "password" -> InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_PASSWORD
                        field.numeric -> InputType.TYPE_CLASS_NUMBER or InputType.TYPE_NUMBER_FLAG_DECIMAL
                        else -> InputType.TYPE_CLASS_TEXT
                    }
                    setText(record?.values?.getOrNull(index).orEmpty())
                    setTextColor(Color.rgb(16, 24, 39))
                    setHintTextColor(Color.rgb(101, 116, 135))
                    setPadding(dp(12), dp(4), dp(12), dp(4))
                    setBackgroundResource(R.drawable.bg_admin_login_input)
                }
                form.addView(input, LinearLayout.LayoutParams(-1, dp(46)))
                inputValues.add { input.text.toString().trim() }
            }
        }
        val scroll = ScrollView(this).apply { addView(form) }
        val title = if (record == null) "Nuevo ${module.title.lowercase()}" else "Editar ${module.title.lowercase()}"
        val dialog = AlertDialog.Builder(this)
            .setCustomTitle(TextView(this).apply {
                text = title
                setTextColor(Color.WHITE)
                textSize = 19f
                setTypeface(typeface, Typeface.BOLD)
                setPadding(dp(22), dp(16), dp(22), dp(4))
            })
            .setView(scroll)
            .setNegativeButton("Cancelar", null)
            .setPositiveButton(if (record == null) "Guardar" else "Actualizar", null)
            .create()
        dialog.setOnShowListener {
            dialog.window?.setBackgroundDrawable(panelBackground())
            dialog.getButton(AlertDialog.BUTTON_POSITIVE).setTextColor(CYAN)
            dialog.getButton(AlertDialog.BUTTON_NEGATIVE).setTextColor(Color.LTGRAY)
            dialog.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener {
                val values = inputValues.map { it() }
                val requiredValues = if (module.key == "usuario" && record != null) values.dropLast(1) else values
                if (requiredValues.any(String::isBlank)) {
                    Toast.makeText(this, "Completa todos los campos.", Toast.LENGTH_SHORT).show()
                    return@setOnClickListener
                }
                val saveButton = dialog.getButton(AlertDialog.BUTTON_POSITIVE)
                saveButton.isEnabled = false
                lifecycleScope.launch {
                    try {
                        val saved = remote.save(module.key, module.primaryKey, module.fields.map(AdminField::column), values, record?.id)
                        store.save(module.key, saved.values, saved.id)
                        dialog.dismiss()
                        mostrarModulo(module)
                        Toast.makeText(this@MainActivity, "Registro guardado en la base de datos.", Toast.LENGTH_SHORT).show()
                    } catch (error: Exception) {
                        saveButton.isEnabled = true
                        Toast.makeText(this@MainActivity, error.message ?: "No se pudo guardar el registro.", Toast.LENGTH_LONG).show()
                    }
                }
            }
        }
        dialog.show()
    }

    private fun confirmarEliminacion(module: AdminModule, record: MenuRecord) {
        val dialog = AlertDialog.Builder(this)
            .setCustomTitle(TextView(this).apply {
                text = "Eliminar registro"
                setTextColor(Color.WHITE)
                textSize = 19f
                setTypeface(typeface, Typeface.BOLD)
                setPadding(dp(22), dp(16), dp(22), dp(4))
            })
            .setMessage("¿Quieres eliminar este registro?")
            .setNegativeButton("Cancelar", null)
            .setPositiveButton("Eliminar", null)
            .create()
        dialog.setOnShowListener {
            dialog.window?.setBackgroundDrawable(panelBackground())
            dialog.getButton(AlertDialog.BUTTON_POSITIVE).setTextColor(CYAN)
            dialog.getButton(AlertDialog.BUTTON_NEGATIVE).setTextColor(Color.LTGRAY)
            dialog.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener { button ->
                button.isEnabled = false
                lifecycleScope.launch {
                    try {
                        remote.delete(module.key, record.id)
                        store.delete(module.key, record.id)
                        dialog.dismiss()
                        mostrarModulo(module)
                        Toast.makeText(this@MainActivity, "Registro eliminado de la base de datos.", Toast.LENGTH_SHORT).show()
                    } catch (error: Exception) {
                        button.isEnabled = true
                        Toast.makeText(this@MainActivity, error.message ?: "No se pudo eliminar el registro.", Toast.LENGTH_LONG).show()
                    }
                }
            }
        }
        dialog.show()
    }

    private fun cell(text: String, widthPx: Int, color: Int, sizeSp: Float, bold: Boolean = false, singleLine: Boolean = false): TextView = TextView(this).apply {
        this.text = text
        setTextColor(color)
        textSize = sizeSp
        if (bold) setTypeface(typeface, Typeface.BOLD)
        gravity = Gravity.CENTER_VERTICAL
        maxLines = if (singleLine) 1 else 2
        ellipsize = android.text.TextUtils.TruncateAt.END
        setPadding(dp(3), dp(3), dp(3), dp(3))
        layoutParams = LinearLayout.LayoutParams(widthPx, -1)
    }

    private fun divider(): View = View(this).apply {
        setBackgroundColor(Color.rgb(42, 57, 75))
        layoutParams = LinearLayout.LayoutParams(-1, dp(1))
    }

    private fun actionButton(label: String, description: String, primary: Boolean, onClick: () -> Unit): Button = Button(this).apply {
        text = label
        contentDescription = description
        textSize = 7.5f
        isAllCaps = false
        setTextColor(if (primary) Color.rgb(4, 20, 35) else Color.WHITE)
        background = if (primary) actionBackground() else GradientDrawable().apply {
            setColor(Color.rgb(24, 94, 202))
            cornerRadius = dp(5).toFloat()
            setStroke(dp(1), Color.rgb(80, 183, 255))
        }
        backgroundTintList = null
        minWidth = 0
        minimumWidth = 0
        minHeight = 0
        minimumHeight = 0
        setPadding(dp(2), 0, dp(2), 0)
        layoutParams = LinearLayout.LayoutParams(dp(52), dp(28)).apply { rightMargin = dp(2) }
        setOnClickListener { onClick() }
    }

    private fun displayValue(field: AdminField, rawValue: String): String {
        if (rawValue.isBlank()) return "—"
        if (field.referenceKey != null) {
            val referenced = store.records(field.referenceKey).firstOrNull { it.id == rawValue }
            if (referenced != null) return referenceTitle(field.referenceKey, referenced)
        }
        return when (field.column) {
            "fecha", "fecha_pago" -> formatDate(rawValue)
            "precio", "monto", "total", "precio_unitario" -> formatMoney(rawValue)
            else -> rawValue
        }
    }

    private fun formatMoney(rawValue: String): String = try {
        val formatter = NumberFormat.getNumberInstance(Locale("es", "CO")).apply {
            isGroupingUsed = true
            minimumFractionDigits = 0
            maximumFractionDigits = 2
        }
        "$${formatter.format(BigDecimal(rawValue))}"
    } catch (_: Exception) {
        rawValue
    }

    private fun referenceTitle(key: String, record: MenuRecord): String = when (key) {
        "empleado" -> record.values.take(2).filter(String::isNotBlank).joinToString(" ")
        "venta" -> "Venta ${record.id}"
        else -> record.values.firstOrNull().orEmpty().ifBlank { "Registro ${record.id}" }
    }

    private fun formatDate(rawValue: String): String = try {
        val input = SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss'Z'", Locale.US).apply { timeZone = TimeZone.getTimeZone("UTC") }
        val date = input.parse(rawValue) ?: return rawValue
        SimpleDateFormat("dd/MM/yy, h:mm a", Locale("es", "CO")).format(date)
    } catch (_: Exception) {
        rawValue
    }

    private fun panelBackground() = GradientDrawable().apply {
        setColor(Color.rgb(6, 8, 14))
        cornerRadius = dp(12).toFloat()
        setStroke(dp(1), Color.rgb(0, 155, 168))
    }

    private fun actionBackground() = GradientDrawable(
        GradientDrawable.Orientation.LEFT_RIGHT,
        intArrayOf(Color.rgb(24, 201, 218), Color.rgb(86, 161, 244))
    ).apply {
        cornerRadius = dp(6).toFloat()
        setStroke(dp(1), Color.rgb(85, 229, 255))
    }

    private fun dp(value: Int): Int = (value * resources.displayMetrics.density).toInt()

    companion object {
        private val CYAN = Color.rgb(34, 220, 244)
        const val EXTRA_USUARIO = "nombre_usuario"
    }
}
