# Tasks

- [x] 1.1 Rust 新增 `fetch_company`：调用 `RPT_F10_BASIC_ORGINFO`，返回名称与 `INDUSTRYCSRC1`；验证：`cargo build` 通过，命令注册到 `invoke_handler`。
- [x] 1.2 `src/data/remote.ts` 新增 `fetchCompany`；验证：类型检查通过。
- [x] 2.1 `runtimeReport.generate` 并行获取公司信息，行业优先用传入值，其次公司信息，最后「未知」；验证：单测覆盖成功与失败两条路径。
- [x] 2.2 `sectorOf` 改为关键词匹配，兼容证监会口径；验证：单测覆盖「金融业-货币金融服务」「制造业-…」「未知」三类输入。
- [x] 3.1 补测试：运行时生成会带上行业；公司信息失败时仍能生成；验证：`pnpm test` 107 个通过。
- [x] 3.2 `pnpm check` 与 `cargo build` 通过；重新打包桌面端；验证：构建成功，应用可启动。
