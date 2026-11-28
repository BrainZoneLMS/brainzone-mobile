@echo off
title BrainZone LMS - Android Emulator
set "ANDROID_HOME=%LOCALAPPDATA%\Android\Sdk"
set "PATH=%ANDROID_HOME%\platform-tools;%ANDROID_HOME%\emulator;%PATH%"

echo [1/4] Dang khoi dong may ao Android (medium_phone)...
start "" "%ANDROID_HOME%\emulator\emulator.exe" -avd medium_phone

echo [2/4] Dang cho may ao khoi dong xong...
adb wait-for-device
:waitboot
set "BOOT="
for /f "usebackq delims=" %%i in (`adb shell getprop sys.boot_completed 2^>nul`) do set "BOOT=%%i"
if not "%BOOT%"=="1" (
    timeout /t 2 /nobreak >nul
    goto waitboot
)
timeout /t 2 /nobreak >nul

echo [3/4] Thiet lap ket noi ADB va tu dong mo app sau 5 giay...
adb reverse tcp:8088 tcp:8088
start "" /b cmd /c "timeout /t 5 /nobreak >nul && adb shell am start -a android.intent.action.VIEW -d exp://127.0.0.1:8088 >nul 2>&1"

echo [4/4] Dang chay Metro Bundler (port 8088)...
cd /d "%~dp0"
call npx expo start --localhost --port 8088
pause
