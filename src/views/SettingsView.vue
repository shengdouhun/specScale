<script setup lang="ts">
import { computed, ref } from 'vue'

import { useViewport } from '@/composables/useViewport'
import {
  clearCredentials,
  loadCredentials,
  maskKey,
  saveCredentials,
  toLlmConfig,
} from '@/core/llm/credentials'
import { callChat } from '@/core/llm/debate'
import { THEME_OPTIONS, useThemeStore } from '@/stores/theme'

const theme = useThemeStore()
const { isReadonly } = useViewport()

const currentLabel = computed(
  () => THEME_OPTIONS.find((option) => option.value === theme.preference)?.label ?? '跟随系统',
)

const saved = loadCredentials()
const baseUrl = ref(saved?.baseUrl ?? 'https://api.deepseek.com/v1')
const model = ref(saved?.model ?? 'deepseek-chat')
const apiKey = ref(saved?.apiKey ?? '')
const status = ref('')
const testing = ref(false)

function persist(): void {
  const url = baseUrl.value.trim()
  const name = model.value.trim()
  const key = apiKey.value.trim()
  if (!url || !name || !key) {
    status.value = '三项都要填完整'
    return
  }
  saveCredentials({ baseUrl: url, model: name, apiKey: key })
  status.value = `已保存在本机，key ${maskKey(key)}`
}

function clear(): void {
  clearCredentials()
  apiKey.value = ''
  status.value = '已清除本机凭据'
}

async function test(): Promise<void> {
  const url = baseUrl.value.trim()
  const name = model.value.trim()
  const key = apiKey.value.trim()
  if (!url || !name || !key) {
    status.value = '三项都要填完整'
    return
  }
  testing.value = true
  status.value = '正在测试连接…'
  try {
    const content = await callChat(
      toLlmConfig({ baseUrl: url, model: name, apiKey: key }),
      '你是连通性测试助手，只回复两个字：可用',
      '请回复“可用”。',
      { json: false },
    )
    status.value = `连接成功：${content.slice(0, 20)}`
  } catch (error) {
    status.value = `连接失败：${error instanceof Error ? error.message : String(error)}`
  } finally {
    testing.value = false
  }
}

function onSelect(event: Event): void {
  const target = event.target
  if (!(target instanceof HTMLInputElement)) return
  const value = target.value
  if (value === 'system' || value === 'light' || value === 'dark') {
    theme.setPreference(value)
  }
}
</script>

