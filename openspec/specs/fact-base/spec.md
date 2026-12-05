# fact-base Specification

## Purpose

定义 specScale 的事实底座：把财报转换成带字段级溯源与可信度的结构化事实，让后续的老师评分、分歧检测与圆桌辩论都建立在可追溯、可复现的证据之上，而不是模型生成的数字。

## Requirements

### Requirement: 事实字段带溯源与可信度

系统 SHALL 为 Fact Base 中每个非空字段记录来源标识、数据截止日与 0 到 1 的可信度，且来源能定位到具体的报表接口与报告期。

#### Scenario: 读取单个字段

- **WHEN** 读取某公司某期间的 `bs.goodwill`
- **THEN** 返回项包含 `value`、`source`、`period` 与 `confidence`，且 `confidence` 在 0 与 1 之间

#### Scenario: 来源无法确定

- **WHEN** 某字段的值无法关联到任何报表接口
- **THEN** 该字段被视为不可用，不产出无来源的数值

### Requirement: 缺失与未知显式建模

系统 SHALL 用 `null` 表示无法获取或无法计算的字段，并把其可信度置为 0；不得用 0、空字符串或估算值替代缺失。

#### Scenario: 接口未返回某字段

- **WHEN** 抓取结果中缺少 `bs.goodwill`
- **THEN** 该字段的 `value` 为 `null`、`confidence` 为 0，且能被统计进缺失清单

#### Scenario: 派生指标依赖缺失

- **WHEN** 计算 ROIC 所需的任一字段为 `null`
- **THEN** ROIC 为 `null`，而不是用 0 参与计算

### Requirement: A+H 标的池

系统 SHALL 维护一份 A+H 双重上市的标的清单，每条记录包含港股代码、A 股代码、公司名称与行业，且清单内每只标的都能解析到对应的 A 股财报。

#### Scenario: 读取标的池

- **WHEN** 加载 `data/universe.json`
- **THEN** 每条记录都具备 `hkCode`、`aCode`、`name`、`industry` 四个字段

#### Scenario: 标的不存在

- **WHEN** 清单中的 A 股代码在数据接口中查不到
- **THEN** 抓取过程报告该标的失败并说明原因，而不是产出一个空的 Fact Base

### Requirement: 派生指标与可信度继承

系统 SHALL 从基础字段计算派生指标，派生值的可信度 MUST 等于其所依赖字段可信度的最小值。

#### Scenario: 依赖字段可信度不同

- **WHEN** ROE 依赖的两个字段可信度分别为 0.95 与 0.8
- **THEN** ROE 的可信度为 0.8

#### Scenario: 依赖字段缺失

- **WHEN** 任一依赖字段为 `null`
- **THEN** 派生指标为 `null`，可信度为 0

### Requirement: 快照可离线重放

系统 SHALL 把抓取结果落盘为带版本号的快照；评分与测试 MUST 只读快照，不访问网络。

#### Scenario: 断网运行测试

- **WHEN** 在没有网络的环境中运行测试
- **THEN** 所有读取快照的用例照常通过

#### Scenario: 重复读取同一快照

- **WHEN** 对同一份快照解析两次
- **THEN** 两次得到的 Fact Base 完全一致

### Requirement: 抓取失败可诊断

系统 SHALL 在抓取失败时记录接口名、标的代码与失败原因，并跳过该标的继续处理其余标的。

#### Scenario: 单只标的抓取失败

- **WHEN** 某只标的的接口返回错误
- **THEN** 该标的被标记为失败并记录原因，其余标的仍正常产出 Fact Base
