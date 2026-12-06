# Tasks

- [ ] 1.1 放宽 `MarketSnapshot`：`hkCode` 可选、`currency` 支持 `HKD | CNY`；同步修正构造处（`scripts/market/fetch.ts`、`src/data/remote.ts`）；验证：`pnpm check` 通过，24 份港股快照仍通过校验。
- [ ] 1.2 Rust 新增 `fetch_a_market`：按代码前缀决定 `secid`，返回价格/市值/PE/PB，币种 CNY；验证：`cargo build` 通过，命令注册到 `invoke_handler`。
- [ ] 2.1 `src/data/remote.ts` 新增 `fetchAMarket`，返回不含 `hkCode` 的快照；验证：类型检查通过。
- [ ] 2.2 `runtimeReport.generate` 支持只有 A 股代码的标的：无 `hkCode` 时取 A 股行情，报告标识用 A 股代码；验证：单测覆盖 A-only 生成。
- [ ] 2.3 工作台配对放宽：A+H 仍用港股标识，A 股单独一条也可生成；验证：候选列表里出现纯 A 股条目。
- [ ] 3.1 补测试：A 股快照不带 `hkCode`、币种为 CNY；A-only 生成的报告标识为 A 股代码；验证：`pnpm test` 通过。
- [x] 3.2 真实数据验证「贵州茅台」：三张报表可得、A 股行情可得；验证：记录写入 `docs/a-share-verify.md`（含 push2 被拒、改用腾讯的过程）。
- [x] 3.3 `pnpm check`、`pnpm test`、`cargo build` 全部通过；重新打包桌面端并由用户在 App 内确认「贵州茅台」能出报告。
