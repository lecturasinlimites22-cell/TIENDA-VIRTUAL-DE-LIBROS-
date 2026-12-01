<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;

class jwtRoleMiddleware
{
    /**
     * Handle an incoming request.
     *
     * @param  \Illuminate\Http\Request  $request
     * @param  \Closure(\Illuminate\Http\Request): (\Illuminate\Http\Response|\Illuminate\Http\RedirectResponse)  $next
     * @return \Illuminate\Http\Response|\Illuminate\Http\RedirectResponse
     */
    public function handle(Request $request, Closure $next)
    {
        $user = auth('api')->user();
        if (! $user || ! $user->roles()->whereRaw('LOWER(nombre) = ?', ['administrador'])->exists()) {
            return response()->json(['success' => false, 'message' => 'Acceso reservado para administradores'], 403);
        }
        return $next($request);
    }
}
