@echo off
setlocal

set "PHP=C:\xampp\php\php.exe"
set "MYSQLD=C:\xampp\mysql\bin\mysqld.exe"
set "MYSQLADMIN=C:\xampp\mysql\bin\mysqladmin.exe"
set "MYSQL_INI=C:\xampp\mysql\bin\my.ini"
set "MYSQL_DATA=%~dp0mysql-runtime-data"
set "BACKEND=%~dp0backend"
set "SERVER_IP="

if not exist "%PHP%" (
  echo No se encontro PHP de XAMPP en %PHP%.
  pause
  exit /b 1
)

if not exist "%BACKEND%\artisan" (
  echo No se encontro el backend Laravel en %BACKEND%.
  pause
  exit /b 1
)

if not exist "%MYSQLD%" (
  echo No se encontro MariaDB de XAMPP en %MYSQLD%.
  pause
  exit /b 1
)

if not exist "%MYSQL_DATA%\ibdata1" (
  echo No se encontro la base de datos local en:
  echo %MYSQL_DATA%
  pause
  exit /b 1
)

"%MYSQLADMIN%" --host=127.0.0.1 --port=3306 --user=root ping >nul 2>&1
if errorlevel 1 (
  echo Iniciando la base de datos local...
  start "MariaDB - Libreria" /min "%MYSQLD%" --defaults-file="%MYSQL_INI%" --basedir="C:\xampp\mysql" --datadir="%MYSQL_DATA%" --innodb-data-home-dir="%MYSQL_DATA%" --innodb-log-group-home-dir="%MYSQL_DATA%" --log-error="%MYSQL_DATA%\mysql-error.log" --port=3306
  set "MYSQL_READY="
  for /l %%I in (1,1,30) do (
    "%MYSQLADMIN%" --host=127.0.0.1 --port=3306 --user=root ping >nul 2>&1
    if not errorlevel 1 set "MYSQL_READY=1"
    if defined MYSQL_READY goto mysql_ready
    timeout /t 1 /nobreak >nul
  )
  echo MariaDB no inicio. No se inicia Laravel para evitar errores de conexion.
  echo Revisa si el puerto 3306 esta ocupado o si hay un error de MySQL.
  pause
  exit /b 1
)

:mysql_ready
echo Base de datos lista.

for /f "tokens=2 delims=:" %%A in ('ipconfig ^| findstr /i "IPv4"') do set "SERVER_IP=%%A"
set "SERVER_IP=%SERVER_IP: =%"

if not defined SERVER_IP (
  echo No pude detectar la direccion IPv4 de esta computadora.
  echo Conectala al Wi-Fi y vuelve a abrir este archivo.
  pause
  exit /b 1
)

echo Iniciando Laravel con la base de datos de la libreria...
echo Direccion local: http://%SERVER_IP%:8000/api
echo Deja esta ventana abierta mientras uses la app.
echo El celular debe estar conectado a la misma red Wi-Fi.
echo.

pushd "%BACKEND%"
"%PHP%" artisan serve --host=%SERVER_IP% --port=8000
set "RESULTADO=%ERRORLEVEL%"
popd

if not "%RESULTADO%"=="0" echo Laravel se detuvo con un error. Revisa el mensaje anterior.
pause
