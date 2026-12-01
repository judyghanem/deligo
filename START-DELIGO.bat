@echo off
title DeliGo - Team 128
rem Double-click to set up (first time) and start DeliGo. Keep this window open while using it.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\start-deligo.ps1"
echo.
pause
