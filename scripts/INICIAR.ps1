$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
Set-Location ..
if (-not (Get-Command node -ErrorAction SilentlyContinue)) { throw 'Instala Node.js 22.16 o superior de la rama 22.' }
if (-not (Test-Path node_modules)) { npm.cmd ci; if ($LASTEXITCODE -ne 0) { throw 'No se pudieron instalar las dependencias.' } }
node scripts/setup.mjs
if ($LASTEXITCODE -ne 0) { throw 'No se pudo crear la configuración local.' }
npm.cmd run seed
if ($LASTEXITCODE -ne 0) { throw 'No se pudieron preparar los datos.' }
Write-Host 'Abre http://localhost:3000. Las claves están en backend/.env.'
npm.cmd start
