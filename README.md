# specScale

以规范为尺，以证据权衡，对估值、风险、收益进行权衡。

## 现阶段

C1（变更 `app-shell`）：跨端应用外壳。同一套前端在 macOS 桌面与手机浏览器中运行，
桌面由 Tauri 2 承载，手机走 PWA。Windows 打包暂不推进——架构上已具备条件，但 Tauri 不能交叉编译，
需要在 Windows 环境里产出并验收。

**当前只有一只虚构的演示标的（`DEMO` / 示例控股），所有数字都是假的。**
数据接入、评分引擎、报告生成分别在后续变更 `fact-base`、`scorecard-engine`、`value-report`、`roundtable` 中完成。

## 环境要求

- Node.js >= 22
- pnpm 11
- 桌面构建额外需要：Rust stable，以及各平台原生工具链
  - macOS：Xcode Command Line Tools（`xcode-select --install`）
  - Windows：WebView2 运行时 + MSVC 生成工具

## 常用命令

| 命令 | 作用 |
| --- | --- |
| `pnpm install` | 安装依赖 |
| `pnpm dev` | 开发服务器，默认 <http://localhost:5173> |
| `pnpm check` | 类型检查 + 生产构建；任一环节失败即非零退出 |
| `pnpm test` | 单元与组件测试（Vitest + jsdom） |
| `pnpm build` | 只做生产构建，输出到 `dist/` |
| `pnpm preview` | 预览 `dist/`；PWA 与离线必须在预览下验证，不能用 `dev` |
| `pnpm icons` | 重新生成 PWA 图标（无第三方图像依赖） |
| `pnpm tauri dev` | 打开桌面窗口（需要 Rust） |
| `pnpm build:desktop` | 产出当前平台安装包（需要 Rust） |

## 目录结构

```
src/
  core/        纯 TypeScript 计算层，禁止 import Vue / DOM（见该目录 README）
  types/       ReportDocument 等跨层契约
  mocks/       演示数据，必须满足 ReportDocument
  router/      路由与导航项
  stores/      Pinia store（主题）
  composables/ 视口与只读判定
  views/       页面：工作台 / 报告 / 设置 / 404
  components/  侧栏、底部导航与报告五区块
  styles/      设计令牌与基础样式
src-tauri/     桌面壳，Rust 只负责开窗，不承载业务
scripts/       图标生成、事实抓取与规范化
data/          A+H 标的池与 Fact Base 快照
tests/         契约、组件、只读行为与快照重放测试
```

## 事实底座（Fact Base）

`data/universe.json` 收录 24 只 A+H 双重上市标的，`data/facts/<aCode>.json` 是从结构化报表抓取并规范化的快照。

- 31 个字段（25 个基础 + 6 个派生），每个取数点都带 `source`、`period`、`confidence`
- 缺失字段显式记 `null` 并进入 `missing` 清单，不用 0 填充
- 快照进仓库，评分与测试只读快照，不访问网络

```bash
pnpm facts:fetch   # 抓取全量并写快照，需要网络
pnpm facts:check   # 离线校验 schema、缺失率与可信度区间
```

抽检结果与缺失字段分析见 [docs/fact-base-verify.md](docs/fact-base-verify.md)。
银行、保险、证券的科目体系与一般企业不同，当前各有 10–15 个字段缺失，这部分由后续评分引擎按行业处理。

## 评分引擎（Scorecard）

三位老师（格雷厄姆 / 巴菲特 / 费雪）各有一份配置：维度权重、指标规则、一票否决与适用范围。加老师只需加一份配置。

```bash
pnpm market:fetch   # 抓取 H 股行情，需要网络
pnpm score:build    # 读事实与行情，离线产出 data/scores/<aCode>.json
```

规则要点：

- 维度分只对可用规则加权，被跳过的规则不计 0 分、也不进分母
- 金融企业（银行/保险/证券）自动跳过毛利率、资产负债率这类不适用的指标
- 触发一票否决直接 `reject`，并带上规则 id 与依据字段
- 没有价格、或可用维度权重不足 0.6 时判 `insufficient-data`，不强行凑分

抽检与阈值说明见 [docs/scorecard-verify.md](docs/scorecard-verify.md)。

## 尽调报告

四条命令按顺序跑完，报告页展示的就是真实公司：

```bash
pnpm facts:fetch     # 财报事实（需要网络）
pnpm market:fetch    # H 股行情（需要网络）
pnpm score:build     # 三位老师评分（离线）
pnpm report:build    # 组合成报告（离线）
```

报告写在 `data/reports/<hkCode>.json`，构建前端时通过 `import.meta.glob` 打进包里，
所以 Tauri 与 PWA 断网也能打开。工作台列出 24 只 A+H 标的，点击即进入对应报告。

## 圆桌辩论

对报告里的每个分歧点生成质询、回应与裁决，写回 `debate` 字段。模型只读结构化事实，不参与打分。

```bash
LLM_BASE_URL=https://api.deepseek.com/v1 \
LLM_MODEL=deepseek-chat \
LLM_API_KEY=*** \
pnpm debate:build -- 00914 01398   # 不传代码则处理全部标的
```

- 只从环境变量读凭据，不写文件、不进仓库
- 缺任一变量即跳过生成，报告保持 `debate: []`，退出码 0
- 每条发言必须引用字段 id，未知字段的发言会被丢弃并记日志
- 验证记录见 [docs/roundtable-verify.md](docs/roundtable-verify.md)

### 自带 key（应用内配置）

不想用环境变量的人，可以直接在应用的 **设置 → 模型凭据** 里填写接口地址、模型名与 API key：

- 凭据保存在本机浏览器（`localStorage`），**只发送到你填写的接口地址**，不经过任何服务器
- 报告页的「用我的 key 生成辩论」按分歧点实时生成，结果存在本机，可一键清除
- 移动端为只读视图，凭据请在桌面端设置
- 请只填入你信任的接口地址；使用后可随时清除或到模型厂商后台吊销

## 三端

### 浏览器与 PWA

`pnpm build && pnpm preview` 之后，用浏览器打开预览地址即可安装；断网后外壳与导航仍可打开。
验证步骤与实测结果见 [docs/pwa-verify.md](docs/pwa-verify.md)。

### 桌面（macOS）

```bash
pnpm install
pnpm tauri dev        # 开发窗口
pnpm build:desktop    # 产出安装包
```

产物位置：`src-tauri/target/release/bundle/macos/` 与 `.../bundle/dmg/`。

**Tauri 不支持交叉编译。** Windows 的 `msi` / `nsis` 只能在 Windows 上产出（`tauri.conf.json`
里保留了这两个 target），当前不推进。

本机已验证：macOS 13.7.8 + Rust 1.96 下产出 `specScale.app`（4.44 MiB）与
`specScale_0.1.0_x64.dmg`（1.88 MiB），启动后窗口 1280×860、工作台正常渲染。
完整记录见 [docs/desktop-verify.md](docs/desktop-verify.md)。

若所在环境不允许挂载磁盘映像（例如受限沙箱），dmg 打包会报
`hdiutil: create failed`，此时可以只出 `.app`：

```bash
pnpm tauri build --bundles app
```

## 验收

```bash
pnpm check   # 类型 + 构建
pnpm test    # 72 个用例
```

移动端只读、375px 无横向滚动、深色主题、离线外壳，均已通过浏览器自动化实测，
记录见 [docs/pwa-verify.md](docs/pwa-verify.md)；桌面端打包与启动见
[docs/desktop-verify.md](docs/desktop-verify.md)。
