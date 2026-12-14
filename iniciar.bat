@echo off
cd /d "%~dp0"
where python >nul 2>nul && (python tools\serve.py) || (py tools\serve.py)
pause
