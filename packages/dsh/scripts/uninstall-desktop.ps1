param(
  [string]$ProfileDir = "$env:USERPROFILE\.dsh\profiles\desktop"
)

$ErrorActionPreference = 'Stop'
$PluginName = 'docx-polisher'
$PkgPath = Join-Path $ProfileDir 'package.json'

if (-not (Test-Path $PkgPath)) {
  throw "DSH profile package.json not found at $PkgPath"
}

$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
Copy-Item -Path $PkgPath -Destination "$PkgPath.bak-before-uninstall-$stamp" -Force

$pkgJson = Get-Content $PkgPath -Raw | ConvertFrom-Json
$pkgJson.dsh.profile.bundles = @($pkgJson.dsh.profile.bundles | Where-Object { $_ -ne $PluginName })
$utf8NoBom = New-Object System.Text.UTF8Encoding($false)
[System.IO.File]::WriteAllText($PkgPath, ($pkgJson | ConvertTo-Json -Depth 12), $utf8NoBom)

Push-Location $ProfileDir
try {
  pnpm remove $PluginName
} finally {
  Pop-Location
}

Write-Host "Removed $PluginName from $ProfileDir. Restart DeepSeek Harness Desktop to apply."
