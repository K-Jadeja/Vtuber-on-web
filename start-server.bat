@echo off
cd /d "D:\Workspace\Github-Projects\test\claudenew"
echo Starting Live2D Avatar server on http://localhost:8000
echo Press Ctrl+C to stop the server
python -m http.server 8000
pause
