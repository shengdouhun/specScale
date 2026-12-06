# Proposal

## Why

在线获取的池外公司没有行业字段，一律按「未知 → 一般企业」评分。对银行、保险、证券来说，这意味着毛利率、流动负债、资产负债率这些根本不适用的一般企业指标会被强行计算，结论失真。

贵州茅台这类一般企业不受影响，所以问题直到用户要查金融股才会暴露。

## What Changes

- **Rust 新增公司信息命令**：从 F10 基础信息取 `INDUSTRYCSRC1`（证监会行业口径）。
- **现场生成时补行业**：优先用调用方传入的行业，其次用公司信息，最后才回落「未知」。
- **行业判定改为关键词匹配**：兼容「银行」这种简写与「金融业-货币金融服务」这种证监会口径。
- **解析失败不阻断生成**：公司信息取不到时照常出报告，行业记为未知。

**不在本次范围内**：

- 行业细分（不区分货币金融、保险、资本市场服务，统一按金融口径）
- 打包快照的 24 只标的（已有 industry 字段，不需要改）
- 行业相关的规则权重调整

## Capabilities

### New Capabilities

- `industry-resolution`: 行业解析。为现场生成的标的补齐行业，并把行业正确映射到评分口径（一般企业 / 金融）。

### Modified Capabilities

（无。已有 24 只快照的 industry 字段与评分逻辑不变，`sectorOf` 只是接受更多形态的输入。）

## Impact

- `src-tauri/src/commands.rs`：新增 `fetch_company`，`src-tauri/src/lib.rs` 注册。
- `src/data/remote.ts`：新增 `fetchCompany`。
- `src/stores/runtimeReport.ts`：生成时并行取公司信息。
- `src/core/scorecard/sector.ts`：由精确匹配改为关键词匹配。
- 对外行为变化：金融类池外公司不再走一般企业规则，结论可能从「有分数」变为「数据不足」——这是更诚实的结果。
