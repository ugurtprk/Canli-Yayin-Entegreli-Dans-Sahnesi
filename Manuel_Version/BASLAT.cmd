@echo off
chcp 65001 >nul
cd /d "%~dp0"
setlocal
if not defined PORT set "PORT=8766"

if exist "%ProgramFiles%\nodejs\node.exe" set "PATH=%ProgramFiles%\nodejs;%PATH%"
if exist "%LOCALAPPDATA%\Programs\nodejs\node.exe" set "PATH=%LOCALAPPDATA%\Programs\nodejs;%PATH%"
where node >nul 2>nul
if errorlevel 1 goto missing
node -e "process.exit(Number(process.versions.node.split('.')[0])>=22?0:1)"
if errorlevel 1 goto missing
powershell -NoProfile -Command "try { $r=Invoke-WebRequest -UseBasicParsing -TimeoutSec 2 'http://127.0.0.1:%PORT%/api/state'; if ($r.StatusCode -eq 200) { exit 0 } } catch {}; exit 1" >nul 2>nul
if not errorlevel 1 (
 echo %PORT% portu kullanımda. Eski sunucuyu Ctrl+C ile durdurup tekrar deneyin.
 pause
 exit /b 1
)
start "Program İsmi Belirle - Manuel" cmd /k "node server.mjs"
timeout /t 3 /nobreak >nul
start "" "http://127.0.0.1:%PORT%/admin"
exit /b
:missing
echo Node.js 22 veya daha yeni bir sürüm gerekli. KUR.cmd dosyasını çalıştırın.
pause
