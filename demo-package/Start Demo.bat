@echo off
title Unilever Demand Planner - Local Demo
cd /d "%~dp0"

echo ==========================================
echo   UNILEVER DEMAND PLANNER - LOCAL DEMO
echo ==========================================
echo.
echo Starting application...
echo.

"%~dp0runtime\node.exe" "%~dp0launch.js"

echo.
echo Application stopped.
pause
