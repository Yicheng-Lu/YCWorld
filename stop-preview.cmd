@echo off
setlocal
cd /d "%~dp0"
set "NGINX_ROOT=%CD%\.tools\nginx-1.31.10"
if not exist "%NGINX_ROOT%\nginx.exe" (
  echo Nginx is not installed in this project.
  exit /b 0
)
"%NGINX_ROOT%\nginx.exe" -p "%NGINX_ROOT%/" -c "%CD%\nginx-dev.conf" -s quit
