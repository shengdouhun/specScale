# Design

## Context

见 `proposal.md - Why`。当前仓库只有 OpenSpec 骨架，没有任何应用代码，因此本设计不受存量结构约束，只需为后续四个变更（`fact-base`、`scorecard-engine`、`value-report`、`roundtable`）留出清晰的接缝。

两个约束来自项目本身：

- `openspec/config.yaml` 要求每个变更写明可执行验收，不接受「看起来对了」。
- 已确认的架构原则：**计算归计算，叙述归叙述**。评分与估值必须由确定性代码产出，未来的 LLM 只消费结构化结果。这条原则在本变更里就体现为目录边界与数据契约。

## Goals / Non-Goals

**Goals:**

- 三端（Windows、macOS、手机浏览器）用同一套代码启动，桌面可产出安装包，手机可安装为 PWA 并离线打开外壳。
- 用一份显式的报告数据契约（TypeScript 类型 + 演示数据）把报告页的五个区块渲染出来，让 C2~C4 只需要替换数据来源，不需要重做 UI。
- 把「确定性计算」与「界面」的边界在目录结构上固定下来。

**Non-Goals:**

- 不引入真实数据源、不建后端、不做持久化（除主题偏好）。
- 不引入图表库。热力图在 C1 用 CSS Grid 实现，等 `value-report` 需要真正的可视化时再评估 ECharts。
- 不做移动端独立构建或独立路由。三端共用同一份产物。
- 不做账号、同步、自动更新。

## Decisions

### D1. 前端用 Vue 3 + TypeScript，单应用仓库，不建 monorepo

Vue 3（`<script setup>`）+ Vite + Pinia + vue-router。仓库为单应用，根目录即 Vite 工程，`src-tauri/` 并列。

- 拒绝 monorepo：当前只有一个应用、一个开发者，workspace 只会增加构建与依赖管理的摩擦。等确实出现第二个消费方（如 CLI 或服务端）再拆。
- 拒绝 React：团队不熟悉；且 ECharts 的 Vue 封装生态对后续金融图表更顺手。此项已与用户确认。
- 路由使用 history 模式。Tauri 与 PWA 都支持；静态托管需要 fallback 到 `index.html`。

### D2. 目录结构固定「纯计算层」与「界面层」的边界

```
src/
  core/        纯 TypeScript，禁止 import Vue / DOM / 路由。未来的评分与估值引擎放这里
  types/       跨层共享的类型，报告数据契约在 report.ts
  mocks/       演示数据，形状必须与 types 完全一致
  router/      路由表
  stores/      Pinia store（主题、当前报告）
  views/       页面级组件：workbench / report / settings / not-found
  components/  区块级组件：结论摘要、评分卡、热力图、辩论纪要、待验证假设
  styles/      设计令牌与主题变量
src-tauri/     Rust 壳，保持最小
```

`core/` 的纯净性在 C1 只靠约定，到 `fact-base` 引入第一个真实计算时再加 lint 规则强制。

### D3. 桌面用 Tauri 2，Rust 侧保持「薄壳」

- 拒绝 Electron：同等功能下包体约 100MB 起、常驻内存高，而本产品不需要 Node 运行时能力。
- Rust 侧本变更不写任何自定义 command，只保留默认窗口与最小权限集合。文件读写、SQLite 等能力等到真正需要时再逐个开启权限，避免一次性放开。
- 构建目标：macOS 产出 `dmg` / `app`。Windows 的 `msi` / `nsis` 保留在配置里，但本变更不验证，留待后续变更补齐。
- **Tauri 不支持交叉编译**：Windows 安装包必须在 Windows 环境（本机虚拟机或 CI runner）上产出，因此它的验收也必须在那边完成。

### D4. 手机端先做 PWA，不做 Capacitor / Flutter

- 同一份 Vite 产物加 `vite-plugin-pwa`（`registerType: 'autoUpdate'`，预缓存应用外壳）。
- 拒绝现在就上 Capacitor：C1 的移动端需求只是「能装、能看」。引入原生容器会带来签名、商店审核、双份构建的问题，而这些在需求验证前都是负债。
- 已知限制：iOS Safari 只能通过「添加到主屏幕」安装，不支持推送。验收只承诺「可安装 + 离线打开」，不承诺推送。

