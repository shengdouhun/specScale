# specScale

以规范为尺，以证据权衡，对估值、风险、收益进行权衡。

## 现阶段

C1（变更 `app-shell`）：跨端应用外壳。同一套前端在 macOS 桌面与手机浏览器中运行，
桌面由 Tauri 2 承载，手机走 PWA。Windows 打包留待后续变更——架构上已具备条件，
但 Tauri 不能交叉编译，必须在 Windows 环境里产出并验收。

**当前只有一只虚构的演示标的（`DEMO` / 示例控股），所有数字都是假的。**
数据接入、评分引擎、报告生成分别在后续变更 `fact-base`、`scorecard-engine`、`value-report`、`roundtable` 中完成。

## 环境要求

- Node.js >= 22
- pnpm 11
- 桌面构建额外需要：Rust stable，以及各平台原生工具链
  - macOS：Xcode Command Line Tools（`xcode-select --install`）
  - Windows：WebView2 运行时 + MSVC 生成工具

## 常用命令

| 命令 | 作用 |
| --- | --- |
| `pnpm install` | 安装依赖 |
| `pnpm dev` | 开发服务器，默认 <http://localhost:5173> |
| `pnpm check` | 类型检查 + 生产构建；任一环节失败即非零退出 |
| `pnpm test` | 单元与组件测试（Vitest + jsdom） |
| `pnpm build` | 只做生产构建，输出到 `dist/` |
| `pnpm preview` | 预览 `dist/`；PWA 与离线必须在预览下验证，不能用 `dev` |
| `pnpm icons` | 重新生成 PWA 图标（无第三方图像依赖） |
| `pnpm tauri dev` | 打开桌面窗口（需要 Rust） |
| `pnpm build:desktop` | 产出当前平台安装包（需要 Rust） |

## 目录结构

```
src/
  core/        纯 TypeScript 计算层，禁止 import Vue / DOM（见该目录 README）
  types/       ReportDocument 等跨层契约
  mocks/       演示数据，必须满足 ReportDocument
  router/      路由与导航项
  stores/      Pinia store（主题）
  composables/ 视口与只读判定
  views/       页面：工作台 / 报告 / 设置 / 404
  components/  侧栏、底部导航与报告五区块
  styles/      设计令牌与基础样式
src-tauri/     桌面壳，Rust 只负责开窗，不承载业务
scripts/       图标生成
tests/         契约、组件与只读行为测试
```

## 三端

### 浏览器与 PWA

`pnpm build && pnpm preview` 之后，用浏览器打开预览地址即可安装；断网后外壳与导航仍可打开。
验证步骤与实测结果见 [docs/pwa-verify.md](docs/pwa-verify.md)。

### 桌面（macOS）

```bash
pnpm install
pnpm tauri dev        # 开发窗口
pnpm build:desktop    # 产出安装包
```

产物位置：`src-tauri/target/release/bundle/macos/` 与 `.../bundle/dmg/`。

**Tauri 不支持交叉编译。** Windows 的 `msi` / `nsis` 只能在 Windows 上产出（`tauri.conf.json`
里已保留这两个 target），需要在 CI 里用 Windows runner 或本机 Windows 环境验收。

本机已验证：macOS 13.7.8 + Rust 1.96 下产出 `specScale.app`（4.44 MiB）与
`specScale_0.1.0_x64.dmg`（1.88 MiB），启动后窗口 1280×860、工作台正常渲染。
完整记录见 [docs/desktop-verify.md](docs/desktop-verify.md)。

若所在环境不允许挂载磁盘映像（例如受限沙箱），dmg 打包会报
`hdiutil: create failed`，此时可以只出 `.app`：

```bash
pnpm tauri build --bundles app
```

## 验收

```bash
pnpm check   # 类型 + 构建
pnpm test    # 13 个用例
```

移动端只读、375px 无横向滚动、深色主题、离线外壳，均已通过浏览器自动化实测，
记录见 [docs/pwa-verify.md](docs/pwa-verify.md)；桌面端打包与启动见
[docs/desktop-verify.md](docs/desktop-verify.md)。
