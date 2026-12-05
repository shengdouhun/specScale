<script setup lang="ts">
defineProps<{
  title: string
  message: string
}>()
</script>

<template>
  <div class="empty" role="status">
    <p class="empty__title">{{ title }}</p>
    <p class="empty__message">{{ message }}</p>
  </div>
</template>

<style scoped>
.empty {
  padding: var(--space-5);
  border: 1px dashed var(--color-border-strong);
  border-radius: var(--radius-md);
  background: var(--color-surface-2);
  text-align: center;
}

.empty__title {
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--color-text-muted);
}

.empty__message {
  margin-top: var(--space-1);
  font-size: var(--text-sm);
  color: var(--color-text-faint);
}
</style>
