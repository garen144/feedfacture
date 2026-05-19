# start-dev.ps1 — Start backend scraper and frontend dev server
# Usage: Open PowerShell in repo root and run: .\start-dev.ps1

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Definition

# Activate venv if available
$activate = Join-Path $root '.venv\Scripts\Activate.ps1'
$python = Join-Path $root '.venv\Scripts\python.exe'
if (Test-Path $activate) {
    Write-Host 'Activating venv...'
    & $activate
} else {
    Write-Warning '.venv not found - ensure python is on PATH or create a virtualenv.'
}

# Configure backend env
$env:SIDJILCOM_HOST = '127.0.0.1'
$env:SIDJILCOM_PORT = '5000'

# Start backend via start-backend.ps1 (ensures deps and health check)
$backendStarter = Join-Path $root 'start-backend.ps1'
if (Test-Path $backendStarter) {
    Write-Host 'Starting backend via start-backend.ps1...'
    powershell -NoProfile -ExecutionPolicy Bypass -File $backendStarter
} else {
    Write-Warning 'start-backend.ps1 not found — attempting direct start.'
    if (Test-Path $python) {
        Start-Process -FilePath $python -ArgumentList '-m sidjilcom_scraper.app' -WindowStyle Hidden
    } else {
        Start-Process -FilePath 'python' -ArgumentList '-m sidjilcom_scraper.app' -WindowStyle Hidden
    }
}

# Start frontend dev server (Vite)
Write-Host 'Starting frontend (Vite)...'
Push-Location (Join-Path $root 'app')
npm run dev
Pop-Location
