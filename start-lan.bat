@echo off
chcp 65001 >nul
title Last Christmas · 局域网圣诞树预览服务
echo ====================================================
echo   Last Christmas · Three.js 动态圣诞树专辑封面
echo ====================================================
echo.
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /i "IPv4"') do (
  echo   局域网访问地址: http://%%a:8765
)
echo   本机访问地址:   http://localhost:8765
echo.
echo   按 Ctrl+C 可停止服务
echo ====================================================
echo.
python -m http.server 8765 --bind 0.0.0.0 --directory "%~dp0"
pause
