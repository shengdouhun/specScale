# Design

## Context

见 `proposal.md - Why`。实测结论（2026-12-13）：

- 接口：`RPT_HKF10_FN_BALANCE`、`RPT_HKF10_FN_INCOME`、`RPT_HKF10_FN_CASHFLOW_PC`、`RPT_HKF10_FN_MAININDICATOR`
- 布局：行式，`STD_ITEM_CODE` + `ITEM_NAME` + `AMOUNT`，按 `REPORT_DATE` 分组
- 标注：`CURRENCY`（美团为「人民币」）、`ACCOUNT_STANDARD`（「国际会计准则」）、`REPORT_TYPE`（年报/中报/一季报/三季报）、`FISCAL_YEAR`
- 覆盖抽样：03690 美团、00700 腾讯、09988 阿里、00268 金蝶、06160 百济神州均有数据

## Goals / Non-Goals

**Goals**：港股单独可出报告；准则与币种真实；映射可维护、可测试；A 股路径零变化。

**Non-Goals**：PDF；长尾覆盖保证；港股专属评分规则；汇率换算。

## Decisions

### D1. 取数走 Rust，和 A 股一致

datacenter 同样没有 CORS 头，浏览器拿不到，必须经 Rust。新增 `fetch_hk_statements(hk_code)`，内部对三个报表各取足页数（约 6 年 × 45 科目 ≈ 300 行，需 2 页），按 `REPORT_TYPE` 过滤年报后返回原始行。

### D2. 长表透视按报告期分组

```
原始行 (code, name, amount, report_date)
        |
        v  按 report_date 分桶
        |
        v  每个桶内：code -> amount
   {2025-12-31: {004005002: 212488547000, ...}, ...}
```

透视结果再走 `hk-map.ts` 映射到字段 id。映射以 `STD_ITEM_CODE` 为主键——名称会变（「销售成本」/「营业成本」），代码更稳；名称匹配只作为兜底并记录。

### D3. 类型放宽与影响面

```ts
accountingStandard: 'CAS' | 'IFRS'
currency: 'CNY' | 'HKD'
CompanyRef.aCode?: string     // 纯港股没有 A 股代码
```

影响面：
- `validateFactBase` 的校验规则要接受新取值；
- 评分层不读准则与币种，只读比率，因此不受影响；
- 报告页已有「估值按 H 股价格」提示，币种展示沿用。

### D4. 财年按数据源给的字段走

不解析日期推断财年，直接用 `FISCAL_YEAR` 与 `REPORT_DATE`；期间标识用 `2025A` 这类「财年 + A」。阿里的 3 月财年因此不会错位。

### D5. 先探针，再写映射

映射表必须由实测得出，不能凭常识硬写。原因：港股科目名与 A 股差异大（「销售成本」「经营溢利」「除税前溢利」），且不同行业科目不同（银行、保险、地产）。

探针要回答三个问题并落成文档：
1. 5 年历史是否可得（翻页后）；
2. 评分依赖的关键科目（营收、成本、净利、总资产、总负债、权益、商誉、研发、经营现金流、资本开支）是否存在；
3. 缺失时是「没有这个科目」还是「接口不返回」。

### D6. 运行路径

搜索到只有港股代码的公司 → `fetch_hk_statements` + 港股行情 → `buildFactBase(accountingStandard='IFRS')` → 评分 → 报告。不再提示「暂不支持」。

## Risks

- [非官方接口变动] → Rust 侧结构化错误；映射表集中，字段改名影响可控。
- [科目差异导致误映射] → 以代码为主、名称为辅，未识别科目忽略并记录；用两只标的做人工核对。
- [财年差异影响 CAGR] → 期间按财年组织，CAGR 用年份差而非期数差（现有实现已如此）。
- [港股季报为自愿披露，序列不齐] → 只用年报，天然规整。
- [类型放宽导致下游误用] → 构造处显式赋值；校验器覆盖新取值。
