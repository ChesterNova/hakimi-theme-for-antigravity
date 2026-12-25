@echo off
chcp 65001 >nul
echo ================================================================
echo   正在安装「哈基米·星窗 4K 皮肤 + 基米互动桌宠 + 7 字体 + 遥测胶囊」...
echo ================================================================
where py >nul 2>nul
if %errorlevel%==0 (
    py -3 "%~dp0restore_theme_i18n.py"
) else (
    python "%~dp0restore_theme_i18n.py"
)
if errorlevel 1 (
    echo 操作失败，请检查上方错误信息。
    pause
    exit /b 1
)
echo.
echo 若上方提示 Done!，请完全退出并重新打开 Antigravity 即可生效！
pause
