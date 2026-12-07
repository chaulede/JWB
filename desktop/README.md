# JWB 桌面版发行

在 GitHub Actions 中手动运行 **JWB Desktop Release** 可以构建测试包。在构建完成的页面下载对应的 Artifact，解压后取得 DMG。

正式发布时，在默认分支选择 **Run workflow**，填入版本号，例如 `1.0.0`。也可以推送指向含有本工作流的提交的版本标签，例如 `v1.0.0`。Windows 和 macOS 的安装包都通过构建和检查后，会自动出现在 [GitHub Releases](https://github.com/chaulede/JWB/releases)。

- Apple 芯片（M 系列）下载 `JWB-macOS-arm64.dmg`。
- Intel 芯片下载 `JWB-macOS-x64.dmg`。
- 安装或更新时先退出 JWB，再打开 DMG，把 JWB 拖进「应用程序」。已有旧版时选择「替换」。

DMG 内的应用采用临时签名，未经 Apple 公证。首次打开可能需要在 macOS 的「隐私与安全性」中手动确认。由单位管理的 Mac 可能限制此操作。

桌面窗口使用内存浏览会话。设置、API Key、登录标记和字幕记录只在运行期间可用。用户主动导出的文件保存在用户选定的位置。

## Windows

在 Actions 运行 **JWB Windows EXE** 可以单独构建测试包。下载并解压 Artifact 后双击 `JWB-Windows-x64-Setup.exe`。安装程序会添加开始菜单入口。更新时先退出 JWB，再运行新版本的安装程序，沿用原安装目录。当前 Windows 安装程序未经数字签名，SmartScreen 可能提示。

Mac 和 Windows 的白板页面都来自 `desktop/whiteboard.html`。开发桌面版白板时修改这个入口，仓库根目录的 `index.html` 用作网页版字卡生成器。
