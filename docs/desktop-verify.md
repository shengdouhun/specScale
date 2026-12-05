# 桌面端打包与启动验证

## 环境

| 项 | 值 |
| --- | --- |
| 系统 | macOS 13.7.8（x86_64） |
| 原生工具链 | Xcode Command Line Tools（未装完整 Xcode） |
| Rust | 1.96.0（stable，`rustup` 安装到工作区 `.rustup` / `.cargo`，未污染系统目录） |
| Rust 分发源 | `https://mirrors.aliyun.com/rustup`（官方源在本机被限速到约 10KB/s） |
| crates 源 | `https://mirrors.aliyun.com/crates.io-index/`（稀疏索引） |
| Node / pnpm | 26.13.1 / 11.28.5 |

## 构建

```bash
export RUSTUP_HOME="$PWD/.rustup" CARGO_HOME="$PWD/.cargo" PATH="$PWD/.cargo/bin:$PATH"
pnpm build:desktop
```

产出：

```
src-tauri/target/release/bundle/macos/specScale.app          4.44 MiB
src-tauri/target/release/bundle/dmg/specScale_0.1.0_x64.dmg  1.88 MiB
```

首次全量编译约 7 分 21 秒（release + LTO），增量约 1~3 分钟。

> 若在受限环境里 `hdiutil` 无法挂载磁盘映像，dmg 打包会失败；此时用
> `pnpm tauri build --bundles app` 只产出 `.app`，不影响桌面端使用。

## 启动验证

### 1. 窗口确实创建并显示

用 `CGWindowListCopyWindowInfo` 读取窗口列表：

```
specScale | specScale | onscreen=1 | 640,143 1280x860
```

窗口尺寸与 `tauri.conf.json` 中配置的 1280x860 一致，`onscreen=1` 表示已显示。

### 2. 页面确实加载了前端

`src-tauri/src/lib.rs` 里的 `on_page_load` 会打印加载完成的 URL：

```
[specScale] page loaded: tauri://localhost/
```

`tauri://localhost/` 是打包后从内嵌资源加载的入口，说明 WebView 加载的不是空白页。

### 3. 前端确实渲染出了工作台

临时在页面加载完成后注入一段脚本，把 `h1` 文案与报告区块数量回传给本地探针服务器，
实测收到：

```
GET /probe?blocks=0&title=把一家公司，交给几位老师
```

`title` 与工作台标题一致，`blocks=0` 也符合预期（工作台页没有报告区块）。
取证用的注入代码在最终构建中已移除，只保留 `on_page_load` 日志。

### 4. 安装包内容

挂载 dmg 检查：

```
specScale.app
Applications -> /Applications
CFBundleShortVersionString = 0.1.0
CFBundleIdentifier = com.specscale.desktop
```

CRC32 校验通过。

## 未覆盖

- **窗口截图**：本机未授予屏幕录制权限，`screencapture` 与 `CGWindowListCreateImage`
  都拿不到窗口像素，因此没有桌面截图。窗口存在与页面渲染用上面的窗口列表与探针证明。
- **Windows 安装包**：Tauri 不支持交叉编译，需要在 Windows 环境或 CI 的 Windows runner 上产出。
- **代码签名与公证**：未做，安装时会出现 Gatekeeper 提示。
