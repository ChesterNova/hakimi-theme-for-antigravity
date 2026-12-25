@echo off
chcp 65001 >nul
echo ================================================================
echo   [零补丁免覆盖] 正在安装「哈基米·星窗与精选配色」原生主题插件...
echo ================================================================
where py >nul 2>nul
if %errorlevel%==0 (
    py -3 "%~dp0restore_theme_i18n.py" --plugin-only
) else (
    python "%~dp0restore_theme_i18n.py" --plugin-only
)
if errorlevel 1 (
    echo 操作失败，请检查上方错误信息。
    pause
    exit /b 1
)
echo.
echo 安装完成！无需重启客户端，直接打开 Settings ^> Appearance ^> Preset 选择「哈基米·流光星窗」或「哈基米·星窗」即可应用。
pause
