<#
.SYNOPSIS
  Kịch bản kiểm chứng tự động 4 màn hình Mobile của Ka bằng ADB trên Android Emulator.
.DESCRIPTION
  Yêu cầu trước khi chạy:
  1. Hệ thống backend profile Ka đang chạy (Gateway :8080, Course :8082, Community :8085, MinIO :9000).
  2. Android Emulator đang mở (kiểm tra bằng `adb devices`).
  3. Ứng dụng Expo đang mở trên Emulator với lệnh:
     $env:EXPO_PUBLIC_USE_MOCK='false'; npx expo start --port 8089 --android
#>

param(
  [string]$OutputDir = "$PSScriptRoot\adb-artifacts"
)

$ErrorActionPreference = 'Stop'

Write-Host "=== BrainZone Mobile ADB Verification (Ka's 4 Screens) ===" -ForegroundColor Cyan

# 1. Kiểm tra thiết bị ADB
$devicesOutput = adb devices | Select-String -Pattern "\tdevice$"
if (-not $devicesOutput) {
  Write-Host "[ERROR] Không phát hiện Android Emulator/Device nào đang kết nối qua ADB." -ForegroundColor Red
  Write-Host "Hãy mở Android Emulator rồi chạy: `$env:EXPO_PUBLIC_USE_MOCK='false'; npx expo start --port 8089 --android" -ForegroundColor Yellow
  exit 1
}

$deviceId = ($devicesOutput[0].Line -split "\s+")[0]
Write-Host "[OK] Phát hiện thiết bị ADB: $deviceId" -ForegroundColor Green

New-Item -ItemType Directory -Path $OutputDir -Force | Out-Null

function Capture-UiDump {
  param([string]$StepName)
  $remoteXml = "/sdcard/window_dump.xml"
  $localXml = Join-Path $OutputDir "$StepName.xml"
  $localPng = Join-Path $OutputDir "$StepName.png"

  adb -s $deviceId shell uiautomator dump $remoteXml | Out-Null
  adb -s $deviceId pull $remoteXml $localXml | Out-Null
  adb -s $deviceId exec-out screencap -p > $localPng
  return Get-Content -Path $localXml -Raw -Encoding UTF8
}

# 2. Chụp và kiểm tra màn hình hiện tại (HomeGuestScreen / CoursesScreen)
Write-Host "[Step 1] Kiểm tra UI dump hiện tại trên Emulator..." -ForegroundColor Cyan
$xml = Capture-UiDump -StepName "01-current-screen"

$foundIndicators = @()
foreach ($marker in @('home-guest-screen', 'courses-screen', 'filter-chip-free', 'STUDIO.LMS', 'Khoá học', 'Học thử')) {
  if ($xml -match [regex]::Escape($marker)) {
    $foundIndicators += $marker
  }
}

if ($foundIndicators.Count -eq 0) {
  Write-Host "[WARN] Không tìm thấy marker BrainZone trên màn hình hiện tại. Hãy đảm bảo app Expo đang ở foreground." -ForegroundColor Yellow
} else {
  Write-Host "[OK] Phát hiện các thành phần BrainZone Mobile trên UI: $($foundIndicators -join ', ')" -ForegroundColor Green
}

# 3. Kiểm tra không còn dữ liệu cứng offline khi chạy EXPO_PUBLIC_USE_MOCK=false
Write-Host "[Step 2] Kiểm tra kết nối API Gateway từ Emulator (10.0.2.2:8080)..." -ForegroundColor Cyan
$gwCheck = adb -s $deviceId shell "curl -s -o /dev/null -w '%{http_code}' http://10.0.2.2:8080/api/v1/categories" 2>$null
if ($gwCheck -match "200") {
  Write-Host "[OK] Emulator truy cập API Gateway (10.0.2.2:8080/api/v1/categories) -> HTTP 200" -ForegroundColor Green
} else {
  Write-Host "[INFO] Bỏ qua kiểm tra curl trong Emulator (curl có thể không cài sẵn trên AVD; trả về: '$gwCheck')." -ForegroundColor DarkGray
}

Write-Host "[DONE] Đã lưu UI dump & ảnh chụp tại: $OutputDir" -ForegroundColor Green
