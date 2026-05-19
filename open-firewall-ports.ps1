# Ouverture des ports FEEDFACTURE dans le pare-feu Windows Server 2022
# Exécuter ce script en tant qu'Administrateur sur le serveur (192.168.2.29)

Write-Host "Ouverture des ports dans le pare-feu Windows..." -ForegroundColor Cyan

# Port 5000 — Backend API (FastAPI/Uvicorn)
New-NetFirewallRule -DisplayName "FEEDFACTURE Backend API (5000)" `
    -Direction Inbound -Protocol TCP -LocalPort 5000 `
    -Action Allow -Profile Domain,Private -ErrorAction SilentlyContinue

# Port 5173 — Frontend Vite Dev Server
New-NetFirewallRule -DisplayName "FEEDFACTURE Frontend Vite (5173)" `
    -Direction Inbound -Protocol TCP -LocalPort 5173 `
    -Action Allow -Profile Domain,Private -ErrorAction SilentlyContinue

Write-Host ""
Write-Host "Ports ouverts avec succes !" -ForegroundColor Green
Write-Host "  - Backend API  : http://192.168.2.29:5000"
Write-Host "  - Frontend     : http://192.168.2.29:5173"
Write-Host ""
Write-Host "Depuis votre machine (192.168.2.33), accedez a :"
Write-Host "  http://192.168.2.29:5173" -ForegroundColor Yellow
