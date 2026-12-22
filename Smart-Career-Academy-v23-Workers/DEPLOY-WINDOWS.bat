@echo off
setlocal
cd /d "%~dp0"

where npx.cmd >nul 2>&1
if errorlevel 1 (
    echo Install Node.js LTS terlebih dahulu: https://nodejs.org/
    pause
    exit /b 1
)

echo Login ke Cloudflare. Pilih akun guru atau sekolah.
call npx --yes wrangler@4.173.1 login
if errorlevel 1 goto failed

echo Deploy Worker dan siapkan database D1.
call npx --yes wrangler@4.173.1 deploy
if errorlevel 1 goto failed

echo Deployment selesai. Buka dashboard Worker, Settings, Variables and Secrets.
echo Tambahkan ADMIN_PASSWORD dan AUTH_PEPPER sebagai Secret sesuai README.
pause
exit /b 0

:failed
echo Deployment gagal. Periksa pesan error di atas.
pause
exit /b 1
