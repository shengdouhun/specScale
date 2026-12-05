<script setup lang="ts">
import EmptyState from './EmptyState.vue'
import { masterLabel, VERDICT_LABELS } from '@/constants/labels'
import type { ReportConclusion } from '@/types/report'

defineProps<{ conclusion: ReportConclusion }>()
</script>

<template>
  <section class="conclusion" aria-labelledby="conclusion-title">
    <div class="section-head">
      <h2 id="conclusion-title" class="section-title">结论摘要</h2>
      <span class="section-note">同一份证据，三种读法</span>
    </div>

    <p v-if="conclusion.summary" class="conclusion__summary">{{ conclusion.summary }}</p>
    <EmptyState
      v-else
      title="暂无结论"
      message="该报告没有生成结论摘要，可能仍在等待评分完成。"
    />

    <ul v-if="conclusion.masters.length > 0" class="verdicts">
      <li v-for="master in conclusion.masters" :key="master.masterId" class="verdict">
        <div class="verdict__head">
          <span class="verdict__master">{{ masterLabel(master.masterId) }}</span>
          <span class="badge" :class="`badge--${master.verdict}`">
            {{ VERDICT_LABELS[master.verdict] }}
          </span>
        </div>
        <p class="verdict__line">{{ master.oneLiner }}</p>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.conclusion__summary {
  font-size: var(--text-base);
  color: var(--color-text);
  max-width: 76ch;
}

.verdicts {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: var(--space-3);
  margin-top: var(--space-5);
}

.verdict {
  padding: var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface-2);
}

.verdict__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  margin-bottom: var(--space-2);
}

.verdict__master {
  font-weight: 650;
  font-size: var(--text-sm);
}

.verdict__line {
  font-size: var(--text-sm);
  color: var(--color-text-muted);
}
</style>
