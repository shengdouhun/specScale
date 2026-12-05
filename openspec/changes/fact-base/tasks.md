# Tasks

## 1. Fact Base 契约

- [x] 1.1 在 `src/core/facts/types.ts` 定义 `Unit`、`FactPoint`、`FactSeries`、`FactBase`，字段与 `design.md - D4` 一致；验证：`pnpm check` 通过，且该文件不 import 任何 Vue/DOM 模块。
- [x] 1.2 在 `src/core/facts/ids.ts` 建立字段 id 常量与中文名（`bs.*`、`is.*`、`cf.*`、`mk.*`）；验证：常量值全部符合 `^[a-z]{2}\.[a-z_]+$`，单测覆盖。
- [x] 1.3 在 `src/core/facts/confidence.ts` 实现可信度规则（年报 0.95、未审计 0.8、派生取 min、缺失 0）；验证：单测覆盖四种情形且边界值在 0 到 1 之间。
- [x] 1.4 在 `src/core/facts/validate.ts` 实现完整性校验（缺失率、单位一致、可信度区间、period 升序）；验证：喂入含缺失与越界可信度的样本时返回具体错误项。

## 2. A+H 标的池

- [x] 2.1 创建 `data/universe.json`，收录约 20 只 A+H 双重上市标的，每条含 `hkCode`、`aCode`、`name`、`industry`；验证：JSON 可解析，`hkCode` 为 5 位、`aCode` 为 6 位。
- [x] 2.2 为标的池补单测：字段齐全、代码格式、无重复；验证：`pnpm test` 通过，且故意重复一条时用例失败。

## 3. 抓取与规范化

- [x] 3.1 实现 `scripts/facts/adapters/eastmoney.ts`，抓取资产负债表、利润表、现金流量表与主要指标四个报表；验证：对 601318 实跑一次，四个接口都返回非空行。
- [x] 3.2 实现 `scripts/facts/normalize.ts`，把上游字段映射为字段 id 并统一单位（元、百分比、倍数）；验证：用固定 fixture 断言至少 15 个字段映射正确。
- [x] 3.3 实现 `scripts/facts/snapshot.ts` 的确定性序列化（字段字典序、期间升序、数字保留 4 位去尾零）；验证：同一输入序列化两次得到逐字节相同的字符串。
- [x] 3.4 为 adapter 与 normalize 写离线单测，使用保存的响应 fixture；验证：断网执行 `pnpm test` 全部通过，且测试中不出现 `fetch` 调用。

## 4. 派生指标

- [x] 4.1 在 `src/core/facts/derive.ts` 实现 6 个派生指标（ROE、ROIC、毛利率、资产负债率、商誉/净资产、研发/营收），公式与依赖按 `design.md - D6`；验证：用构造数据手算比对，误差小于 1e-6。
- [x] 4.2 为派生逻辑补单测：可信度等于依赖最小值、任一依赖为 `null` 时结果为 `null` 且可信度 0；验证：两条用例分别通过。

## 5. 抓取端到端

- [x] 5.1 实现 `scripts/facts/fetch.ts` 与 `pnpm facts:fetch`：串行抓取、请求间隔、单标的失败隔离并写日志；验证：故意把一只标的的 aCode 改错，命令以非零退出但其余标的照常落盘。
- [x] 5.2 实跑全量标的池，产出 `data/facts/<aCode>.json`；验证：20 只标的都有快照，且 `missing` 字段非空时能看到具体字段名。
- [x] 5.3 抽检两只标的，把关键字段与另外两个报表族交叉核对（年报原文核对因本机缺少 PDF 工具留待后续），结论写入 `docs/fact-base-verify.md`；验证：抽检记录里每个字段都有三列口径与一致性结论。
- [x] 5.4 补离线重放测试：读取同一快照两次，比较 `facts` 与 `periods`；验证：两次结果完全一致，且测试在断网下通过。

## 6. 校验命令与文档

- [x] 6.1 实现 `pnpm facts:check`：离线校验全部快照的 schema、缺失率与可信度区间；验证：删掉某快照中的一个字段后命令报错，恢复后通过。
- [x] 6.2 在 `README.md` 增加「事实底座」一节，说明 `facts:fetch` 需要网络、`facts:check` 不需要、快照存放位置；验证：照文档执行两条命令都能成功。
- [x] 6.3 运行 `pnpm check` 与 `pnpm test`；验证：两条命令均以零退出码结束，无跳过用例。

## Workflow follow-up

- 全部任务完成后归档 `fact-base`，主规格新建 `openspec/specs/fact-base/spec.md`。
- 归档后开 `scorecard-engine`，把三位老师的数据契约建立在本次的字段 id 上。
