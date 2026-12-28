param(
    [int]$Port = 8000
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
Set-Location $root

if (-not $env:APP_ENV) { $env:APP_ENV = "production" }
if (-not $env:APP_DEBUG) { $env:APP_DEBUG = "false" }

go build -o storage/framework/app.exe .
.\storage\framework\app.exe migrate --force
Start-Process -FilePath ".\storage\framework\app.exe" -ArgumentList @("queue:work") -WindowStyle Hidden
.\storage\framework\app.exe serve --host 0.0.0.0 --port $Port
