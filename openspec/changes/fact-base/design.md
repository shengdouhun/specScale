# Design

## Context

见 `proposal.md - Why`。当前状态是：C1 已交付外壳，报告页读 `src/mocks/demoReport.ts`，但 `ReportDocument.factRefs` 里的字段 id（如 `bs.goodwill`）还没有真实来源。

三个来自现实的约束：

- 只做 A+H 双重上市：港股可交易但财报是 PDF，A 股那份是结构化的，同一套账。
- 抓取已实测可用：东方财富 datacenter 的 `RPT_DMSK_FN_BALANCE`、`RPT_DMSK_FN_INCOME`、`RPT_DMSK_FN_CASHFLOW`、`RPT_F10_FINANCE_MAINFINADATA` 四个报表接口均返回 200 且带完整字段。
- 雪球接口需要登录（实测 400），Yahoo 在本地区被拒（403），因此不作为候选。

## Goals / Non-Goals

**Goals:**

- 每个字段都能回答：值是多少、从哪来、哪一期、有多可信。
- 抓取与消费彻底分离，测试与评分只读快照，可在断网环境复现。
- 加一个新数据源或换一个接口，不需要改 Fact Base 契约与下游代码。

**Non-Goals:**

- 不接 UI，不改报告页。
- 不做 PDF 解析、不做纯港资、不做美股。
- 不做准则换算（CAS ↔ HKFRS），只标注口径。
- 不做实时行情与估值倍数。

## Decisions

### D1. 抓取与消费分离：脚本产出快照，应用只读快照

```
pnpm facts:fetch  ->  data/facts/*.json  ->  src/core/facts  ->  未来评分引擎
   （需要网络）          （进仓库）           （纯函数，离线）
```

拒绝运行时抓取：同一份输入必须得到同一份结论，网络抖动会让老师的评分无故变化；而且离线就不可用。
拒绝 SQLite：第一版 20 只标的、每只约 50KB，JSON 足够，且 git diff 能看出数据变化。

### D2. 数据源封装成 adapter，默认实现是东方财富

```ts
interface MarketDataAdapter {
  readonly id: string
  fetchStatements(aCode: string): Promise<RawStatements>
}
```

adapter 只负责"把上游字段搬过来并标明来源"，不做任何解释。Fact Base 之前还有一层 normalize，负责 id 映射与单位换算。

拒绝 Tushare：需要 token 与积分，且同样是非官方口径的二次加工。
拒绝 AkShare：Python 运行时，会让一个 TS 项目多一套环境。
风险是东方财富接口随时可能变；adapter 隔离 + 快照兜底，换源不影响契约。

### D3. 字段 id 与上游字段解耦

id 采用 `<表>.<语义>` 命名，全小写下划线：

| 前缀 | 含义 | 例 |
| --- | --- | --- |
| `bs.` | 资产负债表 | `bs.goodwill`、`bs.total_assets` |
| `is.` | 利润表 | `is.revenue`、`is.rd_expense` |
| `cf.` | 现金流量表 | `cf.capex`、`cf.operating_cash_flow` |
| `mk.` | 主要指标 | `mk.roe`、`mk.gross_margin` |

映射表集中在 `src/core/facts/ids.ts`，上游改字段名时只改这一处。

### D4. Fact Base 数据模型

```ts
type Unit = 'CNY' | 'percent' | 'ratio' | 'times'

interface FactPoint {
  period: string        // '2024A'
  value: number | null
  source: string        // 'eastmoney:RPT_DMSK_FN_BALANCE'
  confidence: number    // 0-1
}

interface FactSeries {
  unit: Unit
  derived: boolean
  dependsOn: string[]   // 派生指标的依赖字段
  points: FactPoint[]
}

interface FactBase {
  schemaVersion: 1
  company: { name: string; hkCode: string; aCode: string; industry: string }
  accountingStandard: 'CAS'
  currency: 'CNY'
  periods: string[]                       // 升序
  facts: Record<string, FactSeries>
  missing: string[]                       // 显式缺失清单
  meta: { adapter: string; fetchedAt: string }
}
```

`missing` 是刻意保留的：老师需要知道"这家公司缺了什么"，而不是假装数据完整。

