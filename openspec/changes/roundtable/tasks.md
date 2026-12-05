# Tasks

## 1. 模型配置

- [x] 1.1 实现 `src/core/roundtable/config.ts`：从环境变量读取 `LLM_BASE_URL`、`LLM_MODEL`、`LLM_API_KEY`，任一缺失即视为未配置；验证：三个变量齐全时返回配置，缺一个时返回未配置。
- [x] 1.2 为配置解析补单测（不读取真实环境）；验证：`pnpm test` 通过，且测试不发起网络请求。

## 2. 辩论生成核心

- [x] 2.1 实现 `src/core/roundtable/prompt.ts`：把分歧点与相关字段构造成精简上下文与系统提示（含裁判的三个追问）；验证：同一分歧点两次构造出的提示完全一致。
- [x] 2.2 实现 `src/core/roundtable/parse.ts`：解析模型返回的 JSON，校验 `speakerId` 与 `factRefs` 白名单，丢弃非法条目；验证：单测覆盖"字段不存在""发言者不在议题内""返回非 JSON"三种情形。
- [x] 2.3 实现 `src/core/roundtable/merge.ts`：把校验后的三条发言合并成 `DebateEntry[]`，`divergenceId` 与报告中的分歧点对应；验证：合并结果满足 `DebateEntry` 类型且 `factRefs` 非空。

## 3. 调用与流水线

- [x] 3.1 实现 OpenAI 兼容的调用适配器（`fetch` + 超时 + 错误信息），不绑定厂商；验证：用本地桩服务返回固定 JSON，适配器能正确解析。
- [x] 3.2 实现 `scripts/debate/build.ts` 与 `pnpm debate:build`：读报告、逐议题生成、写回 `debate` 字段；验证：无凭据时打印提示、退出码 0、报告文件不变。
- [x] 3.3 单只标的失败隔离：调用失败时保持原报告并汇总失败数；验证：桩服务对一只标的返回 500，其余标的正常写入。

## 4. 报告页

- [x] 4.1 报告页对没有 `factRefs` 的发言显示警示（红色标记）；验证：组件测试断言无证据发言带警示类名。
- [x] 4.2 有辩论时三个议题按分歧点顺序展示，裁判发言有独立样式；验证：组件测试断言 `referee` 样式与顺序。

## 5. 验收

- [x] 5.1 用真实凭据对至少两只标的运行 `pnpm debate:build`，人工检查每条发言是否引用了正确字段；验证：把结论写入 `docs/roundtable-verify.md`。**依赖用户提供 LLM 凭据。**
- [x] 5.2 在 `README.md` 增加「圆桌辩论」一节，说明三个环境变量与降级行为；验证：照文档在不配凭据的情况下执行，行为与文档一致。
- [x] 5.3 运行 `pnpm check` 与 `pnpm test`；验证：两条命令以零退出码结束，无跳过用例。

## Workflow follow-up

- 全部完成后归档 `roundtable`，主规格新增 `roundtable`。
- 之后可选：Windows 打包与 CI、报告列表页。
