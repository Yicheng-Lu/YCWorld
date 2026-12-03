$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$toolsRoot = Join-Path $projectRoot '.tools'
$zipPath = Join-Path $toolsRoot 'nginx-1.31.10.zip'
$nginxRoot = Join-Path $toolsRoot 'nginx-1.31.10'

if (Test-Path -LiteralPath (Join-Path $nginxRoot 'nginx.exe')) {
    Write-Output 'Project-local Nginx is already installed.'
    exit 0
}
if (-not (Test-Path -LiteralPath $zipPath)) {
    throw "Official Nginx archive not found: $zipPath"
}

Expand-Archive -LiteralPath $zipPath -DestinationPath $toolsRoot -Force
if (-not (Test-Path -LiteralPath (Join-Path $nginxRoot 'nginx.exe'))) {
    throw 'nginx.exe was not found after extraction.'
}
Write-Output 'Project-local Nginx installed. Run .\start-preview.cmd'
