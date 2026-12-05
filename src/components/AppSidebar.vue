<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'

import BrandMark from './BrandMark.vue'
import NavIcon from './NavIcon.vue'
import { NAV_ITEMS } from '@/router/nav'
import { THEME_OPTIONS, useThemeStore } from '@/stores/theme'

const route = useRoute()
const theme = useThemeStore()

const themeLabel = computed(
  () => THEME_OPTIONS.find((option) => option.value === theme.preference)?.label ?? '跟随系统',
)
</script>

<template>
  <aside class="sidebar">
    <div class="sidebar__brand">
      <BrandMark :size="30" />
      <div>
        <p class="sidebar__name">specScale</p>
        <p class="sidebar__tagline">以规范为尺</p>
      </div>
    </div>

    <nav class="sidebar__nav" aria-label="主导航">
      <RouterLink
        v-for="item in NAV_ITEMS"
        :key="item.name"
        :to="item.to"
        class="sidebar__link"
        :class="{ 'is-active': route.name === item.name }"
      >
        <NavIcon :name="item.name" />
        <span>{{ item.label }}</span>
      </RouterLink>
    </nav>

    <div class="sidebar__footer">
      <button type="button" class="sidebar__theme" @click="theme.cyclePreference()">
        <span class="faint">主题</span>
        <span>{{ themeLabel }}</span>
      </button>
      <p class="sidebar__version">v0.1 · 24 只 A+H</p>
    </div>
  </aside>
</template>

<style scoped>
.sidebar {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
  width: var(--sidebar-width);
  flex: 0 0 var(--sidebar-width);
  padding: var(--space-5) var(--space-4);
  border-right: 1px solid var(--color-border);
  background: var(--color-surface);
  position: sticky;
  top: 0;
  height: 100dvh;
}

.sidebar__brand {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-1) var(--space-2);
}

.sidebar__name {
  font-weight: 700;
  letter-spacing: -0.01em;
  line-height: 1.2;
}

.sidebar__tagline {
  font-size: var(--text-xs);
  color: var(--color-text-faint);
  line-height: 1.4;
}

.sidebar__nav {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}

.sidebar__link {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius-md);
  color: var(--color-text-muted);
  font-size: var(--text-sm);
  font-weight: 550;
  transition:
    background-color 0.15s ease,
    color 0.15s ease;
}

.sidebar__link:hover {
  background: var(--color-surface-2);
  color: var(--color-text);
}

.sidebar__link.is-active {
  background: var(--color-accent-soft);
  color: var(--color-accent);
}

.sidebar__footer {
  margin-top: auto;
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: var(--space-2);
}

.sidebar__theme {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  width: 100%;
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  font-size: var(--text-xs);
  color: var(--color-text);
}

.sidebar__theme:hover {
  border-color: var(--color-border-strong);
  background: var(--color-surface-2);
}

.sidebar__version {
  font-size: var(--text-xs);
  color: var(--color-text-faint);
  padding-left: var(--space-3);
}
</style>
