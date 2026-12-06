# Design

## Context

提示所需的信息（行业、币种）已经存在于运行时证据里：`runtimeReport.getEvidence(ticker)` 返回 `{ facts, market }`。因此不需要改 `ReportDocument`。

## Decisions

### D1. 从证据派生，不改契约

```ts
const evidence = runtime.getEvidence(ticker)
industry = evidence?.facts.company.industry
currency = evidence?.market.currency
```

打包报告没有证据对象，函数自然返回空提示——这正好满足「快照报告不显示提示」。

### D2. 提示放在标题下方

一行小字，不打断五个区块的阅读顺序。行业提示优先于估值提示（前者影响结论可信度，后者只是口径说明）。

### D3. 措辞保守

「行业未知，按一般企业口径计算」而不是「数据可能不准」——说清楚发生了什么，而不是制造恐慌。

## Risks

- [提示过多干扰阅读] → 只在异常或口径不明确时出现；正常的一般企业不显示行业提示。
