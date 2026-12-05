# Design

## Context

见 `proposal.md - Why`。当前状态：`fact-base` 已归档，24 只 A+H 标的各有 5 年、31 个字段的快照，缺失显式标注；UI 仍读演示数据。

三个来自现实的约束：

- 22 只一般企业与 5 只金融企业的科目不同，银行没有毛利率、流动负债，ROIC 对银行也没有意义（见 `docs/fact-base-verify.md`）。
- 评分必须用**你真正会买入的价格**：H 股。同一家公司 A 股与 H 股价格不同，用 A 股价格算 PB 会得出错误结论。
- 行情是港币计价，财报是人民币计价。混在一起做减法会得到无意义的数。

## Goals / Non-Goals

**Goals:**

- 同一份事实 + 同一份配置，任意次运行得到逐字节相同的评分。
- 老师之间的差异来自配置（权重、规则、否决），而不是代码分支。
- 数据不足时拒绝下结论，并说清楚缺了什么。
- 金融企业按行业走不同规则，不硬套一般企业指标。

**Non-Goals:**

- 不做分歧检测与报告拼装（`value-report`）。
- 不做 DCF 与估值区间。
- 不做 LLM。
- 不做多源行情交叉验证。

## Decisions

### D1. 老师是配置，不是代码

配置放在 `src/core/scorecard/teachers/`，用 TypeScript 常量而不是 YAML：

- 类型系统直接约束规则形状，写错字段编译期就报错；
- 测试可以直接 import 配置，不需要解析器或断言"配置格式正确"；
- 新增老师 = 新增一个文件 + 在索引里注册，引擎零改动。

### D2. 评分模型：规则分档 → 维度加权 → 老师加权

```
字段值 --aggregate--> 指标值 --bands--> 规则分(0-100)
   多条规则加权平均  --> 维度分
   按老师权重加权     --> 综合分
```

- 规则只分两种方向：`upTo`（越小越好，如 PB）与 `atLeast`（越大越好，如 ROE）。
- 规则权重默认 1，可在配置里调。
- 维度内只对**可用规则**加权平均，不把不可用规则当 0 分。

### D3. 可信度逐层取最小值

维度可信度 = 该维度所用全部字段可信度的最小值；老师整体可信度 = 各维度最小值。这样"某条规则用了缺失字段"的影响会自动传导，而不需要每层各写一遍。

### D4. 结论由否决与阈值共同决定

```
否决触发            -> reject
可用维度权重和 < 0.6 -> insufficient-data
否则 综合分 >= passThreshold（默认 70）且价格维度可用 -> pass
     综合分 >= watchThreshold（默认 50）               -> watch
     其余                                              -> reject
```

价格维度单独要求可用：不包含价格的"通过"，在深度价值里没有意义。

### D5. 行业分支：规则声明适用范围

`industries: 'all' | 'general' | 'financial'`，标的行业映射：

| 行业 | 归类 |
| --- | --- |
| 银行、保险、证券 | financial |
| 其余 | general |

例子：毛利率规则只对 general 生效；银行改用 ROE 与成本收入比（后者暂缺，先只用 ROE）。被跳过的规则既不计 0 分，也不计入可用权重。

### D6. 行情快照独立于 Fact Base

`data/market/<hkCode>.json`：

```json
{
  "hkCode": "00914",
  "aCode": "600585",
  "price": 17.07,
  "marketCap": 89680207396.08,
  "pe": null,
  "pb": 0.41,
  "currency": "HKD",
  "asOf": "2026-12-05",
  "source": "eastmoney:116.00914"
}
```

独立的原因：频率不同（行情天天变、财报到年报才有）、币种不同。Fact Base 的契约因此完全不用动。

评分只使用 `pb` 与 `pe` 这类无量纲比率，避免港币与人民币直接相减；需要比率的场景（如 PB）本身与币种无关。

### D7. 维度与老师权重

五个维度：`asset-discount`、`moat`、`growth`、`management`、`price`。老师权重（初始值，集中在配置里便于整体校准）：

