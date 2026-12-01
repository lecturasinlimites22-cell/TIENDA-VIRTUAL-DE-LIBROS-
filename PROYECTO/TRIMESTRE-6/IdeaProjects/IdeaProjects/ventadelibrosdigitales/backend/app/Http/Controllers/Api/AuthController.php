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

class AuthController extends Controller
{
    public function register(Request $request)
    {
        $data = $request->validate([
            'username' => 'required|string|max:50|unique:usuario,username',
            'password' => 'required|string|min:6|max:255',
            'correo' => 'required|email|max:100|unique:usuario,correo',
            'nombre' => 'required|string|max:100',
            'telefono' => 'required|string|max:15',
            'direccion' => 'nullable|string|max:150',
        ]);
        $data['password'] = Hash::make($data['password']);
        $user = UsuarioModel::create($data);
        $userRole = \App\Models\RolModel::whereRaw('LOWER(nombre) = ?', ['usuario'])->first();
        if ($userRole) $user->roles()->sync([$userRole->id_rol]);
        return response()->json(['success' => true, 'usuario' => [
            'id_usuario' => $user->id_usuario, 'username' => $user->username, 'correo' => $user->correo,
            'nombre' => $user->nombre, 'telefono' => $user->telefono, 'direccion' => $user->direccion,
        ]], 201);
    }

    public function recoverPassword(Request $request)
    {
        $data = $request->validate([
            'correo' => 'required|email', 'telefono' => 'required|string',
            'password' => 'required|string|min:6|max:255',
        ]);
        $user = UsuarioModel::where('correo', $data['correo'])->where('telefono', $data['telefono'])->first();
        if (! $user) return response()->json(['success' => false, 'message' => 'No se encontró una cuenta con esos datos'], 404);
        $user->password = Hash::make($data['password']);
        $user->save();
        return response()->json(['success' => true, 'message' => 'Contraseña actualizada']);
    }

    public function updateProfile(Request $request)
    {
        $user = auth('api')->user();
        $data = $request->validate([
            'username' => 'sometimes|required|string|max:50|unique:usuario,username,' . $user->id_usuario . ',id_usuario',
            'correo' => 'sometimes|nullable|email|max:100|unique:usuario,correo,' . $user->id_usuario . ',id_usuario',
            'nombre' => 'sometimes|nullable|string|max:100', 'telefono' => 'sometimes|nullable|string|max:15',
            'direccion' => 'sometimes|nullable|string|max:150',
        ]);
        $user->fill($data)->save();
        return response()->json(['usuario' => [
            'id_usuario' => $user->id_usuario, 'username' => $user->username, 'correo' => $user->correo,
            'nombre' => $user->nombre, 'telefono' => $user->telefono, 'direccion' => $user->direccion,
        ]]);
    }

    public function updatePassword(Request $request)
    {
        $data = $request->validate(['current_password' => 'required|string', 'password' => 'required|string|min:6|max:255']);
        $user = auth('api')->user();
        if (! Hash::check($data['current_password'], $user->password)) {
            return response()->json(['success' => false, 'message' => 'La contraseña actual no es correcta'], 422);
        }
        $user->password = Hash::make($data['password']);
        $user->save();
        return response()->json(['success' => true, 'message' => 'Contraseña actualizada']);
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

        // Prefer the account name. An email is accepted only when it identifies one account.
        $login = trim((string) $request->username);
        $user = UsuarioModel::where('username', $login)->first();
        if (! $user) {
            $emailMatches = UsuarioModel::where('correo', $login)->limit(2)->get();
            if ($emailMatches->count() > 1) {
                return response()->json([
                    'success' => false,
                    'message' => 'Ese correo pertenece a más de una cuenta. Inicia sesión con tu nombre de usuario.',
                ], 422);
            }
            $user = $emailMatches->first();
        }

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

        // The imported MySQL project stored passwords as SHA-256 hex strings.
        // Upgrade that legacy value after a successful login so future checks use Laravel hashes.
        if (! $validPassword && preg_match('/^[a-f0-9]{64}$/i', (string) $user->password)
            && hash_equals(strtolower((string) $user->password), hash('sha256', (string) $request->password))) {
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
                    'nombre' => $user->nombre,
                    'telefono' => $user->telefono,
                    'direccion' => $user->direccion,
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
                    'nombre' => $user->nombre,
                    'telefono' => $user->telefono,
                    'direccion' => $user->direccion,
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

    public function refresh(Request $request)
    {
        try {
            $jwt = app(\Tymon\JWTAuth\JWTAuth::class);
                $token = $jwt->refresh($jwt->getToken());
            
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
                'message' => 'No se pudo refrescar el token' . $e->getMessage()
            ], 500);
            }
    }

    //Fucion para ingresar con el login y contraseña, y generar el token JWT
}
