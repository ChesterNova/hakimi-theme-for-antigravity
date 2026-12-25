@echo off
chcp 65001 >nul
echo ================================================================
echo   正在卸载基米桌宠与 UI 增强补丁并恢复原版 Antigravity 界面...
echo ================================================================
where py >nul 2>nul
if %errorlevel%==0 (
    py -3 "%~dp0restore_theme_i18n.py" --uninstall
) else (
    python "%~dp0restore_theme_i18n.py" --uninstall
)
if errorlevel 1 (
    echo 操作失败，请检查上方错误信息。
    pause
    exit /b 1
)
echo.
echo 若上方提示 Uninstall complete!，请重启 Antigravity 恢复原版界面。
pause
