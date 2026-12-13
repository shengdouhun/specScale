# Proposal

## Why

目前纯港股公司（美团、腾讯这类 A+H 之外的公司）搜得到但生成不了报告，界面提示「缺少 A 股财报数据」。此前的判断是港股财报只有 PDF，所以没有做。

实测推翻了这个判断：东财港股 F10 提供结构化的资产负债表、利润表、现金流量表与主要指标（行式布局，含科目代码与金额），美团、腾讯、阿里、金蝶、百济神州均可取到，且能按 `REPORT_TYPE` 筛年报。

## What Changes

- **新增港股报表适配器**：从 HK F10 取三大报表，长表按报告期透视为宽表。
- **字段映射**：把港股科目（`STD_ITEM_CODE` / 名称）映射到现有 31 个字段，映射表集中维护、可测试。
- **类型放宽**：`FactBase` 的 `accountingStandard` 支持 `IFRS`、`currency` 支持 `HKD`，`CompanyRef.aCode` 改为可选。
- **财年识别**：按 `FISCAL_YEAR` 分组，不假设财年结束于 12-31（阿里等公司不是）。
- **运行路径打通**：搜索到只有港股代码的公司时，走港股报表 + 港股行情，生成报告。

**不在本次范围内**：

- PDF 解析（本条路径若覆盖不足再另议）
- 港股的行业细分规则（沿用现有金融/一般企业两分）
- A 股与 A+H 路径的任何行为变更
- 长尾小盘股的覆盖保证（抽样可用不等于全覆盖）
- 美股

## Capabilities

### New Capabilities

- `hk-statements`: 港股报表。按港股代码获取结构化三大报表，映射为与 A 股同构的事实底座，并如实标注准则与币种。

### Modified Capabilities

（无。`fact-base` 的字段契约不变，只是允许出现 IFRS 与港币；A+H 标的池的定义不变。）

## Impact

- `src-tauri/src/commands.rs`：新增 `fetch_hk_statements`（datacenter 接口，浏览器同样被 CORS 拦，必须走 Rust）。
- `src/core/facts/`：新增 `hk-map.ts`（科目映射）与透视逻辑；`types.ts` 放宽准则与币种。
- `src/data/remote.ts`、`src/stores/runtimeReport.ts`、`WorkbenchView`：港股单独成报告。
- 风险：非官方接口字段可能变；港股科目与 A 股命名不同，映射需要以实测为准，不能凭常识硬写。
