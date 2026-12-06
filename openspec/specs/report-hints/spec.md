# report-hints Specification

## Purpose

定义报告页的诚实性提示：当结论依赖不确定的行业信息或特定市场的价格时，在页面上明确说明，避免用户把有条件的结果当成无条件结论。

## Requirements

### Requirement: 行业未知提示

当现场报告的行业无法解析时，系统 SHALL 在报告页说明当前按一般企业口径计算。

#### Scenario: 行业缺失

- **WHEN** 运行时报告的公司行业为「未知」
- **THEN** 报告页显示「行业未知，按一般企业口径计算」的提示

#### Scenario: 行业已知

- **WHEN** 行业为具体值（如「金融业-货币金融服务」）
- **THEN** 不显示该提示

### Requirement: 估值口径提示

现场报告 SHALL 说明估值维度使用的价格来自哪个市场。

#### Scenario: A 股价格

- **WHEN** 行情币种为 `CNY`
- **THEN** 页面显示「估值按 A 股价格」

#### Scenario: H 股价格

- **WHEN** 行情币种为 `HKD`
- **THEN** 页面显示「估值按 H 股价格」

### Requirement: 提示不影响打包报告

打包快照生成的报告 SHALL 不显示上述提示。

#### Scenario: 快照报告

- **WHEN** 打开 24 只已打包标的之一的报告
- **THEN** 页面保持与之前一致，不出现行业或估值口径提示
