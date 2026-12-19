@echo off
cd /d "%~dp0"
if not exist node_modules (
  echo Paketler kuruluyor, ilk seferde birkac dakika surebilir...
  call npm.cmd install
)
echo.
echo CANLI MOD: once backend calisiyor olmali (http://localhost:8000/health).
echo Tablette "Network" satirindaki adresi ac.
echo.
call npm.cmd run dev:canli
pause
