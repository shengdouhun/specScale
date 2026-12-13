# Tasks

## 1. 探针（先验证，再写映射）

- [x] 1.1 取 5 只不同市值港股，翻页取足年报期；验证：美团 `pageSize=500` 翻 4 页拿到 11 个年报期（2015–2025）。
- [x] 1.2 统计关键科目存在情况；验证：总资产/负债/权益/经营现金流/资本开支均确认代码；商誉在美团缺失；研发费用待确认（见 design.md 探针表）。
- [x] 1.3 把探针结论整理成 `docs/hk-f10-spike.md`（design.md 已记录要点，文档补充原始数据与未覆盖科目）；验证：文档中的结论都有接口原始数据支撑。

## 2. 类型与取数

- [x] 2.1 放宽 `FactBase` 类型：`accountingStandard` 支持 `IFRS`、`currency` 支持 `HKD`、`CompanyRef.aCode` 可选；同步修正 `validateFactBase`；验证：`pnpm check` 与现有 110 个测试通过。
- [x] 2.2 Rust 新增 `fetch_hk_statements(hk_code)`：`pageSize=500` 分页；资产负债表/利润表按 `REPORT_TYPE` 过滤，现金流量表按 12-31 日期过滤；科目名兼容 `ITEM_NAME` 与 `STD_ITEM_NAME`；验证：`cargo build` 通过，命令注册。
- [x] 2.3 `src/data/remote.ts` 新增 `fetchHkStatements`；验证：类型检查通过。

## 3. 透视与映射

- [x] 3.1 实现长表透视：按报告期分桶、按科目代码取值；验证：fixture 单测，期间与科目数量正确。
- [x] 3.2 依据探针结果实现 `hk-map.ts`，按报表分开维护科目代码；验证：单测断言关键科目映射正确，未识别科目被记录。
- [x] 3.4 确认研发费用科目：实测美团为 `004010010 研发费用`，已映射到 `is.rd_expense`；费雪规则在港股可用。
- [x] 3.3 组装 `FactBase`：准则 `IFRS`、币种取实际值、期间用财年；验证：单测断言准则与币种未被写成 CAS/CNY。

## 4. 运行路径与界面

- [x] 4.1 `runtimeReport.generate` 支持无 A 股代码的港股：走港股报表与港股行情；验证：单测覆盖 HK-only 生成。
- [x] 4.2 工作台取消「只有港股暂不支持」的提示，改为可生成；验证：搜索美团出现生成入口。
- [x] 4.3 端到端：在桌面端生成美团报告；验证：用户实际测试可出报告（数据核对见 `docs/hk-f10-spike.md` 的映射表）。

## 5. 收尾

- [x] 5.1 `pnpm check`、`pnpm test`、`cargo build` 全部通过；验证：三条命令零退出码。
- [x] 5.2 确认 A+H 标的的取数与评分未变；验证：重跑 score:build 与 report:build 后 `git status data/` 零差异。
