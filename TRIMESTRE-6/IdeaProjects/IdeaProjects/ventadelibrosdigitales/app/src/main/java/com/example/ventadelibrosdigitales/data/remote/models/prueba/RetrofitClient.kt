@file:Suppress("unused", "UNUSED_PARAMETER")

package com.example.ventadelibrosdigitales.data.remote.models.prueba

import android.content.Context
import android.content.SharedPreferences
import androidx.core.content.edit
import okhttp3.Interceptor
import okhttp3.OkHttpClient
import okhttp3.Response
import retrofit2.Retrofit
import retrofit2.converter.gson.GsonConverterFactory
import java.util.concurrent.TimeUnit

// 1. CLASE TOKEN MANAGER
class TokenManager(context: Context) {
    private val prefs: SharedPreferences = context.getSharedPreferences("prefs", Context.MODE_PRIVATE)

    fun getToken(): String? {
        return prefs.getString("auth_token", null)
    }

    fun saveToken(token: String) {
        prefs.edit { putString("auth_token", token) }
    }

    fun clearToken() {
        prefs.edit { remove("auth_token") }
    }
}

// 2. INTERCEPTOR DE AUTENTICACIÓN
class AuthInterceptor(private val tokenManager: TokenManager) : Interceptor {
    override fun intercept(chain: Interceptor.Chain): Response {
        val requestBuilder = chain.request().newBuilder()

        tokenManager.getToken()?.let { token ->
            requestBuilder.addHeader("Authorization", "Bearer $token")
        }

        return chain.proceed(requestBuilder.build())
    }
}

// 3. CLIENTE RETROFIT PRINCIPAL
object RetrofitClient {

    private const val BASE_URL = com.example.ventadelibrosdigitales.BuildConfig.API_BASE_URL
    @Volatile
    private var apiService: ApiService? = null

    fun create(context: Context): ApiService {
        apiService?.let { return it }

        return synchronized(this) {
            apiService ?: run {
                val tokenManager = TokenManager(context.applicationContext)
                val client = OkHttpClient.Builder()
                    .addInterceptor(AuthInterceptor(tokenManager))
                    .connectTimeout(6, TimeUnit.SECONDS)
                    .readTimeout(12, TimeUnit.SECONDS)
                    .writeTimeout(12, TimeUnit.SECONDS)
                    .build()

                Retrofit.Builder()
                    .baseUrl(BASE_URL)
                    .client(client)
                    .addConverterFactory(GsonConverterFactory.create())
                    .build()
                    .create(ApiService::class.java)
                    .also { apiService = it }
            }
        }
    }
}
