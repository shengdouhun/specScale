# Tasks

## 1. 行情快照

- [x] 1.1 在 `src/core/market/types.ts` 定义 `MarketSnapshot`（hkCode、aCode、price、marketCap、pe、pb、currency、asOf、source）；验证：`pnpm check` 通过，且文件不 import Vue/DOM。
- [x] 1.2 实现 `scripts/market/fetch.ts` 与 `pnpm market:fetch`，抓取 H 股行情（`secid=116.<hkCode>`）并写 `data/market/<hkCode>.json`；验证：对 00914 实跑一次，文件含价格、市值、PB。
- [x] 1.3 全量抓取 24 只标的；验证：`data/market/` 下有 24 份快照，失败标的写入 `_failures.json` 且命令非零退出。
- [x] 1.4 为行情快照写离线单测（fixture）：字段齐全、币种为 HKD、缺失字段为 null；验证：断网运行 `pnpm test` 通过且测试内无 `fetch`。

## 2. 老师配置

- [x] 2.1 在 `src/core/scorecard/types.ts` 定义 `Rule`、`Band`、`VetoRule`、`TeacherConfig`、`Sector`；验证：类型覆盖 design.md 的 D2/D5/D8，`pnpm check` 通过。
- [x] 2.2 在 `src/core/scorecard/teachers/` 写三位老师配置与注册表；验证：三位老师的维度权重各自求和为 1。
- [x] 2.3 补配置校验单测：权重和为 1、规则引用的字段 id 都在 `FACT_SPECS` 中、否决规则的依据字段存在；验证：故意把某权重改成 0.9 时用例失败。

## 3. 聚合与分档

- [x] 3.1 实现聚合函数 `latest`、`average`、`cagr`、`stdev`，输入为 FactSeries；验证：用构造序列手算比对，误差小于 1e-6。
- [x] 3.2 实现分档求值（`upTo` 升序、`atLeast` 降序），返回 0–100 的规则分；验证：覆盖边界值（等于阈值）与超出范围的用例。

## 4. 维度与结论

- [x] 4.1 实现维度分：仅对可用规则加权平均，维度可信度取所用字段最小值；验证：不可用规则不参与分母，可信度等于最小值。
- [x] 4.2 实现综合分与结论：否决优先、可用权重低于 0.6 判 `insufficient-data`、价格维度必须可用、否则按阈值给 pass/watch/reject；验证：四条路径各有用例。
- [x] 4.3 补确定性测试：同一输入运行两次，结果逐字节一致；验证：`expect(serialize(a)).toBe(serialize(b))` 通过。

## 5. 行业分支

- [x] 5.1 实现行业映射（银行/保险/证券 → financial，其余 general）与规则跳过；验证：映射单测覆盖 6 个行业名。
- [x] 5.2 用真实快照验证银行股：毛利率与流动比率规则被跳过，且不因跳过产生 0 分；验证：银行标的的 `moat` 维度只由 ROE 类规则构成。

## 6. 评分流水线

- [x] 6.1 实现 `scripts/score/build.ts` 与 `pnpm score:build`：读 `data/facts` 与 `data/market`，写 `data/scores/<aCode>.json`；验证：对 600585 实跑，输出含三位老师的 `masters` 与 `scorecards`。
- [x] 6.2 全量构建 24 只；验证：每份评分文件通过 `ReportDocument` 对应类型的结构校验，金融企业出现预期的 `insufficient-data` 或低覆盖。
- [x] 6.3 人工抽检两只（一只 general、一只 financial），核对维度分是否与原始数据方向一致，结论写入 `docs/scorecard-verify.md`；验证：记录里每个维度都有"输入指标 / 规则 / 得分 / 是否合理"四列。
- [x] 6.4 补重放测试：同一快照连续构建两次，评分文件逐字节一致；验证：测试通过且不访问网络。

## 7. 收尾

- [x] 7.1 在 `README.md` 增加「评分引擎」一节，说明两位老师可扩展、两条命令与输出位置；验证：照文档执行 `pnpm market:fetch` 与 `pnpm score:build` 都能成功。
- [x] 7.2 运行 `pnpm check` 与 `pnpm test`；验证：两条命令均以零退出码结束，无跳过用例。

## Workflow follow-up

- 全部完成后归档 `scorecard-engine`，主规格新建 `market-quote` 与 `scorecard-engine` 两份。
- 归档后开 `value-report`，把评分拼成 `ReportDocument` 并接入报告页。
