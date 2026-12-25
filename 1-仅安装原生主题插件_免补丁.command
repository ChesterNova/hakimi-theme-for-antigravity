#!/bin/bash
cd "$(dirname "$0")" || exit 1
echo "================================================================"
echo "  [零补丁免覆盖] 正在安装「哈基米·星窗与精选配色」原生主题插件 (macOS)..."
echo "================================================================"
python3 "restore_theme_i18n.py" --plugin-only
if [ "$?" -ne 0 ]; then
  echo "操作失败，请检查上方错误信息。"
  read -n 1 -s -r -p "按任意键关闭本窗口..."
  exit 1
fi
echo ""
echo "安装完成！无需重启客户端，直接打开 Settings > Appearance > Preset 选择「哈基米·流光星窗」或「哈基米·星窗」即可应用。"
read -n 1 -s -r -p "按任意键关闭本窗口..."
echo ""
