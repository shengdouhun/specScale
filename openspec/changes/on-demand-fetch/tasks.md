# Tasks

- [x] 1.1 验证搜索接口：确认能否用公开参数按中文名返回 A/H 代码；验证：用「中国平安」实跑一次，拿到 `601318` 与 `02318`（沪A 市场号 1、港股 116，可据此过滤期货与 -R 噪音）。
- [x] 1.2 Rust 侧新增 `reqwest` 与 `commands.rs`，实现 `fetch_statements` 与 `fetch_market`；验证：`cargo build` 通过，命令已注册到 `invoke_handler`。
- [x] 1.3 实现 `search_stock` 命令；验证：`cargo build` 通过，候选按类型过滤，A/H 市场标注正确。
- [x] 2.1 把 `normalize` 核心逻辑从 `scripts/facts/` 移到 `src/core/facts/`，构建脚本改为 import；验证：fixture 单测通过、`pnpm facts:check` 24 份快照全部通过（未重新抓取，避免 `fetchedAt` 造成假差异）。
- [x] 2.2 新增 `src/data/remote.ts` 封装三个 invoke 调用与错误映射；验证：类型检查通过，`isDesktop()` 为假时搜索返回空数组、取数抛出"仅在桌面端可用"。
- [x] 2.3 新增 `src/stores/runtimeReport.ts`：现场生成、缓存、清除；验证：单测覆盖生成、写入 localStorage、清除后同步删除。
- [ ] 3.1 工作台搜索支持"本地未命中 → 在线获取"：显示候选、确认后生成；验证：输入池外公司名能看到候选与生成按钮。
- [ ] 3.2 报告页优先读临时报告，其次读打包快照；验证：现场生成的代码可打开报告并显示五个区块。
- [ ] 3.3 PWA 下隐藏在线入口并说明原因；验证：浏览器构建中入口不可见。
- [ ] 4.1 端到端：在桌面端输入一只池外 A+H 公司，生成报告并核对关键字段与年报一致；验证：结论写入 `docs/remote-fetch-verify.md`（数据通路已验证，界面操作待人工完成）。
- [x] 4.2 验证临时报告不污染仓库：生成前后 `git status` 无变化；验证：store 只写 localStorage，代码中无 `data/**` 写入路径，单测覆盖生成与清除，见 `docs/remote-fetch-verify.md`。
- [ ] 4.3 `pnpm check`、`pnpm test`、`cargo build` 全部通过；验证：三条命令零退出码。

## Workflow follow-up

- 完成后归档 `on-demand-fetch`，主规格新增 `remote-fetch`。
- 搜索接口若不可用，1.1 结论要回写进 design 的风险项，并退化为只支持代码输入。
