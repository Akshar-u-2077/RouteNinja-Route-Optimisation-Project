<#
.SYNOPSIS
  Starts all RouteNinja local services without Docker (uses local PostgreSQL 18).
#>
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot

Write-Host "Checking PostgreSQL on localhost:5432..."
$pg = Test-NetConnection -ComputerName localhost -Port 5432 -WarningAction SilentlyContinue
if (-not $pg.TcpTestSucceeded) {
  Write-Error "PostgreSQL is not reachable on localhost:5432. Start your local PostgreSQL service first."
  exit 1
}

Write-Host "Starting Geospatial Service (port 8001)..."
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$root\backend\services\geospatial'; `$env:NOMINATIM_USER_AGENT='RouteNinja-BTechMinorProject/1.0 (student@bit-bangalore.edu.in)'; python -m uvicorn app.main:app --host 0.0.0.0 --port 8001"

Write-Host "Starting Optimization Service (port 8002)..."
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$root\backend\services\optimization'; python -m uvicorn app:app --host 0.0.0.0 --port 8002"

Write-Host "Starting Intelligence Service (port 8003)..."
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$root\backend\services\intelligence'; python -m uvicorn app:app --host 0.0.0.0 --port 8003"

Write-Host "Starting Express Gateway (port 3000)..."
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$root\backend'; node src/index.js"

Write-Host "Starting React Frontend (port 5173)..."
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$root\frontend'; npm run dev -- --host"

Write-Host "All services launched!"
Write-Host "  Frontend : http://localhost:5173"
Write-Host "  Gateway  : http://localhost:3000/health"
Write-Host "  Geo      : http://localhost:8001/health"
Write-Host "  Opt      : http://localhost:8002/health"
Write-Host "  Intel    : http://localhost:8003/health"
