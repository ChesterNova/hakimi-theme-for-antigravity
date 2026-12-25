# 哈基米·星窗 | Hakimi Starry for Antigravity

[English](README.en.md) · [下载最新版](https://github.com/ChesterNova/hakimi-theme-for-antigravity/releases/latest) · [72 秒演示视频（下载）](https://github.com/ChesterNova/hakimi-theme-for-antigravity/releases/download/v1.2.0/Hakimi-Smooth.mp4) · [参与贡献](CONTRIBUTING.md) · [讨论区](https://github.com/ChesterNova/hakimi-theme-for-antigravity/discussions)

为 Antigravity Desktop 换上昼夜星窗。只想换配色和壁纸，可以安装原生主题插件。想让基米趴在输入框旁陪你写代码，或查看对话用量、切换字体，可以选择完整增强。

![昼窗首页与输入框旁的基米](docs/day.jpg)

**首次安装**　从 Releases 下载并解压完整包 `Hakimi-full-v1.2.0.zip`，根据需要运行编号 1 或 2 的脚本。精简包 `Hakimi-plugin-v1.2.0.zip` 仅供手动安装原生插件。

**兼容性**　已在 macOS 和 Windows 的 Antigravity 2.43.1 副本验证安装与卸载。Windows 界面验收到登录页。Linux 桌面客户端和其他版本尚未完整验证。

> **代码采用 [MIT](./LICENSE)**，允许使用自有或已获授权的素材开发其他主题。
> **角色素材不适用 MIT，须署名原作者，禁止商用。** 哈基米壁纸和基米桌宠基于 [@ZipZipPipe](https://space.bilibili.com/4168597) 在[Pixiv《AI娘化》](https://www.pixiv.net/artworks/148186519)中发布的「Gemini 娘」二次创作。请查看[素材使用声明](./LICENSE-ASSETS.md)与[第三方说明](./NOTICE.md)。非商业用途不自动获得转载或再分发许可。

---

## 实机画面与基米动作

| 夜幕模式与上下文用量 | 外观设置与字体 |
| :---: | :---: |
| ![对话用量](docs/context.jpg) | ![字体设置](docs/settings.jpg) |

| ☀️ 哈基米·昼窗 (4K 异色瞳星窗) | 🌙 哈基米·夜幕 (专属月夜星轨) |
| :---: | :---: |
| ![哈基米·昼窗首页](./docs/preview_home_day.webp) | ![哈基米·夜幕首页](./docs/preview_home_night.webp) |

| 💻 模型运行时：起立歪头想 3 秒 -> 趴窗台狂敲星芒小笔电 | 🐾 收纳书签态：输入框右上角双耳微动探头「唤回基米」 |
| :---: | :---: |
| ![基米趴姿敲星芒笔电](./docs/preview_jimi_coding.webp) | ![基米探头猫耳书签](./docs/preview_jimi_peek.webp) |

---

## 核心特性（双层解耦架构，丰俭由人）

### 轨道 A：零侵入 · 官方原生免覆盖主题插件（`plugins/hakimi-themes/`）
- **100% 纯官方插件机制**：不修改 `app.asar` 或任何客户端文件，通常不受客户端更新影响。
- **开箱内置 11 套高对比度主题**（5 组浅/深色自动配对 + 1 套深空极光，均含完整 18 项 Prism 语法高亮与 `Strong Contrast` 高对比 Token）：
  - **哈基米·流光星窗 (`Hakimi Live`)**：利用官方原生 Animated `.webp` 能力，**零补丁即可在新建对话首页播放昼/夜动态流光星窗**！
  - **哈基米·星窗 (`Hakimi Starry`)**：4K 静态昼/夜异色瞳星窗 + 柔雾对话图 + 防拉伸 `chatColumn` 星轨阅读栏遮罩（支持 `prefers-reduced-motion`）。
  - **精选护眼阅读色板**：`Rose Pine`、`暖光暖咖 (Warm Reading)`、`清风深林 (Forest Breeze)`、`深空极光 (Deep Space)`。

### 轨道 B：进阶全套 · 13 动作「基米」互动桌宠 + 7 字体 + 底部遥测胶囊
- **💻 两段式 AI 打工演出**：
  - 发消息后，基米先从输入框窗台跃起**歪头思考 3 秒**（`“✦ 让我看看…”`），随后趴回窗台打开**星芒迷你笔电沉浸敲代码**（`“✦ 交给基米，开敲！”`）；
  - **审批请示闭环**：遇到 `Allow / Approve / 批准 / 继续` 权限确认框时，立即停下键盘抬头弹问号响铃提醒（`“叮～等你点确认哦”`），点完确认后自动趴回电脑前继续敲！
  - **精准区分中断与完成**：手动点停止按钮会说 `“✦ 好嘞，先停手啦～”`，长任务跑完会说 `“✦ 呼～大工程搞定啦！”`。
- **🐾 细腻日常互动与零遮挡设计**：
  - 支持**拎起悬空晃腿自由拖拽**、输入框上沿磁吸、摸头杀 / 星芒魔法、静置 3 分钟困倦打瞌睡冒星光泡泡、以及收纳为**双猫耳独立微动的探头书签**；
  - **弹窗智能避让**：输入 `/` 斜杠命令、`@` 引用文件或展开遥测面板时，基米自动半透明虚化并让出鼠标点击穿透；内置 `/browser` 网页视口自动 `polygon(evenodd)` 挖空穿透。
  - **「仅基米·随原生」解耦模式**：可以把背景和配色 100% 交给任意官方 `/theme` 原生主题，只保留基米在输入框上陪你写代码！
- **📊 中英自适应遥测胶囊 (`_AgyHud`) & 7 字体工作台**：
  - 实时展示当前对话上下文水位线、缓存命中率、`tok/s` 生成速度与 API 等价成本估算（支持 Gemini 4 全系与 Claude 5.5，自动跟随客户端中文/English 界面切换语言）；
  - 一键秒切 `经典衬线 (Source Serif 4)`、`霞鹜文楷 (LXGW WenKai)`、`JetBrains Mono`、`现代圆体` 等 7 款跨平台字体与 `90%–115%` 界面缩放。
- **🔒 纯前端展示层注入**：绝不修改 `language_server` / `agy` 二进制文件，不篡改官方上下文上限或受限实验开关，自动备份 `app.asar.bak` 并支持从同版本备份还原。

---

## 快速安装指南

> **环境要求**：Python `3.8+`（仅使用 Python 标准库，**零第三方 `pip` 依赖**）。

### 方式一（推荐新手 / 零补丁免维护）：仅安装原生主题插件

- **Windows**：双击运行 [`1-仅安装原生主题插件_免补丁.bat`](./1-仅安装原生主题插件_免补丁.bat)
- **macOS**：双击运行 [`1-仅安装原生主题插件_免补丁.command`](./1-仅安装原生主题插件_免补丁.command)
- **命令行（Windows / macOS / Linux 通用）**：
  ```bash
  python3 restore_theme_i18n.py --plugin-only
  ```
  *(或直接手动将 `plugins/hakimi-themes` 文件夹复制到 `~/.gemini/config/plugins/hakimi-themes`)*
  打开 Antigravity **Settings > Appearance > Preset**（或 **Plugins > Themes**），选择 **「哈基米·流光星窗 (Hakimi Live)」** 或 **「哈基米·星窗 (Hakimi Starry)」** 即可实时生效，无需重启！

---

### 方式二（完整体验）：安装「基米」互动桌宠 + 4K 视频 + 7 字体 + 遥测胶囊

> **安装前请先完全退出 Antigravity 客户端**。完整增强会修改客户端资源目录的 `app.asar`，备份为 `app.asar.bak`，并生成 `web_bundle_theme_dir`。请保留同版本备份。安装器会将可识别的旧版目录移至日志中列出的 `.hakimi-previous-*` 备份。若目录来源不明或已被手动修改，安装会停止，请先将该目录移走并保留备份。

- **Windows**：双击运行 [`2-安装基米桌宠与全套增强.bat`](./2-安装基米桌宠与全套增强.bat)
- **macOS**：双击运行 [`2-安装基米桌宠与全套增强.command`](./2-安装基米桌宠与全套增强.command)
- **命令行（支持 `--res-dir` 指定自定义客户端路径）**：
  ```bash
  python3 restore_theme_i18n.py
  ```
  提示 `Done!` 后重新打开 Antigravity 即可看到趴在输入框窗台上的基米！

> **客户端更新后自动恢复**：Antigravity 大版本更新会覆盖 `app.asar`（原生主题插件不受影响）。更新后只需再双击一次安装脚本，或将 `python3 check_theme_i18n.py` 加入开机/登录自检即可秒恢复桌宠。

### 卸载与恢复

请先退出客户端。卸载器只清理带有本工具安装标记且内容未变的目录。手动安装的插件、修改过的目录和旧版备份会保留，请按日志核对。

- **Windows**：双击 [`3-卸载增强补丁恢复原版.bat`](./3-卸载增强补丁恢复原版.bat)
- **macOS**：双击 [`3-卸载增强补丁恢复原版.command`](./3-卸载增强补丁恢复原版.command)
- **命令行**：
  ```bash
  # 卸载增强补丁恢复原版 app.asar（保留免补丁原生主题插件）
  python3 restore_theme_i18n.py --uninstall

  # 同时移除 hakimi-themes 插件（不移除其他主题插件）
  python3 restore_theme_i18n.py --uninstall --remove-plugin
  ```

---

## 常用交互与快捷键

| 操作 / 快捷键 (Win / Linux) | macOS | 功能说明 |
| :--- | :--- | :--- |
| **左键点基米头顶 / 猫耳** | 同左 | 随机触发温柔摸头杀（`“♥ 咪～基米最喜欢摸摸头啦！”`）或星芒施法 |
| **左键点基米身体 / 按住拖拽** | 同左 | 点身体欢跳；按住拎起悬空晃腿，拖回输入框上沿自动磁吸落位 |
| **右键点击基米（或探头书签）** | 同左 | 打开基米菜单（**一键预览敲星芒笔电**、切昼夜、仅留基米随原生、开关音效、调尺寸、收纳书签） |
| **悬停 / 点击底部遥测胶囊** | 同左 | 查看当前上下文水位与速度，秒切 5 档外观模式、7 款字体与界面缩放 |
| `Alt + N` | `Option + N` | 在 `☀️ 基米·昼窗` 与 `🌙 基米·夜幕` 间零延迟秒切 |
| `Alt + S` | `Option + S` | 一键开启 / 关闭全套皮肤与基米桌宠 |

---

## 常见问题 (FAQ)

1. **macOS 提示权限不足或签名校验问题怎么办？**
   - 如果你的 macOS 开启了严格的 App Bundle 签名保护、不希望改动 `/Applications/Antigravity.app`，请直接使用 **方式一（`--plugin-only` 原生主题插件）**，同样能享受昼夜 4K 星窗与动态流光首页，仅需对用户插件目录有写入权限。
   - 如客户端目录不可写，建议改用方式一，避免以管理员身份运行整个安装脚本。
2. **Linux 或自定义盘符安装的 Antigravity 如何指定目录？**
   - 脚本已自动探测 `/opt/Antigravity/resources`、`/usr/share/antigravity/resources`、`%LOCALAPPDATA%` 与 `%PROGRAMFILES%`；如安装在其他位置，传入 `--res-dir "/你的路径/resources"`（或设置环境变量 `AGY_RESOURCES_DIR`）即可。
3. **只想用官方自带的 `Tokyo Night` / `Rose Pine` 配色，但又想养这只敲代码的基米桌宠可以吗？**
   - 可以！安装方式二后，右键点击基米选择 **「🎨 仅留基米 (随原生主题)」**（或在底部胶囊切到 **「🐾 仅基米·随原生」**），所有背景和配色就会完全交给官方 `/theme`，只留基米趴在输入框上陪你写代码。

---

## 目录结构

```text
hakimi-theme-for-antigravity/
├── plugins/hakimi-themes/          # 轨道 A：官方原生免覆盖主题插件（11 套主题 + 原生动态 WebP + 星轨 SVG）
├── skins/xingxi/                   # 轨道 B：4K 多场景舞台与 13 动作 VP9 Alpha 透明通道基米桌宠引擎
├── ui/
│   ├── runtime_controls.js         # 轻量 7 字体 / 皮肤模式 / 缩放运行态控制器（零全页 DOM 文本遍历）
│   └── telemetry_hud.js            # 中英双语自适应底部遥测胶囊与快捷外观控制台
├── i18n/                           # 可选旧版 DOM 汉化回退模块（v2.43+ 官方内置中文后默认关闭，需 --with-legacy-i18n）
├── restore_theme_i18n.py           # 跨平台安装 / 仅同步原生插件 (--plugin-only) / 卸载 (--uninstall) 脚本
├── check_theme_i18n.py             # 客户端更新后自动检测与静默恢复辅助脚本
├── 1-仅安装原生主题插件_免补丁.*     # Windows / macOS 一键零补丁安装原生主题插件
├── 2-安装基米桌宠与全套增强.*        # Windows / macOS 一键安装基米桌宠与 UI 增强套件
├── 3-卸载增强补丁恢复原版.*          # Windows / macOS 从同版本备份还原原版客户端
├── LICENSE                         # 代码许可 (MIT)
├── LICENSE-ASSETS.md               # 角色与媒体素材使用声明
└── NOTICE.md                       # 许可范围与第三方署名
```

---

## 致谢与免责声明

- **角色设定致谢**：感谢哔哩哔哩 UP主 **@ZipZipPipe** 创作了如此可爱的「Gemini娘（哈基米）」角色形象。
- **非官方声明**：本项目为社区爱好者自制的本地界面美化开源工具，与 **Google LLC**（Antigravity / Gemini）无任何官方隶属、合作或背书关系。本仓库**不包含、亦不分发任何官方客户端受版权保护的源码或二进制文件**。
