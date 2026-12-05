# market-quote Specification

## Purpose

定义 specScale 的行情快照：把 H 股价格与估值倍数独立抓取、独立存放，让评分既能用上"你真正会买入的价格"，又不把行情的高频变化混进财报事实里。

## Requirements

### Requirement: 行情快照内容

系统 SHALL 为每只标的保存一份行情快照，至少包含 H 股代码、最新价、总市值、市盈率、市净率与抓取时间。

#### Scenario: 读取行情快照

- **WHEN** 读取 `data/market/<hkCode>.json`
- **THEN** 包含 `hkCode`、`price`、`marketCap`、`pe`、`pb`、`asOf` 六个字段

#### Scenario: 字段缺失

- **WHEN** 行情接口未返回市净率
- **THEN** 该字段为 `null`，且不影响价格与市值落盘

### Requirement: 与财报事实分离

行情快照 MUST 与 Fact Base 分开存放，并标注币种；不得把港币金额与人民币财报金额放进同一份文件。

#### Scenario: 币种标注

- **WHEN** 读取行情快照
- **THEN** 文件中有明确的 `currency` 字段且值为 `HKD`

#### Scenario: 不写入 Fact Base

- **WHEN** 生成或更新 Fact Base 快照
- **THEN** 其内容不包含任何行情字段

### Requirement: 行情快照可离线读取

系统 SHALL 允许评分与测试只读行情快照，不访问网络。

#### Scenario: 断网评分

- **WHEN** 在没有网络的环境中运行评分
- **THEN** 使用已有行情快照正常完成

### Requirement: 抓取失败可诊断

系统 SHALL 在行情抓取失败时记录标的代码与失败原因，并跳过该标的继续处理其余标的。

#### Scenario: 单只标的失败

- **WHEN** 某只标的的行情接口返回错误
- **THEN** 该标的被标记为失败并记录原因，其余标的照常产出快照
