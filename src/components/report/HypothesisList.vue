<script setup lang="ts">
import EmptyState from './EmptyState.vue'
import type { Hypothesis } from '@/types/report'

defineProps<{ hypotheses: Hypothesis[] }>()
</script>

<template>
  <section class="hypotheses" aria-labelledby="hypotheses-title">
    <div class="section-head">
      <h2 id="hypotheses-title" class="section-title">待验证假设</h2>
      <span class="section-note">下一步该去查什么</span>
    </div>

    <EmptyState
      v-if="hypotheses.length === 0"
      title="暂无待验证项"
      message="本轮没有留下需要补充证据的问题。"
    />

    <ol v-else class="hypotheses__list">
      <li v-for="item in hypotheses" :key="item.id" class="hypothesis">
        <span class="hypothesis__id num">{{ item.id }}</span>
        <div>
          <p class="hypothesis__question">{{ item.question }}</p>
          <p class="hypothesis__why">{{ item.whyItMatters }}</p>
        </div>
      </li>
    </ol>
  </section>
</template>

<style scoped>
.hypotheses__list {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.hypothesis {
  display: flex;
  gap: var(--space-3);
  padding: var(--space-3) var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
}

.hypothesis__id {
  flex: 0 0 auto;
  font-size: var(--text-xs);
  font-weight: 700;
  color: var(--color-accent);
  background: var(--color-accent-soft);
  border-radius: var(--radius-sm);
  height: fit-content;
  padding: 0.1rem 0.45rem;
}

.hypothesis__question {
  font-size: var(--text-sm);
  font-weight: 550;
}

.hypothesis__why {
  margin-top: var(--space-1);
  font-size: var(--text-xs);
  color: var(--color-text-muted);
}
</style>
