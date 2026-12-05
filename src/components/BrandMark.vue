<script setup lang="ts">
withDefaults(defineProps<{ size?: number }>(), { size: 30 })
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 32 32" role="img" aria-label="specScale">
    <rect width="32" height="32" rx="8" fill="var(--color-accent)" />
    <rect x="8" y="18" width="4" height="6" rx="1.2" fill="var(--color-accent-contrast)" opacity="0.7" />
    <rect x="14" y="13" width="4" height="11" rx="1.2" fill="var(--color-accent-contrast)" opacity="0.88" />
    <rect x="20" y="8" width="4" height="16" rx="1.2" fill="var(--color-accent-contrast)" />
  </svg>
</template>
