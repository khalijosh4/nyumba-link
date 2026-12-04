# Building and sharing the NyumbaLink Android APK

This is a **local, self-contained release APK**. It does not need Metro or Expo Go on the phone, but it does need the backend running and reachable from the phone over the same Wi-Fi/LAN.

The build script currently produces an **arm64-v8a** APK. That covers modern Android phones and tablets and avoids a Windows 260-character path bug in React Native's 32-bit CMake/Ninja build when the project lives in this long folder path.

A small config plugin (`plugins/withCleartextTraffic.js`) keeps `android:usesCleartextTraffic="true"` in release builds so the APK can reach the local HTTP API.

## One-time setup already completed on this machine

- JDK 17: `C:\Users\jgithinji\AppData\Local\Temp\opencode\android-tools\jdk17\jdk-17.0.21.1+2`
- Android SDK: `C:\Users\jgithinji\AppData\Local\Temp\opencode\android-sdk`
- SDK packages: `platform-tools`, `platforms;android-36`, `build-tools;36.0.0`
- Python packages: `qrcode`, `pillow`

If the temp folders are ever cleaned, re-run the setup commands from the final chat instructions or install Android Studio + JDK 17 and update the two paths in `scripts/build-apk.ps1`.

## Every time you change code

Open PowerShell in the repo root:

```powershell
cd C:\Users\jgithinji\Desktop\PROJECTS\nyumba-link
```

### 0. Optional but recommended: verify the mobile code

From the repo root:

```powershell
cd mobile
npm test
cd ..
```

The last verified run was 37/37 tests passing.

### 1. Start the backend

In one terminal:

```powershell
cd backend
node src/index.js
```

Leave it running. Confirm from the same PC:

```powershell
Invoke-WebRequest http://127.0.0.1:5001/health
```

### 2. Point the APK at the address the phone can actually reach

The phone must be able to route to the PC. There are two common setups:

- **Phone on the same Wi-Fi/router as the PC** → use the PC's LAN IP (for example `10.10.102.110`).
- **Phone on the PC's Windows Mobile Hotspot** → use the hotspot gateway, which is always `192.168.137.1`. The PC's Ethernet/LAN IP will **not** work from the phone in this setup.

Check the addresses on the PC and the phone:

```powershell
# PC addresses
Get-NetIPAddress -AddressFamily IPv4 |
  Where-Object { $_.IPAddress -notlike '127.*' -and $_.IPAddress -notlike '169.254.*' } |
  Select-Object InterfaceAlias,IPAddress

# Phone address (with USB debugging connected)
C:\Users\jgithinji\AppData\Local\Temp\opencode\android-sdk\platform-tools\adb.exe shell "ip -4 addr show wlan0"
```

If the phone shows `192.168.137.x`, it is on the PC hotspot and the API URL must be `http://192.168.137.1:5001/api`.

Edit `mobile\.env.local`:

```dotenv
EXPO_PUBLIC_API_URL=http://<ADDRESS-THE-PHONE-CAN-REACH>:5001/api
EXPO_PUBLIC_API_TIMEOUT=20000
```

Example when the phone is on the PC's Mobile Hotspot:

```dotenv
EXPO_PUBLIC_API_URL=http://192.168.137.1:5001/api
EXPO_PUBLIC_API_TIMEOUT=20000
```

Do **not** use `http://10.0.2.2:5001/api` in a phone APK; that address only works inside the Android emulator.

Verify the phone can reach the API before rebuilding:

```powershell
C:\Users\jgithinji\AppData\Local\Temp\opencode\android-sdk\platform-tools\adb.exe shell "echo -e 'GET /health HTTP/1.0\r\n\r\n' | toybox nc -w 5 192.168.137.1 5001"
```

You should get `HTTP/1.1 200 OK`.

### 3. Build the APK

From the repo root:

```powershell
powershell -ExecutionPolicy Bypass -File mobile\scripts\build-apk.ps1
```

This regenerates the Android project, builds a signed release APK, and copies it to:

```text
mobile\apk\nyumbalink.apk
```

### 4. Serve the APK and generate the QR code

In a separate terminal, from the repo root:

```powershell
powershell -ExecutionPolicy Bypass -File mobile\scripts\serve-apk.ps1
```

Pass the address the phone can reach explicitly. If the phone is on the PC's Mobile Hotspot, use the hotspot gateway:

```powershell
powershell -ExecutionPolicy Bypass -File mobile\scripts\serve-apk.ps1 -IP 192.168.137.1
```

If the phone is on the same Wi-Fi/router as the PC, use the PC's LAN IP instead.

It prints the download URL and writes:

```text
mobile\apk\download-qr.png
```

Keep this terminal open while someone is downloading.

### 5. Install on the phone

1. Connect the phone to the same Wi-Fi/LAN as this computer.
2. Scan `mobile\apk\download-qr.png` with the phone camera or a QR scanner.
3. Open the download and allow “Install unknown apps” for the browser/file manager.
4. Install and open NyumbaLink.
5. Log in with a seeded demo account:
   - Tenant: `jane.kamau@demo.com` / `Password123!`
   - Landlord: `james.mwangi@demo.com` / `Password123!`
   - Admin: `admin@nyumbalink.co.ke` / `Password123!`

## Quick manual commands (without the scripts)

From `mobile`:

```powershell
$env:JAVA_HOME = 'C:\Users\jgithinji\AppData\Local\Temp\opencode\android-tools\jdk17\jdk-17.0.21.1+2'
$env:ANDROID_HOME = 'C:\Users\jgithinji\AppData\Local\Temp\opencode\android-sdk'
$env:ANDROID_SDK_ROOT = $env:ANDROID_HOME
$env:PATH = "$env:JAVA_HOME\bin;$env:ANDROID_HOME\platform-tools;$env:PATH"

npx expo prebuild --platform android --clean
cd android
.\gradlew.bat assembleRelease --no-daemon -PreactNativeArchitectures=arm64-v8a
cd ..
New-Item -ItemType Directory -Force -Path apk | Out-Null
Copy-Item android\app\build\outputs\apk\release\app-release.apk apk\nyumbalink.apk -Force
```

Serve + QR:

```powershell
$ip = (Get-NetIPAddress -AddressFamily IPv4 |
  Where-Object { $_.IPAddress -notlike '127.*' -and $_.IPAddress -notlike '169.254.*' } |
  Select-Object -First 1).IPAddress
$url = "http://${ip}:8088/nyumbalink.apk"

python -c "import sys, qrcode; qrcode.make(sys.argv[1]).save(sys.argv[2])" $url apk\download-qr.png
Write-Host $url
python -m http.server 8088 --bind 0.0.0.0 --directory apk
```

## Troubleshooting

- **Phone cannot open the QR link:** both devices must be on the same LAN; allow inbound TCP 8088 in Windows Firewall. If you are admin, run once:
  ```powershell
  New-NetFirewallRule -DisplayName "NyumbaLink APK download" -Direction Inbound -Action Allow -Protocol TCP -LocalPort 8088
  ```
- **App says “Unable to reach the server”:** the backend must be running, and `.env.local` must contain the address the phone can actually reach, not `localhost` or `10.0.2.2`. Check the phone's IP first: `192.168.137.x` means PC hotspot (`192.168.137.1`); anything else means the PC's LAN IP. After editing `.env.local`, rebuild the APK — the URL is baked into the JS bundle.
- **After code changes the phone still shows old UI:** rebuild with `scripts\build-apk.ps1` and reinstall the APK; release builds embed the JS bundle.
- **Install blocked:** enable “Install unknown apps” for the browser/file manager used to open the APK.
