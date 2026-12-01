@file:Suppress("unused", "SpellCheckingInspection")

package com.example.ventadelibrosdigitales.data.remote

import com.google.gson.annotations.SerializedName

// 1. RESPUESTA PRINCIPAL DEL LOGIN
data class LoginResponse(
    @SerializedName("token") val token: String,
    @SerializedName("refreshToken") val refreshToken: String,
    @SerializedName("user") val user: UserData
)

// 2. MODELO CON LOS DATOS DEL USUARIO
data class UserData(
    @SerializedName("id") val id: Int,
    @SerializedName("nombre") val nombre: String,
    @SerializedName("email") val email: String,
    @SerializedName("rol") val rol: String
)
