@echo off
setlocal

REM Python 3.8 is the last Python line suitable for Windows 7.
py -3.8 -m pip install --upgrade "pip<25" "pyinstaller==5.13.2"
if errorlevel 1 exit /b %errorlevel%
py -3.8 -m PyInstaller --clean --noconfirm --onefile --noconsole --name PhoneBridge phonebridge.py
if errorlevel 1 exit /b %errorlevel%
echo.
echo Build complete: dist\PhoneBridge.exe
