# Tasks

## 1. 工程初始化

- [x] 1.1 用 Vite 初始化 Vue 3 + TypeScript 工程，开启 `strict` 与 `noUncheckedIndexedAccess`；验证：`pnpm install` 成功，`pnpm dev` 能在浏览器打开默认页且控制台无报错。
- [x] 1.2 接入 `vue-router` 与 `pinia` 并在入口注册；验证：临时页面能读到 store 状态，`pnpm check` 通过。
- [x] 1.3 配置 `pnpm check` 为 `vue-tsc --noEmit && vite build`；验证：故意写一个类型错误时命令以非零退出码结束并指出文件与行号，改回后恢复为零。
- [x] 1.4 在 `README.md` 增加开发章节，列出安装、开发、检查、测试、桌面构建五条命令；验证：在干净目录里照文档逐条执行，每条都能成功（桌面构建命令待 8.2）。

## 2. 路由与应用外壳

- [x] 2.1 建立 `workbench`（`/`）、`report`（`/report/:ticker`）、`settings`（`/settings`）三条路由与 `not-found` 兜底页；验证：直接访问 `/report/DEMO` 能渲染报告页，访问 `/nope` 显示未找到页并有返回工作台的入口。
- [x] 2.2 实现导航（宽屏侧栏、窄屏底部导航），当前路由对应的条目处于选中态；验证：在三条路由间切换时选中态随之变化，刷新页面后选中态正确。

## 3. 设计令牌与主题

- [x] 3.1 在 `src/styles/` 定义颜色、字号、间距令牌，并给出 `light` / `dark` 两套 CSS 变量；验证：手动切换根节点 `data-theme` 时页面底色与文字色随之变化。
- [x] 3.2 实现 `system | light | dark` 三态主题偏好，写入 `localStorage`，并在 `index.html` 内联脚本中于挂载前设定 `data-theme`；验证：系统为深色且未手动选择时首屏不出现浅色闪白，手动切换为浅色后刷新仍为浅色。

## 4. 报告数据契约

- [x] 4.1 在 `src/types/report.ts` 定义 `ReportDocument`、`Verdict`、`MasterScorecard`、`DivergencePoint`、`DebateEntry`、`Hypothesis`，字段与 `design.md - D7` 一致；验证：`pnpm check` 通过，且 `Verdict` 包含 `insufficient-data`。
- [x] 4.2 在 `src/mocks/` 编写一份覆盖五个区块的演示报告，并用 `ReportDocument` 标注；验证：`pnpm check` 通过，且故意改错字段类型时类型检查失败。
- [x] 4.3 为契约补 Vitest 用例：断言演示数据含三名老师、至少一个分歧点、每条辩论带非空 `factRefs`；验证：`pnpm test` 全绿，且故意删掉一条 `factRefs` 时用例失败。

## 5. 报告页五个区块

- [x] 5.1 实现结论摘要与评分卡两个区块，评分卡按老师并排展示维度分与 `confidence`；验证：页面数字与 `src/mocks/` 中的数据逐项一致。
- [x] 5.2 用 CSS Grid 实现分歧热力图，颜色深浅随 `spread` 变化，不引入图表库；验证：把 mock 中某维度 `spread` 改为 0 与 60，色块深浅肉眼可辨且不报错。
- [x] 5.3 实现辩论纪要与待验证假设两个区块，辩论按 `stance` 与 `speakerId` 展示；验证：`referee` 的发言有独立样式，`challenge` 与 `response` 可区分。
- [x] 5.4 为五个区块实现空状态分支；验证：从 mock 中移除 `debate` 与 `hypotheses` 后，这两个区块显示空状态说明，其余三个正常渲染，控制台无报错。
- [x] 5.5 用 `@vue/test-utils` 为报告页补两条组件测试：完整数据渲染五区块、缺失数据渲染空状态；验证：`pnpm test` 通过，且删除空状态分支时第二条用例失败。

## 6. 响应式与移动端只读

- [x] 6.1 以 `768px` 为断点实现布局切换：宽屏为侧栏，窄屏为底部导航；验证：视口设为 375px 时导航移到下方且不出现横向滚动条。
- [x] 6.2 在布局层引入 `readonly` 标志，窄屏下统一隐藏编辑与写入控件；验证：375px 下报告页与设置页均无可编辑控件，组件测试断言该行为。

## 7. PWA

- [x] 7.1 接入 `vite-plugin-pwa`，配置 manifest（名称、主题色、图标）与外壳预缓存；验证：`pnpm build` 后 `dist/` 中存在 manifest 与 service worker 文件，Lighthouse 的 PWA 安装项可判定。
- [x] 7.2 在手机或浏览器 DevTools 中完成安装与断网验证；验证：安装后断网打开应用，外壳与导航正常显示，不出现白屏或网络错误页；把操作步骤与结果记入 `docs/pwa-verify.md`。

## 8. 桌面壳（Tauri 2）

- [x] 8.1 初始化 `src-tauri/`，指向 `dist/`，只声明窗口所需的最小权限，不写自定义 command；验证：`pnpm tauri dev` 能打开桌面窗口。**已验证：Rust 1.96 从阿里云镜像装入工作区后，release 构建产出的 `specScale.app` 可启动，窗口 1280x860、`onscreen=1`，`on_page_load` 打印 `tauri://localhost/`，临时探针收到工作台标题「把一家公司，交给几位老师」。**
- [x] 8.2 在 macOS 上产出安装包；验证：生成 `dmg` 或 `app`，安装后启动进入工作台。**已验证：`specScale.app` 4.44 MiB 与 `specScale_0.1.0_x64.dmg` 1.88 MiB 均产出，dmg 挂载后含 .app 与 Applications 链接，CRC 通过；dmg 打包需要磁盘映像挂载权限，受限沙箱下会失败。**
- [x] 8.3 确认 Windows 打包不在本次范围：`README.md` 注明 Tauri 不支持交叉编译、Windows 产物需在 Windows 环境或 CI 产出，Windows 安装包与启动验证留待后续变更；验证：README 与 `docs/desktop-verify.md` 都记录了这条边界。
- [x] 8.4 在 `README.md` 补充桌面构建说明与「Tauri 不支持交叉编译」的提示；验证：照文档在 macOS 上执行一次，产出安装包。

## 9. 集成验收

- [x] 9.1 按 `specs/app-shell/spec.md` 逐条走查两端：macOS 启动、手机安装与离线、三条路由直达、主题记忆、移动端只读；验证：每条记录实际结果，全部符合预期（浏览器与离线见 `docs/pwa-verify.md`，macOS 安装包与启动见 `docs/desktop-verify.md`）。
- [x] 9.2 运行 `pnpm check` 与 `pnpm test`；验证：两条命令均以零退出码结束，无跳过用例。

## Workflow follow-up

- 本变更的 26 个任务已全部完成，可归档。
- Windows 安装包与启动验证另开一个变更，在 Windows 环境或 CI runner 上完成。
- 归档后开下一个变更 `fact-base`，复用 `src/types/report.ts` 的契约，不新建并行类型。
