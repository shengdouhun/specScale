# Proposal

## Why

标的池只有 24 只，用户想看的公司往往不在里面。浏览器直连东财财报会被 CORS 拦住（已实测：无 `access-control-allow-origin`），所以纯前端补不上这个缺口。

桌面端不同：Tauri 的 Rust 侧发请求不受 CORS 限制。把抓取放到 Rust，就能做到「输入任意 A+H 公司名 → 现场取数 → 现场算出一份报告」，而且不需要任何后端。

## What Changes

- **Rust 数据通道**：新增三个命令——按名称/代码解析标的、抓取三大报表、抓取行情。
- **名称解析**：输入中文名或代码，先查本地 24 只；未命中则调用搜索接口解析出 A 股与港股代码。
- **运行时管线**：把规范化、评分、报告组合从构建脚本挪进 `src/core`，桌面端对任意标的现场跑一遍。
- **临时报告**：现场生成的报告只存在本机内存与本地存储，**不写回 `data/reports`**，不影响已打包的快照。
- **移动端明确不支持**：PWA 没有 Rust 通道，入口隐藏并说明原因。

**不在本次范围内**：

- 纯港资与美股（仍缺数据源）
- 自建后端代理
- 把现场结果提交回仓库或分享给别人

## Capabilities

### New Capabilities

- `remote-fetch`: 桌面端在线取数。负责标的解析、绕过 CORS 抓取报表与行情、以及只存在于本机的临时报告。

### Modified Capabilities

（无。`fact-base` 与 `value-report` 的契约不变，只是数据来源多了一条运行时路径。）

## Impact

- Rust：新增 `reqwest` 依赖与命令注册，`src-tauri/src/commands.rs`。
- 前端：新增 `src/data/remote.ts`（invoke 封装）、`src/stores/runtimeReport.ts`（临时报告）。
- 重构：`scripts/facts/normalize.ts` 的核心逻辑移到 `src/core/facts/normalize.ts`，构建脚本改为调用它。
- 只在桌面端生效；PWA 检测不到 Tauri 时隐藏入口。
- 风险：搜索接口与财报接口都是非官方的，字段或限流随时可能变；所有失败必须可诊断，且不得破坏已有快照。
