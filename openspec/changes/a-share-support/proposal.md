# Proposal

## Why

现在搜索池外公司时，只保留「A 股 + 港股同名」的组合，因为报告取行情只支持港股。于是搜「贵州茅台」什么也出不来——而它恰恰是最常见的查询之一。

A 股行情本身并不难取（东财 push2 接口，Rust 侧无 CORS 问题），真正的阻碍是数据模型把「港股」写死进了类型：`MarketSnapshot.hkCode` 必填、`currency` 只能是 `HKD`。

## What Changes

- **放宽行情模型**：`hkCode` 改为可选，`currency` 支持 `HKD | CNY`，新增 A 股行情快照形态。
- **Rust 新增 A 股行情命令**：按代码取价格、市值、PE、PB，币种人民币。
- **配对策略放宽**：优先「A + H 同名」，没有港股时退化为纯 A 股报告。
- **报告标识调整**：有港股用港股代码，否则用 A 股代码；两条路径互不覆盖。
- **界面入口**：搜索结果里 A 股单独一条也能点「生成报告」。

**不在本次范围内**：

- 行业字段补全（池外公司仍按「未知」处理，金融企业会被当一般企业评分）
- 纯 A 股加入打包快照（只走运行时生成）
- 美股与纯港资
- 港股侧的任何行为变更

## Capabilities

### New Capabilities

- `a-share-market`: A 股行情。为纯 A 股标的提供价格与估值倍数，使现场报告不再依赖港股代码。

### Modified Capabilities

（无。`remote-fetch` 的需求描述里没有写死"A/H 成对"，配对方式是实现细节，不需要改主规格。）

## Impact

- `src/core/market/types.ts`：`hkCode` 可选、`currency` 联合类型。
- `src-tauri/src/commands.rs`：新增 `fetch_a_market`。
- `src/data/remote.ts`、`src/stores/runtimeReport.ts`、`WorkbenchView`：装配与入口调整。
- 现有 24 只港股快照与报告不受影响（`hkCode` 仍然有值）。
- 风险：放宽 `hkCode` 会让类型检查变松，需要在构造处显式区分来源，避免把 A 股代码塞进港股字段。
