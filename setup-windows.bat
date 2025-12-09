@echo off
REM Windows Setup Script for gt33ttt3 FCCS MCP Server

echo ========================================
echo  gt33ttt3 FCCS MCP Server - Windows Setup
echo ========================================
echo.

REM Check if Node.js is installed
echo Checking Node.js installation...
node --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Node.js is not installed!
    echo Please download and install Node.js from: https://nodejs.org/
    echo After installation, restart this script.
    pause
    exit /b 1
)

echo [OK] Node.js found:
node --version
npm --version
echo.

REM Install dependencies
echo Installing dependencies...
call npm install
if errorlevel 1 (
    echo [ERROR] Failed to install dependencies
    pause
    exit /b 1
)
echo [OK] Dependencies installed
echo.

REM Build the project
echo Building TypeScript project...
call npm run build
if errorlevel 1 (
    echo [ERROR] Build failed
    pause
    exit /b 1
)
echo [OK] Build completed
echo.

REM Create .env file if it doesn't exist
if not exist .env (
    echo Creating .env file with mock mode...
    (
        echo FCCS_URL=https://epm-test.oraclecloud.com
        echo FCCS_USERNAME=user.name@example.com
        echo FCCS_PASSWORD=your_password_here
        echo FCCS_API_VERSION=v3
        echo FCCS_MOCK_MODE=false
    ) > .env
    echo [OK] .env file created
) else (
    echo [OK] .env file already exists
)
echo.

echo ========================================
echo  Setup Complete!
echo ========================================
echo.
echo Next steps:
echo   1. Edit .env file if you want to use real FCCS credentials
echo   2. Run in MCP mode:  npm start
echo   3. Run in Web mode:  npm run start:web
echo.
echo Documentation:
echo   - WINDOWS_SETUP.md (full guide)
echo   - DEPLOYMENT_SUCCESS.md (deployed service info)
echo.
pause
