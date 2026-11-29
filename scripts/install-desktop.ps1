param(
  [string]$ProfileDir = "$env:USERPROFILE\.dsh\profiles\desktop",
  [switch]$DryRun
)

$ErrorActionPreference = 'Stop'
$PluginDir = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$PluginName = 'docx-polisher'
$LegacyName = 'dsh-plugin-govdoc'
$PkgPath = Join-Path $ProfileDir 'package.json'

if (-not (Test-Path (Join-Path $PluginDir 'lib\index.js')) -or -not (Test-Path (Join-Path $PluginDir 'lib\client.js'))) {
  throw "Build artifacts missing in $PluginDir\lib. Run 'pnpm run build' first."
}
if (-not (Test-Path $PkgPath)) {
  throw "DSH profile package.json not found at $PkgPath"
}

$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$backupPath = "$PkgPath.bak-docx-polisher-$stamp"
$fileSpec = "file:" + ($PluginDir -replace '\\', '/')

Write-Host "PluginDir : $PluginDir"
Write-Host "ProfileDir: $ProfileDir"
Write-Host "FileSpec  : $fileSpec"

if ($DryRun) {
  $pkg = Get-Content $PkgPath -Raw | ConvertFrom-Json
  Write-Host "[DryRun] dsh-better-sidebar present: $($pkg.dsh.profile.bundles -contains 'dsh-better-sidebar')"
  Write-Host "[DryRun] legacy $LegacyName present: $($pkg.dsh.profile.bundles -contains $LegacyName)"
  Write-Host "[DryRun] $PluginName already present: $($pkg.dsh.profile.bundles -contains $PluginName)"
  Write-Host "[DryRun] Backup path: $backupPath"
  exit 0
}

Copy-Item -Path $PkgPath -Destination $backupPath -Force
Write-Host "Backed up profile package.json -> $backupPath"

# Remove legacy dsh-plugin-govdoc if present so only docx-polisher claims *.docx
$pkgJson = Get-Content $PkgPath -Raw | ConvertFrom-Json
$hasLegacyBundle = ($pkgJson.dsh.profile.bundles -contains $LegacyName)
$hasLegacyDep = ($null -ne $pkgJson.dependencies.$LegacyName)
$utf8NoBom = New-Object System.Text.UTF8Encoding($false)
if ($hasLegacyBundle) {
  $pkgJson.dsh.profile.bundles = @($pkgJson.dsh.profile.bundles | Where-Object { $_ -ne $LegacyName })
  [System.IO.File]::WriteAllText($PkgPath, ($pkgJson | ConvertTo-Json -Depth 12), $utf8NoBom)
  Write-Host "Removed legacy '$LegacyName' from dsh.profile.bundles"
}

Push-Location $ProfileDir
try {
  if ($hasLegacyDep) {
    pnpm remove $LegacyName
  }
  pnpm add $fileSpec
  if ($LASTEXITCODE -ne 0) { throw "pnpm add failed with exit code $LASTEXITCODE" }
} finally {
  Pop-Location
}

$pkgJson = Get-Content $PkgPath -Raw | ConvertFrom-Json
$bundles = @($pkgJson.dsh.profile.bundles | Where-Object { $_ -ne $LegacyName })
if (-not ($bundles -contains $PluginName)) {
  $bundles += $PluginName
}
$pkgJson.dsh.profile.bundles = $bundles
[System.IO.File]::WriteAllText($PkgPath, ($pkgJson | ConvertTo-Json -Depth 12), $utf8NoBom)
Write-Host "Registered '$PluginName' in dsh.profile.bundles"
Write-Host "Done! Restart DeepSeek Harness Desktop and hard-refresh (Ctrl+Shift+R) to load $PluginName."
