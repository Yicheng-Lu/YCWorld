@echo off
setlocal
cd /d "%~dp0"
set "TOOLS_ROOT=%CD%\.tools"
set "NGINX_ROOT=%TOOLS_ROOT%\nginx-1.31.10"
set "ARCHIVE=%TOOLS_ROOT%\nginx-1.31.10.zip"
if exist "%NGINX_ROOT%\nginx.exe" (
  echo Project-local Nginx is already installed.
  exit /b 0
)
if not exist "%ARCHIVE%" (
  echo Official Nginx archive not found: %ARCHIVE%
  exit /b 1
)
tar.exe -xf "%ARCHIVE%" -C "%TOOLS_ROOT%"
if not exist "%NGINX_ROOT%\nginx.exe" (
  echo nginx.exe was not found after extraction.
  exit /b 1
)
echo Project-local Nginx installed. Run start-preview.cmd
