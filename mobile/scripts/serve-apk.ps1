param(
  [int]$Port = 8088,
  [string]$ApkName = 'nyumbalink.apk',
  [string]$IP
)

$ErrorActionPreference = 'Stop'
$mobileDir = Split-Path -Parent $PSScriptRoot
$apkDir = Join-Path $mobileDir 'apk'
$apkPath = Join-Path $apkDir $ApkName

if (-not (Test-Path $apkPath)) {
  throw "APK not found: $apkPath. Run scripts\build-apk.ps1 first."
}

if (-not $IP) {
  # Prefer the real LAN adapter; Windows mobile-hotspot adapters often appear first.
  $IP = Get-NetIPAddress -AddressFamily IPv4 |
    Where-Object {
      $_.IPAddress -notlike '127.*' -and
      $_.IPAddress -notlike '169.254.*' -and
      $_.InterfaceAlias -notlike 'Local Area Connection*'
    } |
    Sort-Object @{ Expression = { if ($_.InterfaceAlias -match 'Ethernet|Wi-Fi') { 0 } else { 1 } } } |
    Select-Object -First 1 -ExpandProperty IPAddress
}

if (-not $IP) {
  throw 'No LAN IPv4 address found. Pass -IP <your-LAN-IP>.'
}

$url = "http://${ip}:$Port/$ApkName"
$qrPath = Join-Path $apkDir 'download-qr.png'

& python -c "import sys, qrcode; qrcode.make(sys.argv[1]).save(sys.argv[2])" $url $qrPath
if ($LASTEXITCODE -ne 0) { throw 'QR generation failed. Install with: python -m pip install --user qrcode[pil]' }

Write-Host "Download URL: $url"
Write-Host "QR code:      $qrPath"
Write-Host "Serving $apkDir on 0.0.0.0:$Port (Ctrl+C to stop)"
& python -m http.server $Port --bind 0.0.0.0 --directory $apkDir
