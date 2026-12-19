@echo off
cd /d "%~dp0"
if not exist node_modules (
  echo Paketler kuruluyor, ilk seferde birkac dakika surebilir...
  call npm.cmd install
)
echo.
echo ORNEK MOD: sunucu gerekmez. Tablette "Network" satirindaki adresi ac.
echo.
call npm.cmd run dev
pause
