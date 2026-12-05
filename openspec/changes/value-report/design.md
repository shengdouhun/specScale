# Design

## Context

见 `proposal.md - Why`。已有三份快照：`data/facts`（24 只、31 字段）、`data/scores`（三位老师的评分）、`data/market`（H 股行情）。UI 仍然读 `src/mocks/demoReport.ts`。

三条约束：

- `ReportDocument` 契约在 C1 就定好了，报告页五个区块已经能渲染，本次只需要产出符合契约的数据。
- 评分卡里某位老师可能缺某个维度（金融企业跳过了毛利率与 ROIC），分歧检测不能把"没有分数"当成 0 分。
- 应用要能在 Tauri 与 PWA 里离线打开报告，所以数据必须随包走，不能运行时请求。

## Goals / Non-Goals

**Goals:**

- 一份报告 = 三份快照的确定性组合，重复构建逐字节一致。
- 分歧来自真实的分数差异，且能指向具体维度与老师。
- 待验证假设回答"下一步查什么"，而不是重复结论。
- 报告页展示真实公司，工作台能选标的。

**Non-Goals:**

- 不做辩论与 LLM 叙述（`roundtable`）。
- 不做估值区间与买卖建议。
- 不做运行时数据更新（数据靠重新构建）。

## Decisions

### D1. 构建期生成报告，随前端打包

```
facts + scores + market --pnpm report:build--> data/reports/<hkCode>.json
                                                     |
                                     import.meta.glob('../../data/reports/*.json')
                                                     v
                                              前端 bundle（离线可用）
```

- 拒绝运行时 fetch：Tauri/PWA 断网即失效，且本地文件协议下路径处理更麻烦。
- 24 份报告约 300KB，gzip 后更小，对包体影响可接受。
- 代价是数据更新后要重新构建前端；这在当前阶段可以接受，等数据频繁变化时再引入运行时加载（届时可以走 SQLite）。

### D2. 分歧检测：只比较有分数的老师

```
对每个维度：
  取有该维度分数的老师（可能 2~3 位）
  少于 2 位 -> 跳过
  spread = max(score) - min(score)
  spread >= 30 -> 记为分歧点
按 spread 降序，取前 3
```

把它写成纯函数，输入是 `MasterScorecard[]`，输出 `DivergencePoint[]`，与报告契约字段一一对应。

阈值 30 与 `app-shell` 里演示数据的口径一致，避免同一维度在两处出现不同解释。

### D3. 待验证假设：缺什么问什么，哪里弱问哪里

生成顺序稳定：

1. `missingInputs` 按字典序，最多取 2 条，生成"这个字段缺失，能否从年报附注补齐"。
2. 跨老师平均分最低的维度，生成"这个维度最弱，是行业属性还是公司问题"。

每条假设都带 `whyItMatters`，上限 3 条。没有缺失字段时第 1 步自然跳过，因此假设列表永远非空（至少有一条最弱维度）。

### D4. 摘要模板，不调用模型

```
{公司}：{n} 位通过、{n} 位观察、{n} 位否决。分歧集中在「{维度}」（分差 {n}）。最弱维度是「{维度}」（平均 {n} 分）。
```

数据不足时的替代文案：

```
{公司}：证据不足，{老师列表} 无法给出结论。缺 {字段}。
```

模板写死在 `summary.ts`，测试断言两次生成完全一致。

### D5. 前端数据层

`src/data/reports.ts`：

```ts
const modules = import.meta.glob('../../data/reports/*.json', { eager: true, import: 'default' })

export const REPORTS: ReportDocument[] = Object.values(modules)
export const REPORT_INDEX = REPORTS.map(({ ticker, companyName }) => ({ ticker, companyName }))
export function findReport(ticker: string): ReportDocument | undefined
```

`eager: true` 让报告进入主包，避免异步加载在离线首屏时闪烁；300KB 的代价可以接受。

### D6. UI 改动限定在两个页面

- `ReportView`：从 `demoReport` 换成 `findReport(路由参数)`；找不到时提示暂无数据并列出可用标的。
- `WorkbenchView`：把"输入代码"改成"从标的列表选"，列表来自 `REPORT_INDEX`。
- 导航里的"尽调报告"指向第一份报告，避免出现无效入口。

报告页五个区块、空状态、移动端只读都不动——C1 已经把渲染层验证过了。

### D7. `debate` 暂时为空数组

`ReportDocument.debate` 由 `roundtable` 填充。本次输出空数组，报告页显示既有空状态，不做任何假辩论。

## Risks / Trade-offs

- [报告与数据脱节] → `report:build` 校验三份快照的时间与条数，缺一份就失败；README 写明构建顺序。
- [包体变大] → 24 份约 300KB；超过 100 只时改为按需加载或走后端。
- [分歧检测过于机械] → 只按分数差判断，不分维度权重；这符合"分歧点"的定位，是否需要加权留给后续。
- [摘要模板读起来生硬] → 先保证确定性，等 `roundtable` 引入叙述后可以把模板降级为兜底文案。

## Migration Plan

绿地变更，无迁移。UI 从演示数据切到真实数据，`demoReport` 保留为测试 fixture，不再被产品代码引用。

## Open Questions

- 是否需要报告列表页（当前用工作台兼任）。
- 摘要是否要做多语言：当前只做中文。
