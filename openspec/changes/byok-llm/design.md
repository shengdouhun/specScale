# Design

## Context

见 `proposal.md - Why`。现有辩论是构建期生成的；要做成"人人可用"，只能把调用挪到运行时。DeepSeek 接口支持浏览器直连（CORS 预检返回 `access-control-allow-origin`），所以不需要后端。

## Decisions

### D1. 凭据存 localStorage，键名隔离

`specscale.llm.credentials` 存 `{ baseUrl, model, apiKey }`。当前没有后端，key 只出现在用户自己的浏览器里，也只发往用户自己填的地址。

不用系统钥匙串：Tauri 插件会引入 Rust 依赖，且 PWA 用不了；先用同一种存储，后续可替换实现而不改调用方。

### D2. 运行时生成，结果按标的存在本地

`specscale.debates.<ticker>` 存 `DebateEntry[]`。显示时与构建期辩论合并，键为 `divergenceId|speakerId|stance`，本地优先。

### D3. 复用同一套提示词与校验

浏览器端直接调用 `buildDebatePrompt` 与 `parseDebateResponse`，字段白名单、发言者校验、中文名归一与构建期完全一致，避免两套逻辑漂移。

### D4. 事实按需加载

`data/facts/*.json` 体积较大，用 `import.meta.glob` 懒加载，只在点击生成时取对应标的，不拖慢首屏。

### D5. 错误分层

401/403 → 凭据无效；超时/断网 → 网络问题，可重试；校验后无有效发言 → 展示丢弃原因。报告其余部分不受影响。

## Risks

- [本地存储可被同源脚本读取] → 界面明示、提供清除、不引第三方脚本；后续可换钥匙串。
- [有人把 key 填到陌生站点] → README 与设置页都写明"只填自己信任的地址"。
