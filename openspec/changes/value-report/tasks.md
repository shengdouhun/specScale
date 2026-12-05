# Tasks

## 1. 报告组合核心

- [x] 1.1 在 `src/core/report/divergence.ts` 实现分歧检测：同一维度跨老师分差 ≥30 记为分歧，跳过没有分数的老师，不足两位不比较，按分差降序取前 3；验证：单测覆盖 2 位/3 位/1 位老师三种情形。
- [x] 1.2 在 `src/core/report/hypotheses.ts` 实现待验证假设：缺失字段最多 2 条 + 最弱维度 1 条，顺序稳定；验证：重复生成两次结果完全一致。
- [x] 1.3 在 `src/core/report/summary.ts` 实现摘要模板（含 `insufficient-data` 分支）；验证：同一输入两次生成文本相同。
- [x] 1.4 在 `src/core/report/compose.ts` 实现 `composeReport(facts, scores, market)`，产出 `ReportDocument`，`debate` 为空数组；验证：`pnpm check` 通过，输出结构满足 `ReportDocument` 类型。
- [x] 1.5 组合层单测：五部分齐全、分歧与评分卡自洽、假设非空；验证：`pnpm test` 通过。

## 2. 报告构建流水线

- [x] 2.1 实现 `scripts/report/build.ts` 与 `pnpm report:build`：读三份快照，缺任何一份即报错并指明；验证：故意移走一只标的的评分文件，命令以非零退出并说明缺的是评分。
- [x] 2.2 全量构建 24 只，产出 `data/reports/<hkCode>.json`；验证：24 份文件都存在，且每份通过 `ReportDocument` 结构检查。
- [x] 2.3 补重放测试：同一输入构建两次，报告文件逐字节一致；验证：`pnpm test` 中的重放用例通过且不访问网络。

## 3. 前端接入

- [x] 3.1 新增 `src/data/reports.ts`，用 `import.meta.glob` 加载全部报告并提供 `REPORT_INDEX` 与 `findReport`；验证：`pnpm check` 通过，索引条数为 24。
- [x] 3.2 改造 `ReportView`：改用 `findReport`，未知代码显示"暂无数据"并列出可用标的；验证：访问 `/report/00914` 显示真实公司，访问 `/report/XXXX` 显示提示。
- [x] 3.3 改造 `WorkbenchView`：把输入框换成标的列表，点击进入报告；导航"尽调报告"指向第一份报告；验证：列表可滚动、点击跳转正确、不再出现 DEMO。
- [x] 3.4 补组件测试：真实报告渲染五区块、未知标的路由提示；验证：`pnpm test` 通过，且删除未知标的提示时用例失败。

## 4. 验收与收尾

- [x] 4.1 在 `README.md` 增加「尽调报告」一节，写明构建顺序（facts → market → score → report）与离线说明；验证：照文档从零执行四条命令，全部成功。
- [x] 4.2 重新打包 macOS 应用并确认包含真实报告；验证：窗口打开、`on_page_load` 打印 `tauri://localhost/`、打包后的 JS 中含真实公司名（`海螺水泥`）、浏览器打开 `/report/00914` 显示真实评分。
- [x] 4.3 运行 `pnpm check` 与 `pnpm test`；验证：两条命令以零退出码结束，无跳过用例。

## Workflow follow-up

- 全部完成后归档 `value-report`，主规格新增 `value-report`。
- 之后开 `roundtable`，为 `debate` 字段补上真实辩论。
