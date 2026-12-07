param(
  [string]$SourceDir = '',
  [string]$AddinName = 'docx-polisher',
  [string]$Version = '0.4.2',
  [switch]$EnableOemLocalServer
)

$ErrorActionPreference = 'Stop'

if (-not $SourceDir) {
  $candidateParent = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
  if (Test-Path (Join-Path $candidateParent 'ribbon.xml')) {
    $SourceDir = $candidateParent
  } elseif (Test-Path (Join-Path $candidateParent 'dist\ribbon.xml')) {
    $SourceDir = Join-Path $candidateParent 'dist'
  } else {
    throw "Cannot locate built WPS add-in files (ribbon.xml). Run 'pnpm --filter @docx-polisher/wps-addin build' first or pass -SourceDir."
  }
}

$AddonsRoot = Join-Path $env:APPDATA 'kingsoft\wps\jsaddons'
$FolderName = "${AddinName}_${Version}"
$TargetDir = Join-Path $AddonsRoot $FolderName
$PublishPath = Join-Path $AddonsRoot 'publish.xml'

New-Item -ItemType Directory -Force -Path $AddonsRoot | Out-Null
if (Test-Path $TargetDir) {
  Remove-Item -Recurse -Force $TargetDir
}
New-Item -ItemType Directory -Force -Path $TargetDir | Out-Null

# Copy static add-in assets excluding nested install-scripts and root helper files
Get-ChildItem -Path $SourceDir -Force | Where-Object { $_.Name -notin @('install-scripts', 'publish.xml', 'publish-intranet.xml', 'README.md') -and $_.Extension -ne '.bat' } | ForEach-Object {
  Copy-Item -Path $_.FullName -Destination $TargetDir -Recurse -Force
}

$utf8NoBom = New-Object System.Text.UTF8Encoding($false)
$fileUrl = 'file:///' + ($TargetDir -replace '\\', '/') + '/'

if (Test-Path $PublishPath) {
  Copy-Item -Path $PublishPath -Destination "$PublishPath.bak-$(Get-Date -Format 'yyyyMMdd-HHmmss')" -Force
  [xml]$xml = Get-Content -Path $PublishPath -Raw -Encoding UTF8
  $root = $xml.SelectSingleNode('/jsplugins')
  if (-not $root) {
    [xml]$xml = '<?xml version="1.0" encoding="UTF-8"?><jsplugins></jsplugins>'
    $root = $xml.SelectSingleNode('/jsplugins')
  }
  $existingNodes = @($root.SelectNodes("jsplugin[@name='$AddinName']"))
  foreach ($n in $existingNodes) {
    [void]$root.RemoveChild($n)
  }
  $node = $xml.CreateElement('jsplugin')
  $node.SetAttribute('type', 'wps')
  $node.SetAttribute('name', $AddinName)
  $node.SetAttribute('url', $fileUrl)
  $node.SetAttribute('version', $Version)
  $node.SetAttribute('enable', 'enable_dev')
  $node.SetAttribute('install', 'null')
  [void]$root.AppendChild($node)
  [System.IO.File]::WriteAllText($PublishPath, $xml.OuterXml, $utf8NoBom)
} else {
  $xmlText = @"
<?xml version="1.0" encoding="UTF-8"?>
<jsplugins>
  <jsplugin type="wps" name="$AddinName" url="$fileUrl" version="$Version" enable="enable_dev" install="null" />
</jsplugins>
"@
  [System.IO.File]::WriteAllText($PublishPath, $xmlText, $utf8NoBom)
}

Write-Host "Installed WPS add-in '$AddinName' -> $TargetDir"
Write-Host "Updated publish.xml -> $PublishPath"

if ($EnableOemLocalServer) {
  $oemCandidates = Get-ChildItem -Path "$env:LOCALAPPDATA\Kingsoft\WPS Office" -Recurse -Filter 'oem.ini' -ErrorAction SilentlyContinue
  foreach ($oem in $oemCandidates) {
    $raw = Get-Content $oem.FullName -Raw -ErrorAction SilentlyContinue
    if ($raw -notmatch 'JSPluginsServer=') {
      Copy-Item $oem.FullName "$($oem.FullName).bak-$(Get-Date -Format 'yyyyMMdd-HHmmss')" -Force
      $publishUri = 'file:///' + ($PublishPath -replace '\\', '/')
      Add-Content -Path $oem.FullName -Value "`r`n[Server]`r`nJSPluginsServer=$publishUri`r`n"
      Write-Host "Configured JSPluginsServer in $($oem.FullName)"
    }
  }
}

Write-Host ""
Write-Host "Done! Please fully close and reopen WPS Writer, then look for the '公文润色' tab in the top ribbon."
Write-Host "Note: On WPS Personal Edition, if the tab does not appear, re-run with -EnableOemLocalServer or configure publish.xml in oem.ini."