| 维度 | 格雷厄姆 | 巴菲特 | 费雪 |
| --- | --- | --- | --- |
| 资产折价 | 0.35 | 0.10 | 0.05 |
| 护城河 | 0.10 | 0.35 | 0.25 |
| 成长质量 | 0.10 | 0.20 | 0.35 |
| 管理层 | 0.15 | 0.20 | 0.25 |
| 价格 | 0.30 | 0.15 | 0.10 |

代表性规则（完整规则在配置里）：

| 老师 | 维度 | 规则示例 |
| --- | --- | --- |
| 格雷厄姆 | 资产折价 | `pb` upTo 0.6→100、1.0→70、1.5→40、否则 0 |
| 格雷厄姆 | 资产折价 | `mk.goodwill_to_equity` upTo 0.1→100、0.3→50、否则 0 |
| 巴菲特 | 护城河 | `mk.roic` 5 年平均 atLeast 0.2→100、0.12→70、0.08→40 |
| 费雪 | 成长质量 | `is.revenue` 5 年 CAGR atLeast 0.15→100、0.08→60 |
| 费雪 | 成长质量 | `is.rd_expense`/`is.revenue` latest atLeast 0.05→100、0.02→50 |
| 共同 | 价格 | `pb` upTo 0.8→100、1.5→60、3.0→20 |

### D8. 一票否决是独立通道

否决规则与分数无关，逐条声明式判断：

| 老师 | 规则 id | 条件 | 依据字段 |
| --- | --- | --- | --- |
| 格雷厄姆 | `graham-goodwill-heavy` | `mk.goodwill_to_equity` > 0.3 | `bs.goodwill`、`bs.total_equity` |
| 格雷厄姆 | `graham-debt-heavy` | `mk.debt_ratio` > 0.7（仅 general） | `bs.total_liabilities`、`bs.total_assets` |
| 巴菲特 | `buffett-low-roic` | `mk.roic` 5 年平均 < 0.08 | `is.operating_profit`、`bs.total_assets` |
| 费雪 | `fisher-no-rd` | `mk.rd_to_revenue` < 0.01（仅 general） | `is.rd_expense`、`is.revenue` |

触发即 `reject`，并在结果里带上规则 id 与依据字段，供报告页展示。

### D9. 输出

`data/scores/<aCode>.json`：

```ts
interface ScoredCompany {
  schemaVersion: 1
  ticker: string          // 港股代码，与 UI 路由一致
  companyName: string
  asOf: string
  masters: MasterVerdict[]
  scorecards: MasterScorecard[]
  missingInputs: string[] // 导致 insufficient-data 的字段
}
```

字段直接复用 `src/types/report.ts` 的 `MasterScorecard`、`MasterVerdict`，保证 `value-report` 可以直接拼装 `ReportDocument`。

### D10. 命令

| 命令 | 作用 | 网络 |
| --- | --- | --- |
| `pnpm market:fetch` | 抓取 H 股行情并写快照 | 需要 |
| `pnpm score:build` | 读事实与行情，产出评分 | 不需要 |

## Risks / Trade-offs

- [阈值主观] → 每条规则在配置里写 `note` 说明理由；阈值集中，便于一次性校准；后续可以用回测校准。
- [行情接口不稳定] → 快照落盘 + 失败隔离；评分离线可跑。
- [金融企业指标不足] → 目前银行只剩 ROE 与 PB 等少数可用规则，维度覆盖低会自然走向 `insufficient-data`，这是诚实的结果，不强行凑分。
- [只有 5 年数据] → CAGR 与稳定性都用 5 年窗口，样本短，规则说明里标注这一点。
- [A/H 价差] → 只用 H 股行情，不用 A 股，避免"用错价格"的系统性偏差。

## Migration Plan

绿地变更，无迁移。Fact Base 与 UI 都不动；评分结果是新文件，`value-report` 接入时才被消费。

## Open Questions

- 是否需要把老师权重做成用户可调（当前写死在配置里）。
- 银行是否需要专门的维度（不良率、净息差）——需要新的数据源，留到后续。
- 阈值校准是否需要历史回测：留到有更多标的与年份之后。
