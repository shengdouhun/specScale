# Design

## Context

见 `proposal.md - Why`。已实测：东财财报接口无 CORS 头，浏览器直连会被拦；腾讯行情允许任意来源。桌面端 Rust 侧不受同源策略约束，因此把"取数"下沉到 Rust，是唯一不引入后端的办法。

## Decisions

### D1. 三个 Rust 命令，不做业务

```rust
#[tauri::command] async fn search_stock(query: String) -> Result<Vec<Candidate>, String>
#[tauri::command] async fn fetch_statements(a_code: String) -> Result<Statements, String>
#[tauri::command] async fn fetch_market(hk_code: String) -> Result<Quote, String>
```

Rust 只负责"取回原始数据"，不做任何字段映射或计算；所有业务仍在 TypeScript 的 `src/core`，与构建脚本共用同一套代码。

### D2. 复用核心，而不是复制一份

`scripts/facts/normalize.ts` 里的映射与组装逻辑上移到 `src/core/facts/normalize.ts`，构建脚本与运行时都 import 它。这样"快照里的报告"和"现场生成的报告"用同一套规则，不会漂移。

### D3. 名称解析：先本地后远端

本地 24 只直接命中；未命中再调搜索接口。接口返回多个候选时让用户选，**不自动取第一个**——猜错代码会让整份报告变成另一家公司。

### D4. 临时报告只在本机

运行时结果放在 Pinia store，并按代码缓存到 `localStorage`（可清除）。绝不写回 `data/**`，避免污染已提交的快照，也避免让"看过的公司"悄悄改变仓库。

### D5. 环境能力探测

前端通过 `window.__TAURI_INTERNALS__` 判断是否在桌面端；PWA 下隐藏"在线获取"入口并给出说明。

## Risks

- [非官方接口变动] → Rust 命令返回结构化错误；界面提示具体原因；不影响已打包快照。
- [搜索接口需要 token 或改版] → 已实测可用：公开 token + `type=14` 返回名称、代码、类型与市场号；按类型过滤掉期货与 -R 变体。若日后失效，退化为只支持代码输入。
- [现场计算耗时] → 抓取 3 个报表约 2~4 秒，界面显示进度；结果缓存避免重复抓取。
- [Rust 依赖体积] → `reqwest` 会增大二进制，但桌面端可接受。
