# Tasks

- [x] 1.1 实现 `src/core/llm/credentials.ts`：读取、保存、清除、脱敏；验证：类型检查通过，存取值往返一致。
- [x] 1.2 实现 `src/core/llm/debate.ts`：浏览器端调用模型，复用 `buildDebatePrompt` 与 `parseDebateResponse`；验证：与脚本版共用同一解析逻辑。
- [x] 2.1 设置页新增「模型凭据」：地址、模型、key，支持保存、测试连接、清除；移动端只读。验证：类型检查与组件测试通过。
- [x] 2.2 报告页新增「用我的 key 生成辩论」，生成后写入本机并即时显示，可清除。验证：组件挂载与交互无报错。
- [x] 3.1 事实与行情按需懒加载（`src/data/local.ts`）；验证：构建产物拆出独立 chunk。
- [x] 3.2 合并逻辑：构建期辩论与本机生成辩论按 `divergenceId|speakerId|stance` 去重，本地优先；验证：组件测试覆盖。
- [x] 4.1 用真实 key 在 App 内端到端跑一只标的，确认凭据保存、生成、刷新后留存、清除四项行为；验证：用户实测通过。
- [x] 4.2 更新 README，说明凭据保存位置、外发边界与清除方式；验证：文档与实现一致。
- [x] 4.3 `pnpm check` 与 `pnpm test` 通过。
