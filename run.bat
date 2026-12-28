@echo off
setlocal
title FileSure Company Search Platform

cd /d "%~dp0"

echo ==================================================
echo   FileSure - Intelligent Company Search Platform
echo ==================================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js is not installed or not on PATH.
  echo Please install Node.js LTS from https://nodejs.org/ and try again.
  pause
  exit /b 1
)

where npm >nul 2>nul
if errorlevel 1 (
  echo [ERROR] npm was not found on PATH.
  pause
  exit /b 1
)

if not exist "node_modules\" (
  echo Installing project dependencies...
  call npm install
  if errorlevel 1 (
    echo [ERROR] npm install failed.
    pause
    exit /b 1
  )
  echo.
)

echo Starting local development server and opening your browser...
echo Press Ctrl+C in this window to stop the server.
echo.

call npm run dev -- --open
if errorlevel 1 (
  echo.
  echo [ERROR] Failed to start the dev server.
  pause
  exit /b 1
)

endlocal
