param([string]$u, [string]$email)
$u = $u.Trim().TrimEnd('/')
function Code($p) { try { [int](Invoke-WebRequest ($u + $p) -UseBasicParsing -TimeoutSec 25).StatusCode } catch { if ($_.Exception.Response) { [int]$_.Exception.Response.StatusCode } else { 'sem resposta' } } }
Write-Host ('Site (/)                 : ' + (Code '/') + '  (esperado 200)')
Write-Host ('OpenAPI                  : ' + (Code '/openapi.yaml') + '  (esperado 200)')
Write-Host ('API sem chave (/v1/me)   : ' + (Code '/v1/me') + '  (esperado 401)')
if ($email -and $email.Trim()) {
  try {
    $r = Invoke-RestMethod -Method Post -Uri ($u + '/v1/signup') -ContentType 'application/json' -Body (@{ email = $email.Trim() } | ConvertTo-Json)
    [IO.File]::WriteAllText((Join-Path $PSScriptRoot '..\gateway\MINHA_CHAVE.txt'), $r.chave)
    Write-Host ''
    Write-Host ('Chave criada com ' + $r.creditos + ' creditos (salva em gateway\MINHA_CHAVE.txt):')
    Write-Host $r.chave
    $h = @{ Authorization = ('Bearer ' + $r.chave) }
    $c = Invoke-RestMethod -Uri ($u + '/v1/cnpj/00000000000191') -Headers $h
    Write-Host ('Teste de CNPJ: ' + $c.razao + ' / ' + $c.situacao + ' (gastou ' + $c.creditos_gastos + ' creditos)')
  } catch {
    $msg = $_.ErrorDetails.Message; if (-not $msg) { $msg = $_.Exception.Message }
    Write-Host ('Falhou: ' + $msg)
  }
}
