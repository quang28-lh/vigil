@echo off
chcp 65001 >nul
title VIGIL - Tram truc thong minh ho tro chong ngu gat (HUST ED3280)

echo ============================================================================
echo   VIGIL - Tram truc thong minh ho tro chong ngu gat
echo   Dai hoc Bach khoa Ha Noi (HUST) - ED3280 - Nhom 07
echo   Detect Early. Rest on Time. Stay Safe.
echo ============================================================================
echo.

cd /d "%~dp0"

where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [LOI] Khong tim thay Node.js tren may tinh nay.
    echo Vui long cai dat Node.js (phien ban 20 tro len) tu https://nodejs.org/
    pause
    exit /b 1
)

if not exist "node_modules" (
    echo [1/2] Dang cai dat thu vien lan dau (npm install)...
    call npm.cmd install
    if %errorlevel% neq 0 (
        echo [LOI] Cai dat thu vien that bai. Vui long kiem tra ket noi mang.
        pause
        exit /b 1
    )
)

echo [2/2] Dang khoi dong may chu cuc bo tai http://127.0.0.1:5173/ ...
echo (Mo trinh duyet sau 2 giay - Nhan Ctrl+C trong cua so nay de dung)
echo.

start "" cmd /c "timeout /t 2 /nobreak >nul && start http://127.0.0.1:5173/"
call npm.cmd run dev -- --port 5173 --host 127.0.0.1
pause
