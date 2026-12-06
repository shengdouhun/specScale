# a-share-market Specification

## Purpose

定义 A 股行情能力：让纯 A 股标的也能拿到价格与估值倍数，从而在不依赖港股代码的情况下生成报告，同时不改变现有港股路径的行为。

## Requirements

### Requirement: A 股行情快照

系统 SHALL 为 A 股标的提供价格、总市值、市盈率与市净率，并标注币种为人民币。

#### Scenario: 取到行情

- **WHEN** 请求某 A 股代码的行情
- **THEN** 返回价格、市值、PE、PB，且 `currency` 为 `CNY`

#### Scenario: 字段缺失

- **WHEN** 接口未返回市净率
- **THEN** 该字段为 `null`，价格与市值仍正常返回

### Requirement: 行情模型的来源区分

系统 SHALL 能表达「只有港股」「只有 A 股」两种行情，且在读取时能判断来源。

#### Scenario: 港股快照

- **WHEN** 读取现有港股快照
- **THEN** 含 `hkCode`，币种为 `HKD`

#### Scenario: A 股快照

- **WHEN** 读取 A 股快照
- **THEN** 不含 `hkCode`，含 `aCode`，币种为 `CNY`

### Requirement: 纯 A 股生成报告

系统 SHALL 允许只有 A 股代码的标的走现场生成流程，报告标识使用 A 股代码。

#### Scenario: 输入纯 A 股

- **WHEN** 用户搜索「贵州茅台」并生成报告
- **THEN** 报告可用，标识为 `600519`，评分与分歧正常计算

#### Scenario: A+H 仍优先用港股标识

- **WHEN** 某公司同时有 A 股与港股
- **THEN** 报告标识仍使用港股代码，行为与之前一致
