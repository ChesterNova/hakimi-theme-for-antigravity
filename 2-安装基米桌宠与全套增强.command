#!/bin/bash
cd "$(dirname "$0")" || exit 1
echo "================================================================"
echo "  正在安装「哈基米·星窗 4K 皮肤 + 基米互动桌宠 + 7 字体 + 遥测胶囊」(macOS)..."
echo "================================================================"
python3 "restore_theme_i18n.py"
if [ "$?" -ne 0 ]; then
  echo "操作失败，请检查上方错误信息。"
  read -n 1 -s -r -p "按任意键关闭本窗口..."
  exit 1
fi
echo ""
echo "若上方提示 Done!，请完全退出 (Cmd+Q) 并重新打开 Antigravity 即可生效！"
read -n 1 -s -r -p "按任意键关闭本窗口..."
echo ""
