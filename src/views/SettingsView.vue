<script setup lang="ts">
import { computed } from 'vue'

import { useViewport } from '@/composables/useViewport'
import { THEME_OPTIONS, useThemeStore } from '@/stores/theme'
import type { ThemePreference } from '@/stores/theme'

const theme = useThemeStore()
const { isReadonly } = useViewport()

const currentLabel = computed(
  () => THEME_OPTIONS.find((option) => option.value === theme.preference)?.label ?? '跟随系统',
)

function onSelect(event: Event): void {
  const target = event.target
  if (!(target instanceof HTMLInputElement)) {
    return
  }
  const value = target.value
  if (value === 'system' || value === 'light' || value === 'dark') {
    theme.setPreference(value as ThemePreference)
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
        <span class="section-note">v0.1.0</span>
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
</style>
