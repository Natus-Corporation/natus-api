$ErrorActionPreference = 'Stop'
$gw = Join-Path $PSScriptRoot '..\gateway'
$toml = Join-Path $gw 'wrangler.toml'
$txt = [IO.File]::ReadAllText($toml)
if ($txt -notmatch 'COLE_O_ID_DO_KV_AQUI') { Write-Host 'KV ja configurado no wrangler.toml'; exit 0 }
Push-Location $gw
$out = (& npx wrangler kv namespace list 2>$null | Out-String)
Pop-Location
$m = [regex]::Match($out, '(?s)\[\s*\{.*\}\s*\]')
if (-not $m.Success) { Write-Host 'Nao achei nenhum KV na sua conta. Rode: npx wrangler kv namespace create natus-api'; exit 1 }
$ns = $null
$lista = ConvertFrom-Json $m.Value
foreach ($i in $lista) { if ($i.title -like '*natus-api*') { $ns = $i; break } }
if (-not $ns) { Write-Host 'KV natus-api nao encontrado na sua conta.'; exit 1 }
[IO.File]::WriteAllText($toml, $txt.Replace('COLE_O_ID_DO_KV_AQUI', $ns.id), (New-Object Text.UTF8Encoding $false))
Write-Host ('KV ligado ao gateway: ' + $ns.id)
