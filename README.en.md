# Hakimi Starry for Antigravity

[简体中文](README.md) · [Downloads](https://github.com/ChesterNova/hakimi-theme-for-antigravity/releases/latest) · [Contributing](CONTRIBUTING.md)

![Day theme with Jimi on the composer](docs/day.jpg)

An unofficial theme pack for Antigravity Desktop. Choose the native plugin for 11 light and dark presets, 4K backgrounds and animated WebP. The optional full install adds Jimi, an interactive desktop pet, seven font options and an in-chat usage panel. Costs are estimates, not billing data.

## Install

Download and extract the **full** ZIP from Releases. Run one command from the extracted folder with Python 3.8+ (on Windows use `py -3` instead of `python3`).

- **Native plugin** — Run `python3 restore_theme_i18n.py --plugin-only` or copy `plugins/hakimi-themes` into `~/.gemini/config/plugins/`. Choose Hakimi Live or Hakimi Starry in Settings → Appearance. The small plugin-only ZIP is for manual installation.
- **Full UI** — Quit Antigravity first. Run `python3 restore_theme_i18n.py` and restart. This changes the local client archive, which may affect signature checks and updates. Keep the matching `app.asar.bak`. Use the native plugin if you prefer to leave the application files untouched.
- **Restore** — Quit the app and run `python3 restore_theme_i18n.py --uninstall`. Append `--remove-plugin` to remove an unmodified installer-managed plugin too. Manually installed or modified directories are preserved. Move conflicting directories aside after backing them up.

Right-click Jimi for actions and sound settings. Use Alt/Option + N to switch day and night or Alt/Option + S to toggle the skin. Click the usage pill in a conversation to see context and generation speed.

![Dark theme and context usage](docs/context.jpg)

Installer tested with Antigravity 2.43.1 on macOS and Windows. Windows UI testing stopped at sign-in. Linux desktop behavior remains unverified. This project is independent of Google.

## Licensing

[MIT](LICENSE) covers project code. Character artwork, animations, sound and screenshots are excluded. The Gemini character design is by [ZipZipPipe](https://www.pixiv.net/artworks/148186519). Credit the artist and do not use character assets commercially. No additional redistribution rights are granted here. See [media terms](LICENSE-ASSETS.md) and [third-party notices](NOTICE.md).
