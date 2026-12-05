<script setup lang="ts">
const suggestion = '/report/DEMO'
</script>

<template>
  <div class="not-found">
    <p class="eyebrow">404</p>
    <h1 class="not-found__title">这条路径没有对应的页面</h1>
    <p class="not-found__text muted">
      地址可能拼错了，或者这个页面还没有被创建。回到工作台重新开始。
    </p>
    <div class="not-found__actions">
      <RouterLink class="not-found__primary" to="/">返回工作台</RouterLink>
      <RouterLink class="not-found__secondary" :to="suggestion">查看演示报告</RouterLink>
    </div>
  </div>
</template>

<style scoped>
.not-found {
  max-width: 560px;
  margin: 12vh auto 0;
  text-align: center;
}

.not-found__title {
  font-size: var(--text-2xl);
  font-weight: 700;
  letter-spacing: -0.02em;
  margin: var(--space-2) 0 var(--space-3);
}

.not-found__text {
  font-size: var(--text-sm);
}

.not-found__actions {
  display: flex;
  justify-content: center;
  gap: var(--space-3);
  margin-top: var(--space-5);
}

.not-found__primary,
.not-found__secondary {
  padding: var(--space-2) var(--space-4);
  border-radius: var(--radius-md);
  font-size: var(--text-sm);
  font-weight: 600;
}

.not-found__primary {
  background: var(--color-accent);
  color: var(--color-accent-contrast);
}

.not-found__secondary {
  border: 1px solid var(--color-border);
  color: var(--color-text-muted);
}
</style>
