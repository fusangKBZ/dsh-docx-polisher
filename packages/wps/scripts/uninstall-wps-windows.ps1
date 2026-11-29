param(
  [string]$AddinName = 'docx-polisher'
)

$ErrorActionPreference = 'Stop'
$AddonsRoot = Join-Path $env:APPDATA 'kingsoft\wps\jsaddons'
$PublishPath = Join-Path $AddonsRoot 'publish.xml'

Get-ChildItem -Path $AddonsRoot -Directory -Filter "${AddinName}_*" -ErrorAction SilentlyContinue | ForEach-Object {
  Remove-Item -Recurse -Force $_.FullName
  Write-Host "Removed $($_.FullName)"
}

if (Test-Path $PublishPath) {
  [xml]$xml = Get-Content -Path $PublishPath -Raw -Encoding UTF8
  $root = $xml.SelectSingleNode('/jsplugins')
  if ($root) {
    $nodes = @($root.SelectNodes("jsplugin[@name='$AddinName'] | jspluginonline[@name='$AddinName']"))
    foreach ($n in $nodes) {
      [void]$root.RemoveChild($n)
    }
    $utf8NoBom = New-Object System.Text.UTF8Encoding($false)
    [System.IO.File]::WriteAllText($PublishPath, $xml.OuterXml, $utf8NoBom)
    Write-Host "Removed '$AddinName' entry from $PublishPath"
  }
}

Write-Host "Uninstalled '$AddinName'. Restart WPS Writer to apply."
