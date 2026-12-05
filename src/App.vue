<script setup lang="ts">
import AppBottomNav from '@/components/AppBottomNav.vue'
import AppSidebar from '@/components/AppSidebar.vue'
import { useViewport } from '@/composables/useViewport'

const { isMobile } = useViewport()
</script>

<template>
  <div class="app-shell">
    <AppSidebar v-if="!isMobile" />
    <main class="app-main">
      <RouterView />
    </main>
    <AppBottomNav v-if="isMobile" />
  </div>
</template>

<style scoped>
.app-shell {
  display: flex;
  min-height: 100dvh;
}

.app-main {
  flex: 1;
  min-width: 0;
  padding: var(--space-7) var(--space-7) var(--space-8);
}

@media (max-width: 767px) {
  .app-main {
    padding: var(--space-4) var(--space-4) calc(var(--bottom-nav-height) + var(--space-6));
  }
}
</style>
