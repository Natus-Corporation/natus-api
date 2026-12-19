$c = 'abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'
$b = New-Object byte[] 48
[Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b)
$t = -join ($b | ForEach-Object { $c[$_ % $c.Length] })
[IO.File]::WriteAllText((Join-Path $PSScriptRoot '..\gateway\ADMIN_TOKEN.txt'), $t, (New-Object Text.UTF8Encoding $false))
[Console]::Out.Write($t)
