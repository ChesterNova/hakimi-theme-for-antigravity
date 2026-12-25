#!/bin/bash
cd "$(dirname "$0")" || exit 1
echo "================================================================"
echo "  正在卸载基米桌宠与 UI 增强补丁并恢复原版 Antigravity 界面 (macOS)..."
echo "================================================================"
python3 "restore_theme_i18n.py" --uninstall
if [ "$?" -ne 0 ]; then
  echo "操作失败，请检查上方错误信息。"
  read -n 1 -s -r -p "按任意键关闭本窗口..."
  exit 1
fi
echo ""
echo "若上方提示 Uninstall complete!，请重启 Antigravity 恢复原版界面。"
read -n 1 -s -r -p "按任意键关闭本窗口..."
echo ""
