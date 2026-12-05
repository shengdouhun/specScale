<script setup lang="ts">
defineProps<{ name: string }>()
</script>

<template>
  <svg
    viewBox="0 0 24 24"
    width="18"
    height="18"
    fill="none"
    stroke="currentColor"
    stroke-width="1.6"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <template v-if="name === 'workbench'">
      <rect x="3" y="3" width="7.5" height="7.5" rx="1.6" />
      <rect x="13.5" y="3" width="7.5" height="7.5" rx="1.6" />
      <rect x="3" y="13.5" width="7.5" height="7.5" rx="1.6" />
      <rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.6" />
    </template>
    <template v-else-if="name === 'report'">
      <path d="M6 3.5h7.2L18 8.3V20a.5.5 0 0 1-.5.5h-11A.5.5 0 0 1 6 20z" />
      <path d="M13 3.5V8.5h5" />
      <path d="M9 12.5h6M9 16h4" />
    </template>
    <template v-else>
      <path d="M4 7h16M4 12h16M4 17h16" />
      <circle cx="9" cy="7" r="2" fill="var(--color-surface)" />
      <circle cx="15" cy="12" r="2" fill="var(--color-surface)" />
      <circle cx="8" cy="17" r="2" fill="var(--color-surface)" />
    </template>
  </svg>
</template>
