@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul
if not errorlevel 1 (
  node -e "process.exit(Number(process.versions.node.split('.')[0])>=22?0:1)"
  if not errorlevel 1 goto ready
)
echo Bu uygulama Node.js 22 veya daha yeni bir sürüm gerektirir.
choice /c EH /n /m "Node.js LTS Winget ile kurulsun mu? (E/H) "
if errorlevel 2 goto manual
where winget >nul 2>nul
if errorlevel 1 goto manual
winget install --id OpenJS.NodeJS.LTS --exact --source winget --accept-package-agreements --accept-source-agreements
if errorlevel 1 goto manual
echo Kurulum tamamlandıysa bu pencereyi kapatıp BASLAT.cmd dosyasını açın.
pause
exit /b
:manual
echo Node.js LTS sürümünü https://nodejs.org/ adresinden kurup BASLAT.cmd dosyasını açın.
pause
exit /b
:ready
echo Node.js hazır. Uygulama harici npm paketine ihtiyaç duymaz.
call BASLAT.cmd
