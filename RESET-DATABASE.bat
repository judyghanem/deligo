@echo off
title DeliGo - reset database
echo This DELETES the DeliGo database (LocalDeliveryMarketplace_Team_00) and rebuilds it
echo from the Milestone 2 script, the seed data and Team_128.sql.
echo All orders, accounts and changes made while testing will be lost.
echo.
set /p ok=Type YES to continue:
if /I not "%ok%"=="YES" (
  echo Cancelled. Nothing was changed.
  pause
  exit /b 0
)
powershell -NoProfile -ExecutionPolicy Bypass -Command "$s = if (Get-Service 'MSSQL$SQLEXPRESS' -ErrorAction SilentlyContinue) { '.\SQLEXPRESS' } else { '.' }; & '%~dp0sql\scripts\reset-db.ps1' -Server $s"
echo.
pause
