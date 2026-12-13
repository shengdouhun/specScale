# 港股 F10 探针记录

## 结论

港股并非只有 PDF：东财港股 F10 提供结构化三大报表，可接入现有事实底座。

## 接口

| 报表 | reportName | 说明 |
| --- | --- | --- |
| 资产负债表 | `RPT_HKF10_FN_BALANCE` | 行式，`ITEM_NAME` |
| 利润表 | `RPT_HKF10_FN_INCOME` | 行式，`ITEM_NAME` |
| 现金流量表 | `RPT_HKF10_FN_CASHFLOW_PC` | 行式，`STD_ITEM_NAME`，**无 `REPORT_TYPE`** |
| 主要指标 | `RPT_HKF10_FN_MAININDICATOR` | 89 个字段，未使用 |

## 关键实测

- **历史深度**：美团 `pageSize=500` 翻 4 页得到 11 个年报期（2015–2025）。
- **年报过滤**：资产负债表/利润表按 `REPORT_TYPE='年报'`；现金流量表只能按 `REPORT_DATE` 是否 `12-31` 结尾。
- **财年**：阿里年报期为 `2026-03-31` 等，证实不能假设 12-31；`FISCAL_YEAR` 可用。
- **币种与准则**：美团为「人民币 + 国际会计准则」。
- **名称匹配不可靠**：关键词「总资产」会命中「总资产减流动负债」，「权益」会命中「合营公司权益」。必须按科目代码。

## 科目映射（美团 2025 年报）

| 字段 | 代码 | 名称 |
| --- | --- | --- |
| `bs.total_assets` | 004009999 | 总资产 |
| `bs.total_liabilities` | 004025999 | 总负债 |
| `bs.total_equity` | 004036999 | 总权益 |
| `bs.total_current_assets` | 004002999 | 流动资产合计 |
| `bs.total_current_liabilities` | 004011999 | 流动负债合计 |
| `bs.cash` | 004002010 | 现金及等价物 |
| `bs.inventory` | 004002001 | 存货 |
| `bs.receivables` | 004002003 | 应收帐款 |
| `bs.fixed_assets` | 004001002 | 物业厂房及设备 |
| `bs.short_loan` | 004011010 | 短期贷款 |
| `bs.long_loan` | 004020001 | 长期贷款 |
| `is.revenue` | 004001001 | 营业额 |
| `is.cost_of_sales` | 004005002 | 销售成本 |
| `is.operating_profit` | 004010999 | 经营溢利 |
| `is.total_profit` | 004011999 | 除税前溢利 |
| `is.income_tax` | 004012001 | 税项 |
| `is.net_profit` | 004012999 | 除税后溢利 |
| `is.parent_net_profit` | 004025002 | 股东应占溢利 |
| `is.rd_expense` | 004010010 | 研发费用 |
| `is.finance_expense` | 004011201 | 融资成本 |
| `cf.operating_cash_flow` | 003999 | 经营业务现金净额 |
| `cf.capex` | 005005 + 005007 | 购建固定/无形资产，取绝对值 |

## 缺口

- **商誉**：美团无此科目，记为 `null`（真实缺失，不是接口问题）。
- **在建工程、应付债券**：未在样例中出现，暂不映射。
- **金融股**：银行/保险的港股科目体系不同，第一版不保证可用，按「数据不足」处理。
- **覆盖**：仅抽样 5 只（美团、腾讯、阿里、金蝶、百济），长尾小盘股未验证。

## 附带修复

回归时发现 `report:build` 会用 `debate: []` 覆盖已有辩论（23 份报告受影响）。已改为重建时保留原有 `debate`，重建前后 `git status` 零差异。