### D5. 可信度是规则算出来的，不是拍脑袋

| 情形 | confidence |
| --- | --- |
| 已审计年报直接取数 | 0.95 |
| 未审计报告（半年/季报） | 0.80 |
| 派生指标 | `min(依赖字段 confidence)` |
| 缺失 | 0（值同时为 `null`） |

第一版只取年报，所以绝大多数是 0.95。这条规则的意义在于：等接入半年报、PDF 或第三方估算时，下降是自动发生的，而不是每处各写一个魔法数字。

### D6. 派生指标与依赖

| 指标 | 公式 | 依赖 |
| --- | --- | --- |
| `mk.roe` | 净利润 / 平均净资产 | `is.net_profit`、`bs.equity` |
| `mk.roic` | EBIT / (总资产 - 流动负债) | `is.ebit`、`bs.total_assets`、`bs.current_liabilities` |
| `mk.gross_margin` | (营收 - 营业成本) / 营收 | `is.revenue`、`is.cost_of_sales` |
| `mk.debt_ratio` | 总负债 / 总资产 | `bs.total_liabilities`、`bs.total_assets` |
| `mk.goodwill_to_equity` | 商誉 / 净资产 | `bs.goodwill`、`bs.equity` |
| `mk.rd_to_revenue` | 研发费用 / 营收 | `is.rd_expense`、`is.revenue` |

ROIC 的简化口径（分母用"总资产 - 流动负债"）写在字段说明里，等有更细的投入资本数据再收紧。

### D7. 快照确定性

同一份上游数据抓两次，产出的 JSON 必须逐字节一致（`meta.fetchedAt` 除外）。做法：

- 字段按 id 字典序、期间按升序输出；
- 数字统一保留 4 位小数并去掉尾随零；
- `meta` 单独放在最后，重放测试只比较 `facts` 与 `periods`。

### D8. 标的池先用 curated 清单

`data/universe.json` 起步约 20 只 A+H，字段 `hkCode` / `aCode` / `name` / `industry`。自动发现（遍历港股再匹配 A 股）留到后续，因为覆盖率不是当前瓶颈，数据质量才是。

### D9. 目录结构

```
src/core/facts/
  types.ts        FactBase 契约
  ids.ts          字段 id 常量与中文名
  confidence.ts   可信度规则
  derive.ts       派生指标
  validate.ts     完整性校验（缺失率、单位、可信度区间）
scripts/facts/
  fetch.ts        抓取 CLI（pnpm facts:fetch）
  adapters/eastmoney.ts
  normalize.ts    上游字段 -> 字段 id
  snapshot.ts     确定性序列化
data/
  universe.json
  facts/<aCode>.json
tests/facts/
```

### D10. 命令

| 命令 | 作用 | 网络 |
| --- | --- | --- |
| `pnpm facts:fetch` | 抓取全量并写快照 | 需要 |
| `pnpm facts:check` | 校验已有快照（缺失率、schema） | 不需要 |
| `pnpm test` | 含 Fact Base 单测 | 不需要 |

## Risks / Trade-offs

- [非官方接口字段变更] → adapter 集中映射；快照保证已抓数据不丢；`facts:check` 会暴露字段缺失率突增。
- [接口限流或封禁] → 标的串行抓取、请求间加间隔、单标的失败隔离；必要时换源。
- [数据本身记错] → confidence 衡量的是"来源可靠性"，不是"数值正确性"；对关键字段做年报抽检，并把抽检结论写进任务。
- [快照体积膨胀] → 20 只约 1MB，可接受；超过 200 只时改用 SQLite 或按需懒加载。
- [A+H 财报口径差异] → 第一版标注 `accountingStandard: 'CAS'`，不假装等价；后续变更再做映射。

## Migration Plan

绿地变更，无迁移。`ReportDocument` 与 UI 都不动，`factRefs` 从本变更起指向真实字段。

## Open Questions

- 是否在快照里保留季度与半年报：第一版只放年报，等评分需要"最近 12 个月"时再加。
- 标的池扩到多少只：先 20 只验证质量，再按缺失率决定是否扩。
- H 股公告 PDF 是否用作交叉验证：留到纯港资那一版一起考虑。
