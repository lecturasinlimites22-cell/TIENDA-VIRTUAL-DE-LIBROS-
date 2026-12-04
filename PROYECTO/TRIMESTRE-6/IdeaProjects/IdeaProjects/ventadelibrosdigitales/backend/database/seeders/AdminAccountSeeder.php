<?php

namespace Database\Seeders;

use App\Models\RolModel;
use App\Models\UsuarioModel;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class AdminAccountSeeder extends Seeder
{
    public function run(): void
    {
        $role = RolModel::firstOrCreate(
            ['nombre' => 'Administrador'],
            ['descripcion' => 'Acceso al panel de administración']
        );

        $admin = UsuarioModel::query()
            ->where('username', 'admin')
            ->orWhere('correo', 'admin@gmail.com')
            ->first() ?? new UsuarioModel();
        $isNewAccount = ! $admin->exists;
        $admin->fill([
            'nombre' => 'Admin Libreria',
            'correo' => 'admin@gmail.com',
            'telefono' => '3000000001',
            'direccion' => 'Bogota',
        ]);

        if ($isNewAccount) {
            $admin->password = Hash::make(env('ADMIN_INITIAL_PASSWORD', '123'));
        }

        $admin->save();
        $admin->roles()->syncWithoutDetaching([$role->getKey()]);
    }
}
