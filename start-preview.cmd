@echo off
setlocal
cd /d "%~dp0"
set "NGINX_ROOT=%CD%\.tools\nginx-1.31.10"
if not exist "%NGINX_ROOT%\nginx.exe" (
  echo Nginx not found. Run install-nginx.cmd first.
  exit /b 1
)
"%NGINX_ROOT%\nginx.exe" -p "%NGINX_ROOT%/" -c "%CD%\nginx-dev.conf" -t
if errorlevel 1 exit /b 1
start "Manman Nginx Preview" /min "%NGINX_ROOT%\nginx.exe" -p "%NGINX_ROOT%/" -c "%CD%\nginx-dev.conf"
echo Preview started: http://localhost:8080
