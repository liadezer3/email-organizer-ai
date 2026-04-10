@echo off
echo Starting Email Organizer AI...
echo.
echo Starting backend on port 3001...
start "Email Organizer - Backend" cmd /k "cd /d %~dp0backend && npm run dev"

timeout /t 3 /nobreak >nul

echo Starting frontend on port 3000...
start "Email Organizer - Frontend" cmd /k "cd /d %~dp0frontend && npm start"

echo.
echo ✅ Both servers starting...
echo    Backend:  http://localhost:3001
echo    Frontend: http://localhost:3000
echo.
echo Open http://localhost:3000 in your browser
pause