### D5. 三端共用路由，用断点切换布局，而不是两套界面

- 断点取 `768px`。低于断点时进入只读布局：编辑控件由布局层统一隐藏（一个 `readonly` 标志 + `v-if`），不是每个组件各写一遍。
- 拒绝为移动端单独建路由或单独构建：维护两套界面的成本远大于响应式改造，而且两边会迅速分叉。

### D6. 主题：CSS 变量 + `data-theme`，三态偏好

- `system | light | dark` 三态，`system` 时跟随 `prefers-color-scheme`。
- 存 `localStorage`。为避免首屏闪烁，在 `index.html` 中内联一小段脚本，在应用挂载前就设好 `data-theme`。
- 拒绝引入 UI 组件库的主题系统：C1 只有外壳，组件库的收益要到表格和表单才出现，届时再选（候选 Naive UI / Element Plus）。

### D7. 报告数据契约定为 `ReportDocument`

这是本变更最重要的产出。类型定义在 `src/types/report.ts`，演示数据在 `src/mocks/`，形状必须完全一致。契约要点：

```ts
type Verdict = 'pass' | 'watch' | 'reject' | 'insufficient-data'

interface ReportDocument {
  schemaVersion: 1
  ticker: string
  companyName: string
  asOf: string                    // ISO date，数据截止日
  conclusion: {
    summary: string
    masters: { masterId: string; verdict: Verdict; oneLiner: string }[]
  }
  scorecards: {
    masterId: string
    dimensions: {
      dimensionId: string
      score: number               // 0-100
      confidence: number          // 0-1，字段可信度聚合
      factRefs: string[]          // 证据链：指向 Fact Base 字段 id
    }[]
    vetoes: { ruleId: string; triggered: boolean; factRef?: string }[]
  }[]
  divergence: {
    dimensionId: string
    spread: number
    masterScores: { masterId: string; score: number }[]
  }[]
  debate: {
    divergenceId: string
    speakerId: string             // 老师 id，或 'referee' 证据裁判
    stance: 'challenge' | 'response' | 'arbitrate'
    text: string
    factRefs: string[]
  }[]
  hypotheses: { id: string; question: string; whyItMatters: string }[]
}
```

三个刻意的设计：

- `Verdict` 里保留 `insufficient-data`。老师在数据可信度不足时拒绝下结论，是产品原则，从第一版就该在类型上留位。
- 每个分数带 `factRefs`，每个论点也带 `factRefs`。C5 的「无证据陈述标红」因此是类型层面可判定的，不需要靠 prompt 约束。
- `schemaVersion` 显式存在，未来契约演进时有迁移依据。

### D8. 验收命令收敛为两条

- `pnpm check`：`vue-tsc --noEmit && vite build`，任一失败返回非零。
- `pnpm build:desktop`：调用 Tauri 构建当前平台安装包。

三端启动与离线属于人工验证项，在 `tasks.md` 里写成可复现的检查步骤（含具体操作与预期现象），而不是「打开看看」。

## Risks / Trade-offs

- [Windows 包无法在 macOS 上产出] → 本变更只交付 macOS 产物；Windows 的打包与验收留到后续变更，届时用 Windows runner 或 Windows 机器。
- [Tauri 2 迭代快，配置格式可能变动] → 锁定 minor 版本，升级作为独立任务。
- [iOS Safari 的 PWA 能力有限] → 明确不承诺推送与后台同步，验收只覆盖安装与离线。
- [演示数据与未来真实数据形状漂移] → 契约集中在 `types/report.ts`，C2 接入时必须复用该类型；形状变化要改类型而不是在组件里做兼容。
- [C1 没有真实功能，容易做成「漂亮的空壳」] → 五个区块必须由真实数据驱动渲染，缺数据走空状态分支。空壳也要是「有契约的空壳」。
- [首屏主题闪烁] → `index.html` 内联脚本先设 `data-theme`，再挂载应用。

## Migration Plan

绿地变更，无迁移。回滚方式：删除本变更引入的工程文件与依赖即可，不影响任何既有代码或数据。

## Open Questions

- 应用正式名称与图标：C1 暂用 `specScale` 文字标识与占位图标，等品牌确定后单独替换。
- Windows 安装包是否购买代码签名证书：不装会影响 SmartScreen 提示，但不影响 C1 验收，可延后决定。
