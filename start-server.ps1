Set-Location "D:\Workspace\Github-Projects\test\claudenew"
Write-Host "Starting Live2D Avatar server on http://localhost:8000" -ForegroundColor Green
Write-Host "Press Ctrl+C to stop the server" -ForegroundColor Yellow
python -m http.server 8000
