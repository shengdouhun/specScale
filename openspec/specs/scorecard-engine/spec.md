# scorecard-engine Specification

## Purpose

定义 specScale 的老师评分引擎：把 Fact Base 的事实按每位老师各自的规则折算成维度分与结论，让"格雷厄姆说贵、费雪说便宜"来自同一份数据上的不同标准，而不是模型即兴发挥。

## Requirements

### Requirement: 老师以配置定义

系统 SHALL 用数据配置描述每位老师：维度权重、评分规则、一票否决规则与所需字段。新增一位老师 MUST 只需新增配置，不修改评分引擎代码。

#### Scenario: 读取老师配置

- **WHEN** 加载老师配置
- **THEN** 每份配置包含 `masterId`、维度权重表、规则列表与否决规则列表

#### Scenario: 新增老师

- **WHEN** 新增一份配置而不改动引擎代码
- **THEN** 引擎能对新老师产出评分卡

### Requirement: 确定性评分

系统 SHALL 保证同一份事实与同一份配置在任意次运行中得到完全相同的分数与结论。

#### Scenario: 重复运行

- **WHEN** 对同一输入连续运行两次评分
- **THEN** 两次输出的评分卡逐字节一致

### Requirement: 维度分与可信度

系统 SHALL 为每位老师的每个维度计算 0 到 100 的分数，并把维度可信度置为其所用字段可信度的最小值。

#### Scenario: 规则使用多个字段

- **WHEN** 某维度的规则用到可信度 0.95 与 0.8 的字段
- **THEN** 该维度可信度为 0.8

#### Scenario: 维度无可适用规则

- **WHEN** 某维度在当前行业下没有可用规则或字段全缺
- **THEN** 该维度不产出分数，而不是记 0 分

### Requirement: 数据不足显式拒绝

当老师声明的必要字段缺失时，系统 MUST 给出 `insufficient-data` 结论，且不输出看似完整的综合分。

#### Scenario: 缺少价格

- **WHEN** 行情快照缺失某只标的的价格
- **THEN** 依赖价格的老师结论为 `insufficient-data`，并列出缺失字段

#### Scenario: 仅有部分维度可用

- **WHEN** 可用维度权重之和低于配置的阈值
- **THEN** 结论仍为 `insufficient-data`

### Requirement: 一票否决

系统 SHALL 独立于维度分执行否决规则；任一否决规则被触发时，该老师的结论 MUST 为 `reject`，并在结果中给出触发规则与依据字段。

#### Scenario: 触发否决

- **WHEN** 某标的商誉占净资产比例触发格雷厄姆的否决规则
- **THEN** 格雷厄姆的结论为 `reject`，且结果包含规则 id 与依据字段 id

#### Scenario: 未触发否决

- **WHEN** 所有否决规则都未触发
- **THEN** 结论由维度分与阈值决定

### Requirement: 行业分支

规则 SHALL 声明适用行业；对不适用的行业，引擎 MUST 跳过该规则，而不是把缺失字段当作 0 参与计算。

#### Scenario: 银行跳过毛利率

- **WHEN** 对银行股运行评分
- **THEN** 毛利率相关规则被跳过，护城河维度改用银行适用的规则

#### Scenario: 一般企业不受影响

- **WHEN** 对制造业公司运行评分
- **THEN** 毛利率规则正常参与评分

### Requirement: 输出与报告契约对齐

评分结果的字段结构 MUST 与 `ReportDocument` 中的 `MasterScorecard` 与 `MasterVerdict` 一致，使后续报告变更可以直接消费。

#### Scenario: 结构一致

- **WHEN** 读取评分结果
- **THEN** 每位老师都有 `masterId`、维度数组（含 `score`、`confidence`、`factRefs`）与否决结果数组，结论取值为四态之一
