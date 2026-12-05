# Proposal

## Why

`fact-base` 把财报变成了可信的事实，但还没有任何判断。三位老师要回答"这家公司该不该买"，需要一套可复现的评分：同一份事实、同一套规则，今天和明天必须给出同样的分数。

评分还需要价格——Fact Base 只有财报，没有市值。没有价格，格雷厄姆的"用五毛买一块"就无从判断。

## What Changes

- **老师配置数据化**：格雷厄姆、巴菲特、费雪三位老师各一份配置，包含维度权重、指标规则、一票否决、数据契约。加老师 = 加配置，不改引擎。
- **评分引擎**：纯函数，读 Fact Base 快照，产出每位老师的维度分、可信度与结论；同一输入重复运行结果完全一致。
- **行业分支**：规则声明适用行业，金融企业自动跳过毛利率、流动比率这类不适用的指标，而不是拿 null 硬算。
- **数据不足即拒绝下结论**：关键字段缺失时结论为 `insufficient-data`，不给出看似完整的假分数。
- **最小市值快照**：新增 H 股行情抓取（价格、总市值、PE、PB），独立存放，不混入 Fact Base（币种不同）。

**不在本次范围内**：

- 分歧检测与报告拼装（`value-report`）
- LLM 叙述与圆桌辩论（`roundtable`）
- DCF、估值区间、安全边际计算
- 组合管理、买卖建议
- 财报 PDF 与美股、纯港资

## Capabilities

### New Capabilities

- `market-quote`: 行情快照。抓取并保存 H 股价格与估值倍数，供评分使用；与 Fact Base 分离，避免币种与频率混在一起。
- `scorecard-engine`: 老师评分引擎。把 Fact Base 的事实按每位老师的规则折算成维度分与结论，支持一票否决、行业分支与数据不足的显式处理。

### Modified Capabilities

（无。`fact-base` 的契约不变，行情是独立数据源。）

## Impact

- 新增 `src/core/scorecard/`（纯 TypeScript，含 `teachers/` 老师配置）、`data/market/*.json`（行情快照）、`data/scores/*.json`（评分结果）、`scripts/market/fetch.ts`、`scripts/score/build.ts`。
- 新增命令：`pnpm market:fetch`（需要网络）、`pnpm score:build`（离线）。
- 不改动现有 UI；评分结果的结构与 `ReportDocument` 的 `MasterScorecard`、`MasterVerdict` 对齐，供 `value-report` 直接消费。
- 风险：评分规则的阈值带有主观性（例如 PB 0.6 算便宜），因此每条规则都要写明出处或理由，且阈值集中在配置文件里，便于整体校准。
