# Run Quizlet Clone fully offline:
#   1. PostgreSQL inside WSL (Ubuntu-24.04)
#   2. WebSocket proxy for the Neon driver (port 5433)
#   3. Next.js production server (port 3000)
# Usage:  .\start-offline.ps1          (build only if there is no build yet)
#         .\start-offline.ps1 -Build   (force rebuild, e.g. after code changes)
# Press Ctrl+C (or close the window) to stop everything.
param([switch]$Build)

$ErrorActionPreference = "Stop"
$root = $PSScriptRoot
$distro = "Ubuntu-24.04"
$procs = @()

function Test-Port([int]$port) {
  $client = New-Object System.Net.Sockets.TcpClient
  try { $client.Connect("127.0.0.1", $port); return $true }
  catch { return $false }
  finally { $client.Dispose() }
}

function Wait-Port([int]$port, [string]$name, [int]$timeoutSec = 60) {
  $deadline = (Get-Date).AddSeconds($timeoutSec)
  while (-not (Test-Port $port)) {
    if ((Get-Date) -gt $deadline) { throw "$name did not start on port $port within $timeoutSec s" }
    Start-Sleep -Milliseconds 500
  }
  Write-Host "[ok] $name is listening on port $port" -ForegroundColor Green
}

function Stop-Tree($proc) {
  if ($proc -and -not $proc.HasExited) { taskkill /PID $proc.Id /T /F *> $null }
}

# Starts Postgres and keeps WSL alive (WSL shuts down, with Postgres, when idle).
# The argument list is one string so the bash -c command keeps its quotes.
function Start-Postgres {
  Start-Process wsl -PassThru -WindowStyle Hidden -ArgumentList `
    "-d $distro -u root -- bash -c `"service postgresql start; exec sleep infinity`""
}

try {
  if (Test-Port 3000) { throw "Port 3000 is already in use. Close the other app first." }

  # 1. PostgreSQL in WSL
  Write-Host "Starting PostgreSQL in WSL..."
  $pg = Start-Postgres
  $procs += $pg
  Wait-Port 5432 "PostgreSQL"

  # 2. WebSocket proxy
  if (Test-Port 5433) {
    Write-Host "[ok] WebSocket proxy already running on port 5433" -ForegroundColor Green
  } else {
    $procs += Start-Process node -PassThru -NoNewWindow -ArgumentList @(
      "`"$root\packages\db\scripts\ws-proxy.mjs`"")
    Wait-Port 5433 "WebSocket proxy"
  }

  # 3. Build (if needed) and start Next.js
  Set-Location $root
  if ($Build -or -not (Test-Path "$root\apps\nextjs\.next\BUILD_ID")) {
    Write-Host "Building app (takes a few minutes)..."
    pnpm build --filter "@acme/nextjs..."
    if ($LASTEXITCODE -ne 0) { throw "Build failed" }
  }

  Write-Host "Starting web server..."
  $web = Start-Process pnpm.cmd -PassThru -NoNewWindow -WorkingDirectory "$root\apps\nextjs" -ArgumentList "start"
  $procs += $web
  Wait-Port 3000 "Web server"

  Start-Process "http://localhost:3000"
  Write-Host ""
  Write-Host "App is running at http://localhost:3000 - press Ctrl+C to stop." -ForegroundColor Cyan
  while (-not $web.HasExited) {
    if ($pg.HasExited) {
      Write-Host "[warn] WSL keep-alive stopped, restarting PostgreSQL..." -ForegroundColor Yellow
      $pg = Start-Postgres
      $procs += $pg
      Wait-Port 5432 "PostgreSQL"
    }
    Start-Sleep -Seconds 2
  }
}
catch {
  Write-Host "[error] $_" -ForegroundColor Red
  Read-Host "Press Enter to exit"
}
finally {
  Write-Host "Stopping..."
  foreach ($p in $procs) { Stop-Tree $p }
}
