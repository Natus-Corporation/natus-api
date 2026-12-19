$toml = Join-Path $PSScriptRoot '..\gateway\wrangler.toml'
$txt = [IO.File]::ReadAllText($toml)
$novo = [regex]::Replace($txt, '(?m)^#\s*routes\s*=', 'routes =')
[IO.File]::WriteAllText($toml, $novo, (New-Object Text.UTF8Encoding $false))
Write-Host 'Dominio api.natuscorp.com ligado no wrangler.toml'
