# start-backend.ps1 — Start FastAPI RC Lookup backend (FEEDFACTURE v3)
# Engine: HTTP requests (no Playwright browser) — ~2-5s per lookup
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Definition

# Try to find python.exe
$python = 'python.exe'
if (Test-Path "$root\.venv\Scripts\python.exe") {
    $python = "$root\.venv\Scripts\python.exe"
    Write-Host "Using virtual environment python."
}
else {
    Write-Host "Using system python."
}

# Ensure dependencies are installed
$req = Join-Path $root 'scraper\requirements.txt'
if (Test-Path $req) {
    Write-Host "Checking Python dependencies..."
    & $python -m pip install -r $req --quiet
}

# Start uvicorn FastAPI server
$scraperDir = Join-Path $root 'scraper'
Write-Host ""
Write-Host "============================================"
Write-Host "  FEEDFACTURE API v3.0 (requests engine)"
Write-Host "  Lookup RC en ~2-5 secondes"
Write-Host "============================================"
Write-Host "Starting on http://127.0.0.1:5000 ..."
Write-Host ""

# Create logs directory if it doesn't exist
if (-not (Test-Path "$root\logs")) { New-Item -ItemType Directory -Path "$root\logs" | Out-Null }

# Start process
Start-Process -FilePath $python `
    -ArgumentList "-m uvicorn api:app --host 0.0.0.0 --port 5000" `
    -WorkingDirectory $scraperDir `
    -WindowStyle Hidden

# Wait for /health to become available
$healthUrl = "http://127.0.0.1:5000/health"
$timeout = 20
Write-Host "Waiting for API to be ready..."

for ($i = 0; $i -lt $timeout; $i++) {
    Start-Sleep -Seconds 1
    try {
        $resp = Invoke-RestMethod -Uri $healthUrl -UseBasicParsing -ErrorAction Ignore
        if ($resp.status -eq "ok") {
            Write-Host ""
            Write-Host "✅ API prete et operationnelle !"
            Write-Host "   Swagger UI : http://127.0.0.1:5000/docs"
            Write-Host "   Health     : http://127.0.0.1:5000/health"
            Write-Host "   Lookup     : http://127.0.0.1:5000/api/rc/lookup?rc=05+A+4223104+-+01/46"
            Write-Host ""
            return
        }
    }
    catch {
        # Ignore errors during startup
    }
}

Write-Warning "API did not respond within $timeout seconds."
