# Proposal

## Why

事实、评分、行情都有了，但它们只存在于 `data/` 目录里。用户打开 App 看到的仍是虚构的 `DEMO` 公司——真实数据离产品还差最后一层：**把它们拼成一份可读的报告**。

这正是产品最初的定义：不是给一个结论，而是给"同一份数据、几位老师的不同结论，以及分歧在哪"。

## What Changes

- **报告组合**：把 Fact Base、评分结果、行情快照拼成 `ReportDocument`（结论摘要、评分卡、分歧、待验证假设），结构复用 C1 的契约。
- **分歧检测**：同一维度跨老师分差达到阈值即记为分歧点；只统计有该维度的老师，不足两位不比较。
- **待验证假设**：从最弱维度与缺失字段生成确定性问题清单，回答"下一步该查什么"。
- **结论摘要**：模板化生成，不调用任何模型；措辞可复现。
- **报告页接入真实数据**：报告在构建期生成为 JSON，前端随应用一起打包，离线可用；工作台列出全部可用标的。
- **移除演示数据**：`DEMO` 从产品路径中退出，仅作为测试 fixture 保留。

**不在本次范围内**：

- 圆桌辩论与 LLM 叙述（`roundtable`）
- DCF 与估值区间
- 组合管理、持仓跟踪
- 新增数据源

## Capabilities

### New Capabilities

- `value-report`: 尽调报告。把事实、评分与行情组合成结构化的 `ReportDocument`，检测老师之间的分歧，并给出下一步需要验证的问题。

### Modified Capabilities

（无。`app-shell` 的报告渲染契约不变，本次是给它喂真实数据。）

## Impact

- 新增 `src/core/report/`（组合、分歧、假设、摘要）、`scripts/report/build.ts`、`data/reports/*.json`。
- 修改 `src/views/ReportView.vue`、`src/views/WorkbenchView.vue`，新增 `src/data/reports.ts` 负责加载与索引。
- 报告 JSON 随前端打包（24 份，约 300KB），Tauri 与 PWA 都可离线使用。
- 命令：`pnpm report:build`（离线，依赖 facts / scores / market 三份快照）。
