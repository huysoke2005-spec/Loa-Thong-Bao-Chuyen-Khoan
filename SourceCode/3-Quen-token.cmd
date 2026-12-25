@echo off
setlocal DisableDelayedExpansion
chcp 65001 >nul
title Loa MB V14 - MB Live
cd /d "%~dp0" || exit /b 1
set "SEPAY_TEST_SECRET="
set "NO_PROXY=127.0.0.1,localhost"
set "PYTHONUTF8=1"
if exist "%USERPROFILE%\.platformio\penv\Scripts\python.exe" (
  "%USERPROFILE%\.platformio\penv\Scripts\python.exe" -B -u "chay.py" forget
) else (
  where.exe py.exe >nul 2>nul
  if errorlevel 1 (
    python.exe -B -u "chay.py" forget
  ) else (
    py.exe -3 -B -u "chay.py" forget
  )
)
pause
