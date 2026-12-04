@echo off
setlocal

set "ADB=%LOCALAPPDATA%\Android\Sdk\platform-tools\adb.exe"
set "APK=%~dp0app\build\outputs\apk\debug\app-debug.apk"

if not exist "%ADB%" (
  echo No se encontro ADB en:
  echo %ADB%
  echo Revisa Android SDK Platform-Tools en IntelliJ IDEA.
  pause
  exit /b 1
)

if not exist "%APK%" (
  echo No se encontro el APK actualizado:
  echo %APK%
  echo Compila primero la variante app Debug en IntelliJ IDEA.
  pause
  exit /b 1
)

echo Iniciando ADB...
"%ADB%" start-server
if errorlevel 1 (
  echo Windows no permitio iniciar ADB. Cierra otros procesos de ADB e intenta otra vez.
  pause
  exit /b 1
)

echo.
echo Dispositivos detectados:
"%ADB%" devices
echo.
echo Desbloquea el Samsung y acepta el aviso "Permitir depuracion USB" si aparece.
"%ADB%" wait-for-device
"%ADB%" install -r "%APK%"
if errorlevel 1 (
  echo No se pudo instalar. Comprueba que el Samsung aparezca como device, no unauthorized.
  pause
  exit /b 1
)

"%ADB%" shell monkey -p com.example.ventadelibrosdigitales 1
echo.
echo App actualizada e iniciada en el celular.
pause
