# Publicar la API de la librería en Laravel Cloud

La app Android podrá conectarse aunque la computadora esté apagada cuando Laravel y MySQL estén alojados en Internet. Esta guía prepara el proyecto para Laravel Cloud; no publica datos ni crea servicios de pago.

El plan Starter publicado actualmente cuesta **US$5 al mes más consumo**; la página ofrece el primer mes Starter gratis y créditos de uso. El almacenamiento MySQL se cobra mientras existe, aunque el servicio duerma. Se pueden configurar límites de gasto. Hay que revisar el cálculo final en la cuenta antes de crear recursos.

## Requisitos de esta copia

- El repositorio se conecta desde el proveedor Git y, por ser un proyecto mixto Android/Laravel, Laravel Cloud debe desplegar el directorio `backend`.
- Añadir una base de datos **Laravel MySQL** al entorno. Cloud inyecta `DB_HOST`, `DB_USERNAME`, `DB_PASSWORD` y `DB_DATABASE`.
- Guardar `JWT_SECRET` como secreto. Configurar `APP_ENV=production`, `APP_DEBUG=false` y `APP_URL` con el dominio HTTPS asignado.
- Cloud genera `APP_KEY` para el entorno. No subir `backend/.env` ni copiar credenciales locales a Git.
- La base local contiene tablas, cuentas y datos personales. No importar el archivo SQL original directamente: contiene instrucciones para borrar y volver a crear una base de datos. Preparar un volcado seguro sin `DROP DATABASE` y transferirlo únicamente al servicio y entorno elegidos.

## App Android

La URL del API se inyecta por propiedad de Gradle. Después de conocer el dominio HTTPS de Cloud, construir la app de instalación con:

```powershell
.\gradlew.bat assembleDebug "-PAPI_BASE_URL=https://DOMINIO-DEL-API/api/"
```

Usa la barra final después de `api/`. No uses una IP local ni `http://` en la compilación de producción.

## Nota de mantenimiento

El backend incluido usa Laravel 9. Cloud admite Laravel 9 con PHP 8.2, pero Laravel 9 terminó sus actualizaciones de seguridad en febrero de 2024. Antes de publicar la API con datos reales, conviene actualizar el framework y sus dependencias a una versión con soporte de seguridad vigente y verificar las rutas JWT.
