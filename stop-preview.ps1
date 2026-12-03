$projectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$nginxRoot = Join-Path $projectRoot '.tools\nginx-1.31.10'
$nginxExe = Join-Path $nginxRoot 'nginx.exe'
$config = Join-Path $projectRoot 'nginx-dev.conf'

if (-not (Test-Path -LiteralPath $nginxExe)) {
    Write-Output 'Nginx is not installed in this project.'
    exit 0
}

& $nginxExe -p "$nginxRoot/" -c $config -s quit
if ($LASTEXITCODE -ne 0) { Write-Output 'Nginx is not running or the stop signal failed.' }
