@echo off
rem Double-click this file to start LodChong Studio. The first start installs what it needs.
if not exist "%~dp0..\tools\lc-internal.bat" goto :not_extracted
rem No CALL on purpose: CALL expands %% and ^^ in the folder name a second time. A batch file
rem started without CALL never comes back here.
"%~dp0..\tools\lc-internal.bat" %*

:not_extracted
echo.
echo ERROR: LodChong Studio's "tools" folder is missing next to "run-browser".
echo LodChong Studio cannot run from inside the zip. Right-click the downloaded zip, choose
echo "Extract All...", then start run-browser\run-lodchong-studio.bat inside the extracted folder.
if not "%LC_NO_PAUSE%"=="1" pause
exit /b 1