<template>
  <div class="settings">
    <header class="settings__head">
      <p class="eyebrow">设置</p>
      <h1 class="settings__title">偏好与数据</h1>
    </header>

    <section class="card settings__card" aria-labelledby="theme-title">
      <div class="section-head">
        <h2 id="theme-title" class="section-title">主题</h2>
        <span class="section-note">{{ currentLabel }}</span>
      </div>

      <fieldset v-if="!isReadonly" class="theme-options">
        <legend class="visually-hidden">选择主题</legend>
        <label v-for="option in THEME_OPTIONS" :key="option.value" class="theme-option">
          <input
            type="radio"
            name="theme"
            :value="option.value"
            :checked="theme.preference === option.value"
            @change="onSelect"
          />
          <span class="theme-option__body">
            <span class="theme-option__label">{{ option.label }}</span>
            <span class="theme-option__hint faint">{{ option.hint }}</span>
          </span>
        </label>
      </fieldset>

      <p v-else class="settings__readonly">
        当前主题：{{ currentLabel }}。移动端为只读视图，修改主题请在桌面端进行。
      </p>
    </section>

    <section class="card settings__card" aria-labelledby="llm-title">
      <div class="section-head">
        <h2 id="llm-title" class="section-title">模型凭据</h2>
        <span class="section-note">只存在本机</span>
      </div>

      <template v-if="!isReadonly">
        <p class="settings__text muted">
          用你自己的 key 生成圆桌辩论。凭据只保存在本机浏览器，只会发送到你填写的接口地址，不经过本应用的任何服务器。
        </p>
        <div class="cred">
          <label class="cred__row">
            <span>接口地址</span>
            <input v-model="baseUrl" class="cred__input" type="url" placeholder="https://api.deepseek.com/v1" />
          </label>
          <label class="cred__row">
            <span>模型名</span>
            <input v-model="model" class="cred__input" type="text" placeholder="deepseek-chat" />
          </label>
          <label class="cred__row">
            <span>API key</span>
            <input v-model="apiKey" class="cred__input" type="password" placeholder="sk-..." autocomplete="off" />
          </label>
        </div>
        <div class="cred__actions">
          <button type="button" class="cred__btn" @click="persist">保存</button>
          <button type="button" class="cred__btn cred__btn--ghost" :disabled="testing" @click="test">
            {{ testing ? '测试中…' : '测试连接' }}
          </button>
          <button type="button" class="cred__btn cred__btn--ghost" @click="clear">清除</button>
        </div>
        <p v-if="status" class="settings__text">{{ status }}</p>
      </template>

      <p v-else class="settings__readonly">
        移动端为只读视图。模型凭据请在桌面端设置。
      </p>
    </section>

    <section class="card settings__card" aria-labelledby="data-title">
      <div class="section-head">
        <h2 id="data-title" class="section-title">数据源</h2>
        <span class="section-note">A+H · 24 只</span>
      </div>
      <p class="settings__text muted">
        财报事实来自 A 股结构化报表，逐字段标注来源与可信度；行情取 H 股价格与估值倍数；
        评分由格雷厄姆、巴菲特、费雪三套规则在本地计算。所有报告随应用打包，断网可读。
      </p>
    </section>

    <section class="card settings__card" aria-labelledby="about-title">
      <div class="section-head">
        <h2 id="about-title" class="section-title">关于</h2>
        <span class="section-note">v0.2.0</span>
      </div>
      <p class="settings__text muted">
        specScale 以规范为尺，以证据权衡。评分与结论来自公开财报与行情的本地计算，不构成任何投资建议。
      </p>
    </section>
  </div>
</template>

<style scoped>
.settings {
  max-width: 720px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
}

.settings__head {
  padding-top: var(--space-2);
}

.settings__title {
  font-size: var(--text-2xl);
  font-weight: 700;
  letter-spacing: -0.02em;
  margin-top: var(--space-1);
}

.settings__card {
  padding: var(--space-5);
}

.settings__text {
  font-size: var(--text-sm);
  margin-top: var(--space-2);
}

.settings__readonly {
  font-size: var(--text-sm);
  color: var(--color-text-muted);
}

.theme-options {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  border: none;
  padding: 0;
  margin: 0;
}

.theme-option {
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
  padding: var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  cursor: pointer;
}

.theme-option:hover {
  background: var(--color-surface-2);
}

.theme-option input {
  margin-top: 4px;
  accent-color: var(--color-accent);
}

.theme-option__body {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.theme-option__label {
  font-size: var(--text-sm);
  font-weight: 600;
}

.theme-option__hint {
  font-size: var(--text-xs);
}

.cred {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  margin-top: var(--space-4);
}

.cred__row {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  font-size: var(--text-sm);
}

.cred__input {
  padding: var(--space-2) var(--space-3);
  font-size: var(--text-sm);
  color: var(--color-text);
  background: var(--color-surface-2);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
}

.cred__input:focus {
  border-color: var(--color-accent);
}

.cred__actions {
  display: flex;
  gap: var(--space-2);
  margin-top: var(--space-3);
}

.cred__btn {
  padding: var(--space-2) var(--space-4);
  border-radius: var(--radius-md);
  background: var(--color-accent);
  color: var(--color-accent-contrast);
  font-size: var(--text-sm);
  font-weight: 600;
}

.cred__btn--ghost {
  background: transparent;
  color: var(--color-text-muted);
  border: 1px solid var(--color-border);
}

@media (max-width: 767px) {
  .cred__actions {
    flex-direction: column;
  }
}
</style>
