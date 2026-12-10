# Backend Laravel

La API está implementada con Laravel y escucha en el puerto `8000`. Esta carpeta contiene las rutas, controladores, modelos y dependencias del backend.

## Instalar y ejecutar

Desde `almacen/backend`:

```bash
composer install
```

Crea `.env` a partir de `.env.example`, configura la conexión MySQL y genera las claves necesarias:

```bash
cp .env.example .env
php artisan key:generate
php artisan jwt:secret
php artisan serve --host=127.0.0.1 --port=8001
```

La API responde en `http://127.0.0.1:8001/api/`. No compartas el archivo `.env` ni publiques sus claves.

## Base de datos

Configura las variables `DB_*` en `.env`, activa MySQL y asegúrate de que exista la base `libreria` con el esquema del proyecto. No ejecutes migraciones sobre una base existente sin revisar antes su compatibilidad.

`npm run dev` inicia Vite para los recursos de Laravel; no inicia la API.

Para crear la cuenta inicial en MySQL, configura `ADMIN_INITIAL_PASSWORD` en `.env` y ejecuta:

```bash
php artisan db:seed --class=AdminAccountSeeder
```

La cuenta se crea con usuario `admin`, correo `admin@gmail.com` y rol `Administrador`. La contraseña se guarda cifrada. El seeder no reemplaza la contraseña de una cuenta existente.

La carpeta `ejemplo` es una plantilla separada y no forma parte del backend activo.

## Frontend y autenticación

El panel React usa `REACT_APP_API_URL`; la tienda Vite usa `VITE_API_BASE`. Si no se definen, ambas apuntan a `http://127.0.0.1:8001/api`. Configura estas variables con la URL pública de Laravel al compilar. En el `.env` del backend, `FRONTEND_URL` debe coincidir exactamente con el origen del frontend para permitir CORS.

`POST /api/login` y `POST /api/register` son públicos. El registro crea una cuenta sin rol administrativo; un administrador debe asignarle ese rol. Las rutas del panel requieren `Authorization: Bearer <token>`. La cuenta inicial se crea con `php artisan db:seed --class=AdminAccountSeeder` después de configurar la base de datos.

La recuperación de contraseña envía un enlace por correo. Configura `MAIL_*` y `PASSWORD_RESET_URL` en `.env`; la tabla `password_resets` debe existir. Si falta, créala con `php artisan migrate --path=database/migrations/2014_10_12_100000_create_password_resets_table.php`.
