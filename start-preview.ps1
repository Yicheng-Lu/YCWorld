$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$nginxRoot = Join-Path $projectRoot '.tools\nginx-1.31.10'
$nginxExe = Join-Path $nginxRoot 'nginx.exe'
$config = Join-Path $projectRoot 'nginx-dev.conf'

if (-not (Test-Path -LiteralPath $nginxExe)) {
    throw "Nginx is not installed in $nginxRoot. Run install-nginx.cmd first."
}

& $nginxExe -p "$nginxRoot/" -c $config -t
if ($LASTEXITCODE -ne 0) { throw 'Nginx configuration check failed.' }

$running = Get-NetTCPConnection -LocalPort 8080 -State Listen -ErrorAction SilentlyContinue
if ($running) {
    Write-Output 'Port 8080 is already in use. Run stop-preview.cmd or stop the other service.'
    exit 1
}

Start-Process -FilePath $nginxExe -ArgumentList @('-p', "$nginxRoot/", '-c', $config) -WorkingDirectory $nginxRoot -WindowStyle Hidden
Write-Output 'Preview started: http://localhost:8080'
