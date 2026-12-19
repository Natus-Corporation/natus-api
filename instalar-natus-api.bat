@echo off
setlocal
cd /d "%~dp0"
title Instalar Natus API
echo.
echo ===== NATUS API - instalacao automatica =====
echo.

where node >nul 2>&1
if errorlevel 1 (
  echo [ERRO] Node.js nao encontrado. Instale a versao LTS em https://nodejs.org e rode este arquivo de novo.
  pause
  exit /b 1
)
node -e "process.exit(+process.versions.node.split('.')[0]>=18?0:1)"
if errorlevel 1 (
  echo [ERRO] Precisa do Node 18 ou mais novo. Atualize em https://nodejs.org
  pause
  exit /b 1
)

echo [1/6] Instalando dependencias...
call npm install --no-audit --no-fund
if errorlevel 1 goto :erro

echo.
echo [2/6] Rodando os testes (devem passar 17, 24 e 9)...
call npm test
if errorlevel 1 goto :erro

cd gateway

echo.
echo [3/6] Conectando ao Cloudflare...
call npx wrangler whoami 2>&1 | findstr /i /c:"not authenticated" >nul
if not errorlevel 1 (
  echo   Vai abrir o navegador: entre na sua conta do Cloudflare e clique em Permitir.
  call npx wrangler login
  if errorlevel 1 goto :erro
)

echo.
echo [4/6] Criando o armazenamento de chaves e creditos (KV)...
findstr /c:"COLE_O_ID_DO_KV_AQUI" wrangler.toml >nul
if errorlevel 1 (
  echo   KV ja configurado, pulando.
) else (
  echo n| call npx wrangler kv namespace create natus-api
  powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\kv-id.ps1"
  if errorlevel 1 goto :erro
)

echo.
set DOM=
set /p DOM="Ligar o dominio api.natuscorp.com agora? (o natuscorp.com precisa estar neste mesmo Cloudflare) S/N [N]: "
if /i "%DOM%"=="S" powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\dominio.ps1"

echo.
echo [5/6] Publicando o gateway e o site...
call npx wrangler deploy
if errorlevel 1 goto :erro

echo.
echo [6/6] Segredos (ficam guardados so no Cloudflare)...
call :segredo GOOGLE_PLACES_KEY "chave do Google Maps (Places API New). Use uma chave SEPARADA da usada pela Natus"
call :segredo ANTHROPIC_KEY "chave da Anthropic (Claude)"
call :admin

echo.
echo ===== Teste rapido =====
set URL=
set /p URL="Cole o endereco que apareceu no deploy (https://....workers.dev ou https://api.natuscorp.com) e tecle Enter: "
if "%URL%"=="" goto :fim
set EMAIL=
set /p EMAIL="Seu e-mail para criar a primeira chave de teste (Enter para pular): "
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\teste.ps1" "%URL%" "%EMAIL%"

:fim
echo.
echo ===== PRONTO =====
echo  - Token de administrador: gateway\ADMIN_TOKEN.txt (guarde e nao compartilhe).
echo  - Para vender creditos por Pix: veja LANCAMENTO.md, item 1.7.
echo  - Alerta de gasto no Google Cloud (R$ 50) e recarga na Anthropic: faca agora.
echo.
pause
exit /b 0

:segredo
call npx wrangler secret list 2>nul | findstr /c:"%~1" >nul
if not errorlevel 1 (
  echo   %~1 ja existe, pulando.
  goto :eof
)
echo.
echo   Cole a %~2 e tecle Enter. O texto nao aparece na tela, e normal.
call npx wrangler secret put %~1
goto :eof

:admin
call npx wrangler secret list 2>nul | findstr /c:"ADMIN_TOKEN" >nul
if not errorlevel 1 (
  echo   ADMIN_TOKEN ja existe, pulando.
  goto :eof
)
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\token.ps1" | call npx wrangler secret put ADMIN_TOKEN
echo   ADMIN_TOKEN criado e salvo em gateway\ADMIN_TOKEN.txt
goto :eof

:erro
echo.
echo [ERRO] Algo falhou. Copie o texto que aparece acima e mande para o Claude.
pause
exit /b 1
