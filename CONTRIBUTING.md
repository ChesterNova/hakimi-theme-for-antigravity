# 参与贡献 / Contributing

欢迎提交主题、翻译、无障碍改进和客户端兼容性修复。问题请用 Issues，主题展示和使用咨询请用 Discussions。

1. Fork 仓库，从 `main` 创建分支。每个 PR 聚焦一项改动，说明解决的问题和复现方式。
2. 使用 Python 3.12 和 Node.js 22 运行下面的检查。安装器改动请用客户端副本和隔离用户目录测试安装、升级和卸载。
3. 向 `main` 提交 PR。界面改动请附已脱敏的截图，注明平台、缩放和客户端版本。维护者审核后合并。

```sh
python -m unittest discover -s tests -v
node --check ui/runtime_controls.js
node --check ui/telemetry_hud.js
node --check skins/xingxi/xingxi_skin.js
node --check i18n/i18n_observer.js
```

本项目只改进界面。请勿提交官方客户端、生成的前端包、个人数据、二进制补丁或模型限制变更。代码贡献按 [MIT](LICENSE) 提交。新增素材需声明来源、作者、允许改编和分发的依据，参见[素材声明](LICENSE-ASSETS.md)。

## English

Fork the repository, branch from `main`, and open a focused PR against `main`. Describe the use case, test results, OS and client version. Run the checks above. Use an isolated client copy for installer changes. Redact private data from screenshots and logs.

Keep changes UI-only. Do not submit client binaries, extracted bundles, credentials or changes to model limits. Code contributions use MIT. Include provenance and redistribution rights for media. See the [conduct guidelines](CODE_OF_CONDUCT.md).
