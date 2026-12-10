# Venta de Libros Digital

Aplicación de administración para una tienda de libros. El frontend está hecho con React, la API con Laravel 9 y la base de datos es MySQL.

## Componentes

- `frontend/`: panel React que consume la API Laravel (`REACT_APP_API_URL`).
- `../miproyecto-venta-de-libros (2)/`: tienda React con Vite (`VITE_API_BASE`).
- `backend/`: API Laravel, autenticación JWT y operaciones CRUD.
- `backend/ejemplo/`: plantilla de ejemplo antigua; no es el backend activo.

## Requisitos

PHP 8.0.2 o superior, Composer, Node.js con npm y MySQL. La base de datos `libreria` debe tener el esquema de tablas que usa el proyecto.

## Iniciar Laravel

En una terminal, desde `almacen/backend`:

```bash
composer install
cp .env.example .env
php artisan key:generate
php artisan jwt:secret
```

Configura `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME` y `DB_PASSWORD` en `.env`. Configura `FRONTEND_URL` con el origen exacto de React; para desarrollo suele ser `http://localhost:3000`.

Configura además el envío de correo (`MAIL_*`) y `PASSWORD_RESET_URL` con la URL pública de la tienda; el ejemplo local apunta a `http://localhost:5173`. Si la tabla de restablecimiento aún no existe, créala con `php artisan migrate --path=database/migrations/2014_10_12_100000_create_password_resets_table.php`.

Inicia la API:

```bash
php artisan serve --host=127.0.0.1 --port=8001
```

Comprueba `http://127.0.0.1:8001/api/`; debe responder con un JSON indicando que la API funciona.

Para crear la cuenta administrativa inicial, configura `ADMIN_INITIAL_PASSWORD` en `.env` y ejecuta:

```bash
php artisan db:seed --class=AdminAccountSeeder
```

La cuenta inicial usa el usuario `admin` y el correo `admin@gmail.com`. El seeder no cambia la contraseña de una cuenta que ya existe. No subas `.env` ni compartas sus claves.

## Iniciar React

En otra terminal, desde `almacen/frontend`:

```bash
npm install
```

Copia `.env.example` como `.env` y confirma que `REACT_APP_API_URL` apunte a Laravel:

```env
REACT_APP_API_URL=http://127.0.0.1:8001/api
```

Luego inicia React:

```bash
npm start
```

Al desplegar, configura `REACT_APP_API_URL` para el panel y `VITE_API_BASE` para la tienda con la URL pública de la API antes de compilar cada frontend. Configura también `FRONTEND_URL` en Laravel con el origen público de cada app; si tienen dominios distintos, agrega ambos a `allowed_origins` en `config/cors.php`. Limpia o vuelve a generar la configuración cacheada de Laravel después de cambiar `.env`.

## Acceso y API

`POST /api/login` inicia sesión y devuelve un JWT. `POST /api/register` crea una cuenta sin permisos administrativos; un administrador debe asignarle el rol `Administrador`. Las operaciones que modifican datos requieren `Authorization: Bearer <token>`; las lecturas de catálogo permanecen públicas para la tienda. Para comprobar la sesión usa `GET /api/me`; para cerrar sesión usa `POST /api/logout`. La recuperación usa `POST /api/password/reset-link` y un enlace de un solo uso enviado al correo registrado.

Si aparece `401 Unauthorized`, inicia sesión de nuevo y confirma que el frontend apunta al servidor Laravel correcto y envía el token JWT. Si el navegador bloquea la petición, verifica que `FRONTEND_URL` coincida con el origen del frontend y que CORS esté configurado en Laravel.
