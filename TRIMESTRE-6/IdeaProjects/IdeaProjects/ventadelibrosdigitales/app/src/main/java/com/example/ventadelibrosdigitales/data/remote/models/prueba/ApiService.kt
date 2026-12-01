package com.example.ventadelibrosdigitales.data.remote.models.prueba

import com.google.gson.JsonElement
import retrofit2.Response
import retrofit2.http.Body
import retrofit2.http.DELETE
import retrofit2.http.GET
import retrofit2.http.POST
import retrofit2.http.PUT
import retrofit2.http.Path

interface ApiService {
    @POST("login") suspend fun login(@Body body: Map<String, String>): Response<JsonElement>
    @POST("logout") suspend fun logout(): Response<JsonElement>
    @GET("{endpoint}") suspend fun list(@Path(value = "endpoint", encoded = true) endpoint: String): Response<JsonElement>
    @POST("{endpoint}") suspend fun create(@Path(value = "endpoint", encoded = true) endpoint: String, @Body body: Map<String, @JvmSuppressWildcards Any?>): Response<JsonElement>
    @PUT("{endpoint}/{id}") suspend fun update(@Path(value = "endpoint", encoded = true) endpoint: String, @Path(value = "id", encoded = true) id: String, @Body body: Map<String, @JvmSuppressWildcards Any?>): Response<JsonElement>
    @PUT("{endpoint}/{id}/{secondId}") suspend fun updateComposite(@Path(value = "endpoint", encoded = true) endpoint: String, @Path(value = "id", encoded = true) id: String, @Path(value = "secondId", encoded = true) secondId: String, @Body body: Map<String, @JvmSuppressWildcards Any?>): Response<JsonElement>
    @DELETE("{endpoint}/{id}") suspend fun delete(@Path(value = "endpoint", encoded = true) endpoint: String, @Path(value = "id", encoded = true) id: String): Response<JsonElement>
    @DELETE("{endpoint}/{id}/{secondId}") suspend fun deleteComposite(@Path(value = "endpoint", encoded = true) endpoint: String, @Path(value = "id", encoded = true) id: String, @Path(value = "secondId", encoded = true) secondId: String): Response<JsonElement>
}
