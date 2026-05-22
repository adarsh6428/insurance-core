@echo off
REM Deploy Script for Insurance Apps - Windows Wrapper
REM Runs deploy.sh via Git Bash

setlocal enabledelayedexpansion

REM Show help if no args
if "%~1"=="" goto :usage
if "%~1"=="--help" goto :usage
if "%~1"=="-h" goto :usage

REM Run the bash script via Git Bash
"%ProgramFiles%\Git\bin\bash.exe" "%~dp0deploy.sh" %*
exit /b %errorlevel%

:usage
echo.
echo   Insurance Deploy Script v3.0
echo.
echo   COMMANDS:
echo     deploy core [--bump^|--no-bump]
echo       Build + upload core (optional: version bump + npm publish)
echo.
echo     deploy client [--check^|--no-check]
echo       Build + upload client (optional: core version check)
echo.
echo     deploy all [--bump^|--no-bump]
echo       Full deploy: build + upload core + client
echo.
echo     deploy publish [--with-client]
echo       Force bump + publish to npm + deploy core
echo       --with-client also updates + deploys client
echo.
echo     deploy quick
echo       Build + upload both apps (no version bump)
echo.
echo     deploy version
echo       Show current core version
echo.
echo     deploy setup-token
echo       Configure GitHub deploy token (one-time setup)
echo.
exit /b 1
