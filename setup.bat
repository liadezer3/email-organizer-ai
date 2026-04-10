@echo off
echo ========================================
echo  Email Organizer AI - Setup Script
echo ========================================
echo.

echo [1/4] Installing backend dependencies...
cd backend
call npm install
cd ..

echo.
echo [2/4] Installing frontend dependencies...
cd frontend
call npm install
cd ..

echo.
echo [3/4] Creating .env file from template...
if not exist backend\.env (
    copy backend\.env.example backend\.env
    echo  Created backend\.env - PLEASE FILL IN YOUR API KEYS!
) else (
    echo  backend\.env already exists, skipping.
)

echo.
echo [4/4] Setup complete!
echo.
echo ========================================
echo  NEXT STEPS:
echo ========================================
echo.
echo 1. Edit backend\.env and fill in:
echo    - GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET
echo      (from https://console.cloud.google.com)
echo    - ANTHROPIC_API_KEY
echo      (from https://console.anthropic.com)
echo    - TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN
echo      (from https://twilio.com - for WhatsApp)
echo    - WHATSAPP_RECIPIENT (your WhatsApp number)
echo.
echo 2. Start the backend:
echo    cd backend ^&^& npm run dev
echo.
echo 3. Start the frontend (new terminal):
echo    cd frontend ^&^& npm start
echo.
echo 4. Open http://localhost:3000
echo    Click "Connect Google Account"
echo.
echo ========================================
pause
