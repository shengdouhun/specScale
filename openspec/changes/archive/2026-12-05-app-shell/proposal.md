# Proposal

## Why

产品形态已经确定：输入一家公司，得到多老师并排评分卡、分歧热力图与圆桌辩论。但仓库当前没有任何代码，跨端（Windows / macOS 桌面 + 手机浏览器）是尚未验证的最大技术风险。

先把三端骨架跑通，可以让「Tauri 2 打包」「PWA 安装」「Vue 页面容器」这三件事在第一天就暴露问题，而不是等数据层和评分引擎全部就绪之后才发现装不上。同时为后续变更提供统一的页面容器、路由结构与报告数据形状约定。

## What Changes

- 初始化前端工程：Vue 3 + TypeScript + Vite + Pinia，启用严格类型检查。
- 接入 Tauri 2 桌面壳，产出 Windows 与 macOS 可安装包；Rust 侧保持最小（仅窗口与文件系统权限声明）。
- 接入 PWA：manifest 与 service worker，手机浏览器可安装、断网可打开外壳。
- 建立三条路由与响应式布局：工作台 `/`、报告 `/report/:ticker`、设置 `/settings`。
- 定义并落地「报告渲染契约」：一个 TypeScript 类型 + 一份假数据，让报告页用真实结构渲染占位内容（评分卡、热力图、辩论纪要、待验证假设五个区块）。
- 建立设计令牌（颜色、字号、间距）与浅色/深色主题。
- 手机端为只读视图：隐藏编辑类控件，仅保留浏览与导航。

**不在本次范围内**（留给后续变更，不在本 change 里做）：

- 任何真实财报数据接入（`fact-base`）
- 老师评分卡与一票否决逻辑（`scorecard-engine`）
- 分歧检测与报告生成（`value-report`）
- LLM 叙述、圆桌辩论、证据裁判（`roundtable`）
- 组合管理、下单、回测
- 账户体系与多端同步
- Windows 安装包与 Windows 启动验证（本机无 Windows 环境，Tauri 不支持交叉编译，留待后续变更）

## Capabilities

### New Capabilities

- `app-shell`: 跨端应用外壳。覆盖三端（Windows / macOS / 手机浏览器）的启动与构建、路由结构、响应式与只读边界、主题、以及用假数据验证报告渲染契约的能力。

### Modified Capabilities

（无。本 change 不修改任何既有 spec，项目当前没有已归档 spec。）

## Impact

- 新增前端工程目录与应用入口，新增 `src/router`、`src/stores`、`src/components`、`src/types` 等基础目录。
- 新增依赖：`vue`、`vue-router`、`pinia`、`vite`、`typescript`、`vite-plugin-pwa`、`@tauri-apps/cli`、`@tauri-apps/api`。
- 新增构建产物：Windows / macOS 安装包、PWA 静态资源。
- 无既有代码、API 或数据受影响；本变更不做数据持久化，不引入后端。
- 风险：本次只在 macOS 上验证 Tauri 构建（Command Line Tools 即可，无需完整 Xcode）；Windows 的 WebView2 依赖未验证。PWA 在 iOS Safari 的安装体验有限制，验收以「可安装 + 离线打开」为准，不承诺推送。
