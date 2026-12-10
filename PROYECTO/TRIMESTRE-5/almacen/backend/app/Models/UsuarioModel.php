<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Tymon\JWTAuth\Contracts\JWTSubject;

class UsuarioModel extends Authenticatable implements JWTSubject
{
    use HasFactory, Notifiable;

    protected $table = 'usuario';
    public $timestamps = false;
    protected $primaryKey = 'id_usuario';
    public $incrementing = true;
    protected $keyType = 'int';

    protected $fillable = [
        'id_usuario',
        'username',
        'password',
        'correo',
        'nombre',
        'telefono',
        'direccion',
    ];

    protected $hidden = [
        'password'
    ];

    // Relación con roles a través de rol_usuario
    public function roles()
    {
        return $this->belongsToMany(
            RolModel::class,
            'rol_usuario',
            'id_usuario',
            'id_rol',
            'id_usuario',
            'id_rol'
        );
    }

    // JWT
    public function getJWTIdentifier()
    {
        return $this->getKey();
    }

    public function getEmailForPasswordReset()
    {
        return $this->correo;
    }

    public function routeNotificationForMail($notification = null)
    {
        return $this->correo;
    }

    public function getJWTCustomClaims()
    {
        return [
            'id_usuario' => $this->id_usuario,
            'username' => $this->username,
            'correo' => $this->correo,
            'roles' => $this->roles->pluck('nombre')->toArray(),
        ];
    }
}
