<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use App\Models\UsuarioModel;
use Tymon\JWTAuth\Facades\JWTAuth;
use Tymon\JWTAuth\Exceptions\JWTException;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Cookie;
use Illuminate\Support\Facades\Password;

class AuthController extends Controller
{
    public function register(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'username' => 'required|string|max:50|unique:usuario,username',
            'correo' => 'required|email|max:100|unique:usuario,correo',
            'password' => 'required|string|min:8|max:255',
            'nombre' => 'nullable|string|max:100',
            'telefono' => 'nullable|string|max:15',
            'direccion' => 'nullable|string|max:150',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Revisa los datos del registro.',
                'errors' => $validator->errors(),
            ], 422);
        }

        $user = UsuarioModel::create([
            'username' => trim($request->input('username')),
            'correo' => trim($request->input('correo')),
            'password' => Hash::make($request->input('password')),
            'nombre' => $request->input('nombre'),
            'telefono' => $request->input('telefono'),
            'direccion' => $request->input('direccion'),
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Cuenta creada. Un administrador debe asignarle acceso al panel.',
            'data' => [
                'user' => [
                    'id_usuario' => $user->id_usuario,
                    'username' => $user->username,
                    'correo' => $user->correo,
                ],
            ],
        ], 201);
    }

    public function login(Request $request)
    {
        // Validar los datos de entrada
        $validator = Validator::make($request->all(), [
            'username' => 'required|string',
            'password' => 'required|string|min:3',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Error de validación',
                'errors' => $validator->errors()
            ], 422);
        }

        $user = UsuarioModel::where('username', $request->username)->first();

        if (!$user) {
            return response()->json([
                'success' => false,
                'message' => 'Usuario no encontrado'
            ], 401);
        }

        $validPassword = false;
        try {
            $validPassword = Hash::check($request->password, (string) $user->password);
        } catch (\RuntimeException $exception) {
            // Las cuentas creadas por la versión anterior pueden tener texto plano.
        }

        if (! $validPassword && hash_equals((string) $user->password, (string) $request->password)) {
            $user->password = Hash::make($request->password);
            $user->save();
            $validPassword = true;
        }

        if (! $validPassword) {
            return response()->json([
                'success' => false,
                'message' => 'Contraseña incorrecta'
            ], 401);
        }
       
        try {
            // Generar el token JWT
            $token = app(\Tymon\JWTAuth\JWTAuth::class)->fromUser($user);
        } catch (JWTException $e) {
            return response()->json([
                'success' => false,
                'message' => 'No se pudo crear el token'
            ], 500);
        }

        $user->load('roles');

        $responseData = [
            'success' => true,
            'data' => [
                'user' => [
                    'id_usuario' => $user->id_usuario,
                    'username' => $user->username,
                    'correo' => $user->correo,
                    'roles' => $user->roles->map(function ($rol) {
                        return [
                            'id_rol' => $rol->id_rol,
                            'nombre' => $rol->nombre,
                        ];
                    }),
                ]
            ],
            'token' => $token,
            'token_type' => 'bearer',
            'expires_in' => auth('api')->factory()->getTTL() * 60,
        ];

        $cookie = Cookie::make(
        'jwt_token',
        $token,
        auth('api')->factory()->getTTL(),
        '/',
        null,
        false,
        true,
        false,
        'lax'
    );

    
 
   
        return response()->json($responseData)->withCookie($cookie);
    }

    public function logout(Request $request)
    {
        try {
            $jwt = app(\Tymon\JWTAuth\JWTAuth::class);

            // Intentar obtener el token desde el header Authorization
            $token = $jwt->setRequest($request)->getToken();

            if (!$token) {
                return response()->json([
                    'success' => false,
                    'message' => 'No hay sesión activa'
                ], 400);
            }

            // Invalidar el token en la blacklist
            $jwt->invalidate($token);

            $cookie = Cookie::forget('jwt_token');

            return response()->json([
                'success' => true,
                'message' => 'Sesión cerrada correctamente'
            ], 200)->withCookie($cookie);

        } catch (\Tymon\JWTAuth\Exceptions\TokenInvalidException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Token inválido o ya expirado'
            ], 401);
        } catch (\Tymon\JWTAuth\Exceptions\TokenExpiredException $e) {
            return response()->json([
                'success' => false,
                'message' => 'El token ya expiró'
            ], 401);
        } catch (JWTException $e) {
            return response()->json([
                'success' => false,
                'message' => 'No se pudo cerrar la sesión: ' . $e->getMessage()
            ], 500);
        }
    }

    public function me()
    {
        $user = auth('api')->user();

        if (!$user) {
            return response()->json([
                'success' => false,
                'message' => 'Usuario no autenticado'
            ], 401);
        }

        $user->load('roles');

        return response()->json([
            'success' => true,
            'data' => [
                'user' => [
                    'id_usuario' => $user->id_usuario,
                    'username' => $user->username,
                    'correo' => $user->correo,
                    'roles' => $user->roles->map(function ($rol) {
                        return [
                            'id_rol' => $rol->id_rol,
                            'nombre' => $rol->nombre,
                        ];
                    }),
                ]
            ]
        ]);
    }

    public function updateProfile(Request $request)
    {
        $user = auth('api')->user();

        if (! $user) {
            return response()->json([
                'success' => false,
                'message' => 'Usuario no autenticado.',
            ], 401);
        }

        $validator = Validator::make($request->all(), [
            'username' => 'required|string|max:50|unique:usuario,username,' . $user->id_usuario . ',id_usuario',
            'correo' => 'required|email|max:100|unique:usuario,correo,' . $user->id_usuario . ',id_usuario',
            'nombre' => 'nullable|string|max:100',
            'telefono' => 'nullable|string|max:15',
            'direccion' => 'nullable|string|max:150',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Revisa los datos del perfil.',
                'errors' => $validator->errors(),
            ], 422);
        }

        $user->fill($validator->validated());
        $user->save();

        return response()->json([
            'success' => true,
            'message' => 'Perfil actualizado correctamente.',
            'usuario' => [
                'id_usuario' => $user->id_usuario,
                'username' => $user->username,
                'correo' => $user->correo,
                'nombre' => $user->nombre,
                'telefono' => $user->telefono,
                'direccion' => $user->direccion,
            ],
        ]);
    }

    public function sendPasswordResetLink(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'correo' => 'required|email|max:100',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Escribe un correo válido.',
                'errors' => $validator->errors(),
            ], 422);
        }

        try {
            Password::broker('users')->sendResetLink([
                'correo' => $validator->validated()['correo'],
            ]);
        } catch (\Throwable $exception) {
            report($exception);

            return response()->json([
                'success' => false,
                'message' => 'No se pudo enviar el correo de recuperación. Revisa la configuración de correo del servidor.',
            ], 503);
        }

        // Mantener una respuesta genérica evita revelar si el correo está registrado.
        return response()->json([
            'success' => true,
            'message' => 'Si el correo está registrado, recibirás un enlace para restablecer la contraseña.',
        ]);
    }

    public function resetPassword(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'correo' => 'required|email|max:100',
            'token' => 'required|string',
            'password' => 'required|string|min:8|confirmed',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Revisa el correo y la nueva contraseña.',
                'errors' => $validator->errors(),
            ], 422);
        }

        $status = Password::broker('users')->reset(
            $validator->validated(),
            function (UsuarioModel $user, string $password) {
                $user->password = Hash::make($password);
                $user->save();
            }
        );

        if ($status !== Password::PASSWORD_RESET) {
            return response()->json([
                'success' => false,
                'message' => 'El enlace venció o no es válido. Solicita uno nuevo.',
            ], 422);
        }

        return response()->json([
            'success' => true,
            'message' => 'Contraseña restablecida. Ya puedes iniciar sesión.',
        ]);
    }

    public function refresh(Request $request)
    {
        try {
            $jwt = app(\Tymon\JWTAuth\JWTAuth::class);
            $currentToken = $jwt->setRequest($request)->getToken();

            if (! $currentToken) {
                return response()->json([
                    'success' => false,
                    'message' => 'No hay un token para renovar. Inicia sesión nuevamente.',
                ], 401);
            }

            $token = $jwt->refresh($currentToken);
            
            $cookie = Cookie::make(
                'jwt_token',
                $token,
                auth()->factory()->getTTL(),
                '/',
                null,
                false,
                true,
                false,
                'lax'
            );
            return response()->json([
                'success' => true,
                'data' => [
                    'token' => $token,
                    'token_type' => 'bearer',
                    'expires_in' => auth()->factory()->getTTL() * 60,
                ]
            ], 200)->withCookie($cookie);
        } catch (JWTException $e) {
            return response()->json([
                'success' => false,
                'message' => 'La sesión venció. Inicia sesión nuevamente.',
            ], 401);
        }
    }

    //Fucion para ingresar con el login y contraseña, y generar el token JWT
}
