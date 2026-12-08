@echo off
rem Double-click this file to start LodChong Studio. The first start installs what it needs.
if not exist "%~dp0..\tools\lc-internal.bat" goto :not_extracted

rem Once the hub is installed, launch completely hidden (no black console window) and replace any old instance.
rem Set LC_SHOW_CONSOLE=1 if you want to see the console window for debugging.
if not "%LC_SHOW_CONSOLE%"=="1" if not "%LC_NO_BROWSER%"=="1" if exist "%~dp0..\code\venvs\hub\Scripts\python.exe" if exist "%~dp0..\tools\launch-hidden.vbs" (
    wscript.exe //B //Nologo "%~dp0..\tools\launch-hidden.vbs"
    exit /b 0
)

rem First-time install (or debug/test mode): show progress in the console window.
"%~dp0..\tools\lc-internal.bat" --replace %*

:not_extracted
echo.
echo ERROR: LodChong Studio's "tools" folder is missing next to "run-browser".
echo LodChong Studio cannot run from inside the zip. Right-click the downloaded zip, choose
echo "Extract All...", then start run-browser\run-lodchong-studio.bat inside the extracted folder.
if not "%LC_NO_PAUSE%"=="1" pause
exit /b 1
