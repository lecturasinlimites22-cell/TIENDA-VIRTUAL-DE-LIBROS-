# Backend Laravel

La API está implementada con Laravel y escucha en el puerto `8000`. Esta carpeta contiene las rutas, controladores, modelos y dependencias del backend.

## Iniciar

Desde `almacen/backend`, ejecuta:

```bash
npm start
```

Esto equivale a `php artisan serve --host=127.0.0.1 --port=8000`. La respuesta de estado está en `http://127.0.0.1:8000/api/`.

## Base de datos

Configura las variables `DB_*` en `.env`, activa MySQL y asegúrate de que exista la base `libreria` con el esquema del proyecto. No ejecutes migraciones sobre una base existente sin revisar antes su compatibilidad.

`npm run dev` inicia Vite para los recursos de Laravel; no inicia la API.

Para crear la cuenta inicial en MySQL, configura `ADMIN_INITIAL_PASSWORD` en `.env` y ejecuta:

```bash
php artisan db:seed --class=AdminAccountSeeder
```

La cuenta se crea con usuario `admin`, correo `admin@gmail.com` y rol `Administrador`. La contraseña se guarda cifrada. El seeder no reemplaza la contraseña de una cuenta existente.

La carpeta `ejemplo` es una plantilla separada y no forma parte del backend activo.
