param(
  [string]$JavaHome = 'C:\Users\jgithinji\AppData\Local\Temp\opencode\android-tools\jdk17\jdk-17.0.21.1+2',
  [string]$AndroidHome = 'C:\Users\jgithinji\AppData\Local\Temp\opencode\android-sdk',
  [switch]$SkipPrebuild
)

$ErrorActionPreference = 'Stop'
$mobileDir = Split-Path -Parent $PSScriptRoot

if (-not (Test-Path (Join-Path $JavaHome 'bin\java.exe'))) {
  throw "JDK 17 not found at: $JavaHome"
}
if (-not (Test-Path (Join-Path $AndroidHome 'platform-tools\adb.exe'))) {
  throw "Android SDK not found at: $AndroidHome"
}

$envFile = Join-Path $mobileDir '.env.local'
if (-not (Test-Path $envFile)) {
  throw "Missing $envFile. Create it with EXPO_PUBLIC_API_URL=http://<this-pc-LAN-IP>:5001/api"
}
$apiLine = Get-Content $envFile | Where-Object { $_ -match '^EXPO_PUBLIC_API_URL=' } | Select-Object -First 1
if (-not $apiLine) {
  throw "EXPO_PUBLIC_API_URL is missing from $envFile"
}
Write-Host "Building with $apiLine"

$env:JAVA_HOME = $JavaHome
$env:ANDROID_HOME = $AndroidHome
$env:ANDROID_SDK_ROOT = $AndroidHome
$env:PATH = "$JavaHome\bin;$AndroidHome\platform-tools;$AndroidHome\cmdline-tools\latest\bin;$env:PATH"

Set-Location $mobileDir

if (-not $SkipPrebuild) {
  Write-Host "`n[1/2] Generating Android project..."
  & npx expo prebuild --platform android --clean
  if ($LASTEXITCODE -ne 0) { throw "expo prebuild failed" }
}

Write-Host "`n[2/2] Building signed release APK..."

# Gradle does not treat mobile/.env.local as an input to the JS bundle task, so
# changing the API URL can leave a stale bundle in an "UP-TO-DATE" build.
# Remove the generated bundle to guarantee the current env is embedded.
$staleBundle = Join-Path $mobileDir 'android\app\build\generated\assets\react\release'
if (Test-Path $staleBundle) {
  Write-Host "Clearing stale JS bundle: $staleBundle"
  Remove-Item -Recurse -Force $staleBundle
}
$staleSourcemap = Join-Path $mobileDir 'android\app\build\intermediates\sourcemaps\react\release'
if (Test-Path $staleSourcemap) {
  Remove-Item -Recurse -Force $staleSourcemap
}

Push-Location (Join-Path $mobileDir 'android')
try {
  # Building only arm64-v8a avoids a Windows MAX_PATH bug in CMake/Ninja that
  # appears when React Native builds the 32-bit ABIs from this long folder path.
  & .\gradlew.bat assembleRelease --no-daemon -PreactNativeArchitectures=arm64-v8a
  if ($LASTEXITCODE -ne 0) { throw "gradlew assembleRelease failed" }
}
finally {
  Pop-Location
}

$source = Join-Path $mobileDir 'android\app\build\outputs\apk\release\app-release.apk'
if (-not (Test-Path $source)) {
  throw "Expected APK was not produced: $source"
}

$apkDir = Join-Path $mobileDir 'apk'
New-Item -ItemType Directory -Force -Path $apkDir | Out-Null
$destination = Join-Path $apkDir 'nyumbalink.apk'
Copy-Item -Path $source -Destination $destination -Force

Write-Host "`nAPK ready:"
Get-Item $destination | Select-Object FullName, Length, LastWriteTime
