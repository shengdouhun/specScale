<script setup lang="ts">
import { useRoute } from 'vue-router'

import NavIcon from './NavIcon.vue'
import { NAV_ITEMS } from '@/router/nav'

const route = useRoute()
</script>

<template>
  <nav class="bottom-nav" aria-label="主导航">
    <RouterLink
      v-for="item in NAV_ITEMS"
      :key="item.name"
      :to="item.to"
      class="bottom-nav__link"
      :class="{ 'is-active': route.name === item.name }"
    >
      <NavIcon :name="item.name" />
      <span>{{ item.label }}</span>
    </RouterLink>
  </nav>
</template>

<style scoped>
.bottom-nav {
  position: fixed;
  inset: auto 0 0 0;
  z-index: 20;
  display: flex;
  justify-content: space-around;
  gap: var(--space-1);
  height: calc(var(--bottom-nav-height) + env(safe-area-inset-bottom));
  padding: var(--space-1) var(--space-2) env(safe-area-inset-bottom);
  border-top: 1px solid var(--color-border);
  background: color-mix(in srgb, var(--color-surface) 92%, transparent);
  backdrop-filter: blur(12px);
}

.bottom-nav__link {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  font-size: var(--text-xs);
  color: var(--color-text-faint);
  border-radius: var(--radius-md);
}

.bottom-nav__link.is-active {
  color: var(--color-accent);
  background: var(--color-accent-soft);
}
</style>
