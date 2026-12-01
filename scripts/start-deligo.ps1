# DeliGo one-click start (run through START-DELIGO.bat).
# 1. Checks Node.js, SQL Server and the ODBC driver, and explains anything missing.
# 2. First run only: installs packages, creates server\.env, creates the database
#    (original Milestone 2 script + seed + Team_128.sql) if it does not exist yet.
# 3. Starts the API + website and opens http://localhost:5173.
# It never deletes an existing database (use RESET-DATABASE.bat for a fresh seed).
param([switch]$NoStart, [string]$Database = 'LocalDeliveryMarketplace_Team_00')

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

function Say($text, $color = 'Gray') { Write-Host $text -ForegroundColor $color }
function Fail($title, $help) {
  Write-Host ''
  Write-Host "  X  $title" -ForegroundColor Red
  foreach ($line in $help) { Write-Host "     $line" -ForegroundColor Yellow }
  Write-Host ''
  exit 1
}

Write-Host ''
Write-Host '  DeliGo - Team 128 (Databases I, Milestone 3)' -ForegroundColor Magenta
Write-Host '  ---------------------------------------------' -ForegroundColor Magenta

# Make tools installed after this window opened visible.
$env:Path = [Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' + [Environment]::GetEnvironmentVariable('Path', 'User')

# --- 1. Node.js ----------------------------------------------------------------
$node = Get-Command node -ErrorAction SilentlyContinue
if (-not $node) {
  Fail 'Node.js is not installed.' @('Install the LTS version from https://nodejs.org (default options),', 'then double-click START-DELIGO.bat again.')
}
$nodeMajor = [int]((node --version).TrimStart('v').Split('.')[0])
if ($nodeMajor -lt 20) { Fail "Node.js $(node --version) is too old." @('Install the LTS version (20 or newer) from https://nodejs.org.') }
Say "  OK  Node.js $(node --version)" Green

# --- 2. SQL Server ---------------------------------------------------------------
$sqlcmd = Get-Command sqlcmd -ErrorAction SilentlyContinue
if (-not $sqlcmd) {
  Fail 'sqlcmd (SQL Server command-line tools) was not found.' @(
    'Install SQL Server Express (https://www.microsoft.com/sql-server/sql-server-downloads),',
    'or the "sqlcmd" tools, then run START-DELIGO.bat again.')
}
$services = Get-Service -ErrorAction SilentlyContinue | Where-Object { $_.Name -eq 'MSSQL$SQLEXPRESS' -or $_.Name -eq 'MSSQLSERVER' }
if (-not $services) {
  Fail 'No SQL Server instance was found on this computer.' @('Install SQL Server Express (Basic install, instance name SQLEXPRESS).')
}
$svc = $services | Sort-Object { if ($_.Name -eq 'MSSQL$SQLEXPRESS') { 0 } else { 1 } } | Select-Object -First 1
$Server = if ($svc.Name -eq 'MSSQL$SQLEXPRESS') { '.\SQLEXPRESS' } else { '.' }
if ($svc.Status -ne 'Running') {
  Say "  ..  Starting SQL Server ($($svc.Name))"
  try { Start-Service $svc.Name } catch { Fail "SQL Server ($($svc.Name)) is stopped and could not be started." @('Open "Services", find SQL Server, and click Start. Then run this again.') }
}
& sqlcmd -S $Server -E -C -b -Q "SET NOCOUNT ON; SELECT 1" | Out-Null
if ($LASTEXITCODE -ne 0) { Fail "Cannot sign in to SQL Server at $Server with Windows authentication." @('Make sure your Windows user can log in to SQL Server (it can after a default install).') }
Say "  OK  SQL Server at $Server" Green

# --- 3. ODBC driver (used by the API to reach SQL Server) -------------------------
$drivers = @(Get-OdbcDriver -Platform 64-bit -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Name)
$Driver = if ($drivers -contains 'ODBC Driver 18 for SQL Server') { 'ODBC Driver 18 for SQL Server' } elseif ($drivers -contains 'ODBC Driver 17 for SQL Server') { 'ODBC Driver 17 for SQL Server' } else { $null }
if (-not $Driver) {
  Fail 'Microsoft ODBC Driver 18 for SQL Server is not installed.' @('Download it from https://learn.microsoft.com/sql/connect/odbc/download-odbc-driver-for-sql-server', 'then run START-DELIGO.bat again.')
}
Say "  OK  $Driver" Green

# --- 4. Packages (first run) -----------------------------------------------------
if (-not (Test-Path (Join-Path $root 'node_modules'))) {
  Say '  ..  Installing packages (first run only, about 1-2 minutes)...'
  & npm install --no-fund --no-audit
  if ($LASTEXITCODE -ne 0) { Fail 'npm install failed.' @('Check your internet connection and run START-DELIGO.bat again.') }
}
Say '  OK  Packages installed' Green

# --- 5. Configuration (first run) ------------------------------------------------
$envFile = Join-Path $root 'server\.env'
if (-not (Test-Path $envFile)) {
  $bytes = New-Object byte[] 48
  [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
  $secret = [Convert]::ToBase64String($bytes)
  $content = @(
    '# Created by START-DELIGO (local only - do not share)',
    'PORT=4000',
    'CLIENT_ORIGIN=http://localhost:5173',
    "SESSION_SECRET=$secret",
    "DB_CONNECTION_STRING=Driver={$Driver};Server=$Server;Database=$Database;Trusted_Connection=yes;TrustServerCertificate=yes;"
  )
  [IO.File]::WriteAllLines($envFile, $content)
  Say '  OK  Created server\.env' Green
} else {
  Say '  OK  server\.env found' Green
}

# --- 6. Database (first run) -----------------------------------------------------
$exists = (& sqlcmd -S $Server -E -C -h -1 -W -Q "SET NOCOUNT ON; SELECT CASE WHEN DB_ID('$Database') IS NULL THEN 0 ELSE 1 END") | Select-Object -First 1
if ("$exists".Trim() -ne '1') {
  Say "  ..  Creating database $Database (script + seed data + Team_128.sql)..."
  & powershell -NoProfile -ExecutionPolicy Bypass -File (Join-Path $root 'sql\scripts\reset-db.ps1') -Server $Server -Database $Database
  if ($LASTEXITCODE -ne 0) { Fail 'Creating the database failed (see the messages above).' @('Fix the SQL Server problem shown, then run START-DELIGO.bat again.') }
}
Say "  OK  Database $Database" Green

if ($NoStart) { Say '  Setup finished (not starting because of -NoStart).' Cyan; exit 0 }

# --- 7. Start --------------------------------------------------------------------
foreach ($port in 4000, 5173) {
  if (Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue) {
    Fail "Port $port is already in use - DeliGo (or another app) may already be running." @('If DeliGo is already open, just go to http://localhost:5173', 'Otherwise close the other app and run START-DELIGO.bat again.')
  }
}
Write-Host ''
Say '  Starting DeliGo... your browser opens at http://localhost:5173' Cyan
Say '  Keep this window open while you use DeliGo. Close it (or press Ctrl+C) to stop.' Cyan
Say '  Demo logins: customer ahmed.salem / Pass@017  -  more in README.md' Cyan
Write-Host ''

# Open the browser once the website answers.
Start-Process powershell -WindowStyle Hidden -ArgumentList '-NoProfile', '-Command', @'
for ($i = 0; $i -lt 90; $i++) {
  try { Invoke-WebRequest -Uri 'http://localhost:5173' -UseBasicParsing -TimeoutSec 2 | Out-Null; Start-Process 'http://localhost:5173'; break } catch { Start-Sleep -Seconds 1 }
}
'@

& npm run dev
