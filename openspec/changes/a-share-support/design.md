# Design

## Context

见 `proposal.md - Why`。现有 `MarketSnapshot` 把港股写死在类型里：`hkCode: string` 必填、`currency: 'HKD'`。这挡住了纯 A 股。

## Decisions

### D1. 放宽行情模型，但保留来源可辨识

```ts
export interface MarketSnapshot {
  hkCode?: string          // 只有港股有
  aCode: string
  price / marketCap / pe / pb
  currency: 'HKD' | 'CNY'
  asOf: string
  source: string
}
```

`hkCode` 变可选，`currency` 变联合类型。构造处必须显式决定来源，不能把 A 股代码塞进 `hkCode`——那会让"这是哪边的价格"变得不可判断。

### D2. A 股行情走东财 push2

`secid` 规则：沪市（6 开头）前缀 `1`，深市前缀 `0`，形如 `1.600519`。返回字段与港股一致：`f43` 价格、`f116` 总市值、`f162` PE、`f167` PB，前两者需除以 100。

Rust 侧发请求，不受 CORS 限制；复用已有的 `reqwest` 与错误处理。

### D3. 配对策略：优先 A+H，其次 A 股单独

搜索结果按公司名分组：

| 情况 | 处理 |
| --- | --- |
| 同时有 A 与 H | 用港股代码做标识，走原有路径 |
| 只有 A 股 | 用 A 股代码做标识，取 A 股行情 |
| 只有港股 | 用港股代码，取港股行情 |

这样「宁德时代」和「贵州茅台」都能用，且已有 24 只行为不变。

### D4. 报告标识语义

`ReportDocument.ticker` 与路由参数一致：有港股用 5 位港股代码，否则用 6 位 A 股代码。运行时 store 以 `ticker` 为键，两条路径互不覆盖。

## Risks

- [可选字段让类型变松] → 构造处显式判来源；增加测试断言 A 股快照不含 `hkCode`、港股快照不含 `CNY`。
- [A 股行业未知] → 仍按一般企业评分，金融股可能误判；已在 proposal 中列为不做的部分。
- [估值口径差异] → A 股与 H 股同公司估值不同，用户看到的是自己选的那一边的价格，符合预期。
