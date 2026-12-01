package com.example.ventadelibrosdigitales

import android.content.Intent
import android.graphics.Color
import android.graphics.drawable.GradientDrawable
import android.os.Bundle
import android.text.Editable
import android.widget.Button
import android.widget.CheckBox
import android.widget.EditText
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.TextView
import android.view.Gravity
import android.view.View
import android.widget.Toast
import android.text.InputType
import androidx.activity.ComponentActivity
import androidx.lifecycle.lifecycleScope
import com.example.ventadelibrosdigitales.data.remote.models.prueba.RetrofitClient
import com.example.ventadelibrosdigitales.data.remote.models.prueba.TokenManager
import kotlinx.coroutines.launch
import com.google.gson.JsonParser

private data class CatalogBook(
    val id: String,
    val titleRes: Int,
    val coverRes: Int,
    val categoryRes: Int,
    val publisherRes: Int?,
    val bestseller: Boolean
)

class LoginActivity : ComponentActivity() {
    private val cuentaLocal by lazy(LazyThreadSafetyMode.NONE) { CuentaLocalStore(this) }
    private val books by lazy {
        listOf(
            CatalogBook("01", R.string.libro_cien_anos, R.drawable.portada_catalogo_01_cien_anios_de_soledad, R.string.categoria_novelas, R.string.editorial_planeta, true),
            CatalogBook("02", R.string.libro_javascript, R.drawable.portada_catalogo_02_javascript_moderno, R.string.categoria_tecnologia, R.string.editorial_pearson, true),
            CatalogBook("03", R.string.libro_principito, R.drawable.portada_catalogo_03_el_principito, R.string.categoria_novelas, R.string.editorial_planeta, true),
            CatalogBook("04", R.string.libro_react, R.drawable.portada_catalogo_04_aprendiendo_react, R.string.categoria_tecnologia, R.string.editorial_oreilly, true),
            CatalogBook("05", R.string.libro_negocios_digitales, R.drawable.portada_catalogo_05_negocios_digitales, R.string.categoria_negocios, null, false),
            CatalogBook("06", R.string.libro_cocina_creativa, R.drawable.portada_catalogo_06_cocina_creativa, R.string.categoria_cocina, null, false),
            CatalogBook("07", R.string.libro_viaje_astral, R.drawable.portada_catalogo_07_viaje_astral, R.string.categoria_fantasia, null, false),
            CatalogBook("08", R.string.libro_marketing_express, R.drawable.portada_catalogo_08_marketing_express, R.string.categoria_negocios, null, false),
            CatalogBook("09", R.string.libro_ciencia_para_todos, R.drawable.portada_catalogo_09_ciencia_para_todos, R.string.categoria_ciencia, null, false),
            CatalogBook("10", R.string.libro_fantasia_urbana, R.drawable.portada_catalogo_10_fantasia_urbana, R.string.categoria_novelas, null, false),
            CatalogBook("11", R.string.libro_romance_ciudad, R.drawable.portada_catalogo_11_romance_en_la_ciudad, R.string.categoria_novelas, null, false),
            CatalogBook("12", R.string.libro_misterios_faro, R.drawable.portada_catalogo_12_misterios_del_viejo_faro, R.string.categoria_novelas, null, false),
            CatalogBook("13", R.string.libro_historia_america, R.drawable.portada_catalogo_13_historia_de_america_latina, R.string.categoria_historia, null, false),
            CatalogBook("14", R.string.libro_diseno_contemporaneo, R.drawable.portada_catalogo_14_diseno_contemporaneo, R.string.categoria_diseno, null, false),
            CatalogBook("15", R.string.libro_ingles_facil, R.drawable.portada_catalogo_15_aprende_ingles_facil, R.string.categoria_idiomas, null, false),
            CatalogBook("16", R.string.libro_desarrollo_personal, R.drawable.portada_catalogo_16_vive_mejor_desarrollo_personal, R.string.categoria_desarrollo, null, false),
            CatalogBook("17", R.string.libro_poder_habito, R.drawable.portada_catalogo_17_el_poder_del_habito, R.string.categoria_desarrollo, null, false),
            CatalogBook("18", R.string.libro_amor_lluvia, R.drawable.portada_catalogo_18_amor_en_la_lluvia, R.string.categoria_novelas, null, false),
            CatalogBook("19", R.string.libro_enigma_nocturno, R.drawable.portada_catalogo_19_enigma_nocturno, R.string.categoria_novelas, null, false),
            CatalogBook("20", R.string.libro_imperios_olvidados, R.drawable.portada_catalogo_20_imperios_olvidados, R.string.categoria_historia, null, false),
            CatalogBook("21", R.string.libro_frances_viajeros, R.drawable.portada_catalogo_21_frances_para_viajeros, R.string.categoria_idiomas, null, false),
            CatalogBook("22", R.string.libro_espacios_creativos, R.drawable.portada_catalogo_22_espacios_creativos, R.string.categoria_diseno, null, false),
            CatalogBook("23", R.string.libro_aprendizaje_profundo, R.drawable.portada_catalogo_23_aprendizaje_profundo, R.string.categoria_tecnologia, null, false),
            CatalogBook("24", R.string.libro_estrategias_ventas, R.drawable.portada_catalogo_24_estrategias_de_ventas, R.string.categoria_negocios, null, false),
            CatalogBook("25", R.string.libro_cuentos_sonar, R.drawable.portada_catalogo_25_cuentos_para_sonar, R.string.categoria_novelas, null, false),
            CatalogBook("26", R.string.libro_escritor_moderno, R.drawable.portada_catalogo_26_guia_del_escritor_moderno, R.string.categoria_escritura, null, false),
            CatalogBook("27", R.string.libro_negocios_sostenibles, R.drawable.portada_catalogo_27_negocios_sostenibles, R.string.categoria_negocios, null, false),
            CatalogBook("28", R.string.libro_mentes_creativas, R.drawable.portada_catalogo_28_mentes_creativas, R.string.categoria_desarrollo, null, false),
            CatalogBook("29", R.string.libro_viajes_luna, R.drawable.portada_catalogo_29_viajes_a_la_luna, R.string.categoria_fantasia, null, false),
            CatalogBook("30", R.string.libro_diseno_ux, R.drawable.portada_catalogo_30_diseno_ux_para_todos, R.string.categoria_tecnologia, null, false)
        )
    }
    private val favoritos = linkedSetOf<String>()
    private val carrito = linkedMapOf<String, Int>()
    private var categoriaActiva: Int? = null
    private var soloMasVendidos = false
    private var usuarioSesion: String? = null
    private var pantallaSecundariaLogin = false
    private lateinit var etBuscar: EditText
    private lateinit var contenedorCatalogo: LinearLayout
    private lateinit var btnFavoritos: Button
    private lateinit var btnCarrito: Button

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        configureDoubleBackExit {
            if (pantallaSecundariaLogin) {
                mostrarFormularioLogin()
                true
            } else {
                false
            }
        }
        mostrarFormularioLogin()
    }

    private fun mostrarLogin() {
        mostrarFormularioLogin()
    }

    private fun mostrarFormularioLogin(usuarioInicial: String = "", claveInicial: String = "") {
        pantallaSecundariaLogin = false
        setContentView(R.layout.actividad_login_formulario)
        val usuario = findViewById<EditText>(R.id.etUsuario)
        val clave = findViewById<EditText>(R.id.etClave)
        val mensaje = findViewById<TextView>(R.id.tvMensajeLogin)
        usuario.setText(usuarioInicial)
        clave.setText(claveInicial)
        configurarVisibilidadClave(clave, findViewById(R.id.cbMostrarClaveLogin))
        findViewById<TextView>(R.id.tvOlvideContrasena).setOnClickListener {
            mostrarRecuperacion(usuario.text.toString().trim())
        }

        findViewById<Button>(R.id.btnIngresar).apply {
            setOnClickListener {
                val nombre = usuario.text.toString().trim()
                val password = clave.text.toString()
                if (nombre.isBlank() || password.isBlank()) {
                    mensaje.text = getString(R.string.mensaje_datos_login)
                    return@setOnClickListener
                }
                isEnabled = false
                mensaje.text = "Conectando con el servidor…"
                lifecycleScope.launch {
                    try {
                        val response = RetrofitClient.create(this@LoginActivity).login(mapOf("username" to nombre, "password" to password))
                        val body = response.body()?.takeIf { it.isJsonObject }?.asJsonObject
                        if (!response.isSuccessful || body == null || body.get("success")?.asBoolean != true) {
                            val errorText = response.errorBody()?.string()
                            val serverMessage = try {
                                errorText?.let { JsonParser().parse(it).asJsonObject.get("message")?.asString }
                            } catch (_: Exception) { null }
                            mensaje.text = body?.get("message")?.asString ?: serverMessage ?: "No se pudo iniciar sesión (${response.code()})."
                            return@launch
                        }
                        val data = body.getAsJsonObject("data")
                        val user = data?.getAsJsonObject("user")
                        val roles = user?.getAsJsonArray("roles")
                        val esAdministrador = roles?.any { item ->
                            item.isJsonObject && item.asJsonObject.get("nombre")?.asString.equals("Administrador", ignoreCase = true)
                        } == true
                        if (!esAdministrador) {
                            mensaje.text = "Esta cuenta no tiene acceso al panel administrativo."
                            return@launch
                        }
                        val token = body.get("token")?.asString.orEmpty()
                        if (token.isBlank()) {
                            mensaje.text = "El servidor no devolvió una sesión válida."
                            return@launch
                        }
                        TokenManager(this@LoginActivity).saveToken(token)
                        abrirMenu(user?.get("username")?.asString ?: nombre)
                    } catch (error: Exception) {
                        val detalle = error.localizedMessage?.takeIf { it.isNotBlank() }
                        mensaje.text = if (detalle == null) {
                            "No se pudo conectar con el servidor. Comprueba que esté iniciado y que el celular use la misma red Wi-Fi."
                        } else {
                            "No se pudo conectar con el servidor: $detalle"
                        }
                    } finally {
                        isEnabled = true
                    }
                }
            }
            isAllCaps = true
            backgroundTintList = null
        }

        findViewById<Button>(R.id.btnAbrirRegistro).setOnClickListener { mostrarRegistro() }
        findViewById<Button>(R.id.btnAbrirRegistro).visibility = View.VISIBLE
    }

    private fun mostrarCategorias() {
        val categoriaIds = listOf<Int?>(
            null,
            R.string.categoria_novelas,
            R.string.categoria_tecnologia,
            R.string.categoria_negocios,
            R.string.categoria_cocina,
            R.string.categoria_fantasia,
            R.string.categoria_ciencia,
            R.string.categoria_historia,
            R.string.categoria_diseno,
            R.string.categoria_idiomas,
            R.string.categoria_desarrollo,
            R.string.categoria_escritura
        )
        val categorias = (listOf(getString(R.string.categoria_todas)) + categoriaIds.drop(1).map { getString(it!!) }).toTypedArray()
        android.app.AlertDialog.Builder(this)
            .setTitle(R.string.filtro_categoria)
            .setItems(categorias) { _, which ->
                categoriaActiva = categoriaIds[which]
                renderizarCatalogo()
            }
            .show()
    }

    private fun renderizarCatalogo() {
        if (!::contenedorCatalogo.isInitialized) return
        val query = etBuscar.text.toString().trim().lowercase()
        val filtered = books.filter { book ->
            val title = getString(book.titleRes).lowercase()
            val category = getString(book.categoryRes).lowercase()
            val matchesQuery = query.isBlank() || title.contains(query) || category.contains(query)
            val matchesCategory = categoriaActiva == null || book.categoryRes == categoriaActiva
            val matchesPopular = !soloMasVendidos || book.bestseller
            matchesQuery && matchesCategory && matchesPopular
        }
        contenedorCatalogo.removeAllViews()
        if (filtered.isEmpty()) {
            contenedorCatalogo.addView(TextView(this).apply {
                setText(R.string.sin_resultados_catalogo)
                setTextColor(Color.LTGRAY)
                gravity = Gravity.CENTER
                textSize = 16f
                setPadding(0, dp(24), 0, dp(24))
            })
            return
        }

        filtered.chunked(2).forEach { pair ->
            val row = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
            pair.forEachIndexed { index, book ->
                row.addView(crearTarjetaLibro(book), LinearLayout.LayoutParams(0, -2, 1f).apply {
                    if (index == 0) rightMargin = dp(7) else leftMargin = dp(7)
                })
            }
            if (pair.size == 1) row.addView(View(this), LinearLayout.LayoutParams(0, 1, 1f).apply {
                leftMargin = dp(7)
            })
            contenedorCatalogo.addView(row, LinearLayout.LayoutParams(-1, -2).apply {
                bottomMargin = dp(14)
            })
        }
    }

    private fun crearTarjetaLibro(book: CatalogBook): View {
        val card = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(10), dp(10), dp(10), dp(10))
            background = GradientDrawable().apply {
                setColor(Color.rgb(31, 32, 39))
                cornerRadius = dp(18).toFloat()
                setStroke(dp(1), Color.rgb(63, 63, 70))
            }
        }
        val cover = ImageView(this).apply {
            setImageResource(book.coverRes)
            scaleType = ImageView.ScaleType.CENTER_CROP
            background = GradientDrawable().apply {
                setColor(Color.rgb(20, 30, 45))
                cornerRadius = dp(16).toFloat()
            }
            contentDescription = getString(R.string.portada_de, getString(book.titleRes))
            clipToOutline = true
        }
        card.addView(cover, LinearLayout.LayoutParams(-1, dp(190)))
        card.addView(TextView(this).apply {
            text = getString(book.categoryRes).uppercase()
            setTextColor(Color.rgb(69, 217, 255))
            textSize = 12f
            setTypeface(typeface, android.graphics.Typeface.BOLD)
            setPadding(0, dp(10), 0, dp(4))
        })
        card.addView(TextView(this).apply {
            text = getString(book.titleRes)
            setTextColor(Color.WHITE)
            textSize = 15f
            setTypeface(typeface, android.graphics.Typeface.BOLD)
            maxLines = 2
        })
        card.addView(TextView(this).apply {
            text = if (book.publisherRes == null) {
                getString(book.categoryRes)
            } else {
                "${getString(book.categoryRes)} · ${getString(book.publisherRes)}"
            }
            setTextColor(Color.LTGRAY)
            textSize = 12f
            maxLines = 2
            setPadding(0, dp(5), 0, dp(6))
        })
        val actions = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
        }
        val favoriteButton = Button(this).apply {
            text = if (book.id in favoritos) "♥" else "♡"
            contentDescription = getString(if (book.id in favoritos) R.string.favorito_quitar else R.string.favorito_agregar)
            setOnClickListener {
                if (!favoritos.add(book.id)) favoritos.remove(book.id)
                actualizarContadores()
                renderizarCatalogo()
            }
        }
        val addButton = Button(this).apply {
            setText(R.string.carrito_agregar)
            textSize = 11f
            setOnClickListener {
                carrito[book.id] = (carrito[book.id] ?: 0) + 1
                actualizarContadores()
                Toast.makeText(this@LoginActivity, R.string.articulo_agregado, Toast.LENGTH_SHORT).show()
            }
        }
        actions.addView(favoriteButton, LinearLayout.LayoutParams(dp(48), -2))
        actions.addView(addButton, LinearLayout.LayoutParams(0, -2, 1f))
        card.addView(actions)
        return card
    }

    private fun mostrarFavoritos() {
        val titles = books.filter { it.id in favoritos }.map { getString(it.titleRes) }
        val message = if (titles.isEmpty()) getString(R.string.favoritos_vacios) else titles.joinToString("\n")
        android.app.AlertDialog.Builder(this)
            .setTitle(R.string.favoritos)
            .setMessage(message)
            .setPositiveButton(R.string.entendido, null)
            .show()
    }

    private fun mostrarCarrito() {
        val items = books.filter { carrito.containsKey(it.id) }
        if (items.isEmpty()) {
            android.app.AlertDialog.Builder(this)
                .setTitle(R.string.carrito)
                .setMessage(R.string.carrito_vacio)
                .setPositiveButton(R.string.entendido, null)
                .show()
            return
        }
        val message = items.joinToString("\n") { book ->
            "${getString(book.titleRes)} × ${carrito[book.id]}"
        }
        android.app.AlertDialog.Builder(this)
            .setTitle(R.string.carrito)
            .setMessage(message)
            .setNegativeButton(R.string.cancelar, null)
            .setPositiveButton(R.string.vaciar_carrito) { _, _ ->
                carrito.clear()
                actualizarContadores()
            }
            .show()
    }

    private fun actualizarContadores() {
        if (::btnFavoritos.isInitialized) {
            btnFavoritos.text = getString(R.string.favoritos_con_conteo, favoritos.size)
        }
        if (::btnCarrito.isInitialized) {
            btnCarrito.text = getString(R.string.carrito_con_conteo, carrito.values.sum())
        }
    }

    private fun dp(value: Int): Int = (value * resources.displayMetrics.density).toInt()

    private fun mostrarRecuperacion(usuarioInicial: String) {
        pantallaSecundariaLogin = true
        setContentView(R.layout.activity_recuperar_clave)
        val usuario = findViewById<EditText>(R.id.etUsuarioRecuperacion)
        val claveNueva = findViewById<EditText>(R.id.etClaveNueva)
        val mensaje = findViewById<TextView>(R.id.tvMensajeRecuperacion)
        usuario.setText(usuarioInicial)
        configurarVisibilidadClave(claveNueva, findViewById(R.id.cbMostrarClaveRecuperacion))

        findViewById<Button>(R.id.btnRestablecerClave).setOnClickListener {
            val email = usuario.text.toString().trim()
            val password = claveNueva.text.toString()
            when {
                email.isBlank() || password.isBlank() -> mensaje.text = getString(R.string.mensaje_datos_login)
                password.length < 6 -> mensaje.text = getString(R.string.mensaje_clave_corta)
                !cuentaLocal.actualizarClave(email, password) -> mensaje.text = getString(R.string.mensaje_usuario_no_encontrado)
                else -> mostrarFormularioLogin(email, password)
            }
        }

        findViewById<Button>(R.id.btnVolverRecuperacion).setOnClickListener { mostrarFormularioLogin(usuarioInicial) }
    }

    private fun mostrarRegistro() {
        pantallaSecundariaLogin = true
        setContentView(R.layout.activity_registro)
        val usuario = findViewById<EditText>(R.id.etRegistroUsuario)
        val clave = findViewById<EditText>(R.id.etRegistroClave)
        val mensaje = findViewById<TextView>(R.id.tvMensajeRegistro)
        configurarVisibilidadClave(clave, findViewById(R.id.cbMostrarClaveRegistro))

        findViewById<Button>(R.id.btnCrearCuenta).setOnClickListener {
            val nombre = usuario.text.toString().trim()
            val password = clave.text.toString()
            mensaje.text = when {
                nombre.isBlank() || password.isBlank() -> getString(R.string.mensaje_datos_registro)
                password.length < 6 -> getString(R.string.mensaje_clave_corta)
                cuentaLocal.hayCuenta() -> getString(R.string.mensaje_cuenta_existente)
                else -> {
                    cuentaLocal.registrar(nombre, password)
                    mostrarFormularioLogin()
                    return@setOnClickListener
                }
            }
        }

        findViewById<Button>(R.id.btnVolverLogin).setOnClickListener { mostrarLogin() }
    }

    private fun abrirMenu(nombre: String) {
        startActivity(
            Intent(this, MainActivity::class.java)
                .putExtra(MainActivity.EXTRA_USUARIO, nombre)
        )
        finish()
    }

    private fun configurarVisibilidadClave(clave: EditText, control: CheckBox) {
        control.setOnCheckedChangeListener { _, mostrar ->
            val posicion = clave.selectionStart.coerceAtLeast(0)
            clave.inputType = if (mostrar) {
                InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_VISIBLE_PASSWORD
            } else {
                InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_PASSWORD
            }
            clave.setSelection(posicion.coerceAtMost(clave.length()))
        }
    }

}
