@echo off
echo ============================================
echo   Borsa ^& Haber Panosu — Baslatiliyor
echo ============================================
echo.

cd /d "%~dp0"

echo [1/2] Piyasa ve haber verileri guncelleniyor...
python project\fetch_data.py
echo.

echo [2/2] Sunucu baslatiliyor (http://localhost:8080)...
start "Borsa Panosu Sunucusu" python project\server.py

timeout /t 2 /nobreak >nul
start http://localhost:8080

echo.
echo Pano acildi! Sunucuyu kapamak icin sunucu penceresini kapatin.
