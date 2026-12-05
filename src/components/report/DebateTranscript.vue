<script setup lang="ts">
import { computed } from 'vue'

import EmptyState from './EmptyState.vue'
import { dimensionLabel, masterLabel, STANCE_LABELS } from '@/constants/labels'
import type { DebateEntry, DivergencePoint } from '@/types/report'

const props = defineProps<{
  divergence: DivergencePoint[]
  debate: DebateEntry[]
}>()

const groups = computed(() =>
  props.divergence
    .map((point) => ({
      dimensionId: point.dimensionId,
      label: dimensionLabel(point.dimensionId),
      spread: point.spread,
      entries: props.debate.filter((entry) => entry.divergenceId === point.dimensionId),
    }))
    .filter((group) => group.entries.length > 0),
)
</script>

<template>
  <section class="debate" aria-labelledby="debate-title">
    <div class="section-head">
      <h2 id="debate-title" class="section-title">圆桌辩论</h2>
      <span class="section-note">每位老师只用自己的信条反驳</span>
    </div>

    <EmptyState
      v-if="groups.length === 0"
      title="暂无辩论纪要"
      message="尚未产生需要裁决的分歧，或本轮只完成了评分。"
    />

    <div v-else class="debate__groups">
      <article v-for="group in groups" :key="group.dimensionId" class="debate__group">
        <header class="debate__group-head">
          <h3 class="debate__topic">议题：{{ group.label }}</h3>
          <span class="debate__spread num">分差 {{ group.spread }}</span>
        </header>

        <ul class="debate__entries">
          <li
            v-for="(entry, index) in group.entries"
            :key="`${entry.divergenceId}-${entry.speakerId}-${index}`"
            class="debate__entry"
            :class="[
              `debate__entry--${entry.stance}`,
              {
                'is-referee': entry.speakerId === 'referee',
                'is-unsupported': entry.factRefs.length === 0,
              },
            ]"
          >
            <div class="debate__meta">
              <span class="debate__speaker">{{ masterLabel(entry.speakerId) }}</span>
              <span class="debate__stance">{{ STANCE_LABELS[entry.stance] }}</span>
            </div>
            <p class="debate__text">{{ entry.text }}</p>
            <ul class="debate__refs" aria-label="引用字段">
              <li v-for="ref in entry.factRefs" :key="ref" class="debate__ref num">{{ ref }}</li>
              <li v-if="entry.factRefs.length === 0" class="debate__warn">未引用证据</li>
            </ul>
          </li>
        </ul>
      </article>
    </div>
  </section>
</template>

<style scoped>
.debate__groups {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
}

.debate__group-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--space-3);
  margin-bottom: var(--space-3);
}

.debate__topic {
  font-size: var(--text-sm);
  font-weight: 650;
}

.debate__spread {
  font-size: var(--text-xs);
  color: var(--color-text-faint);
}

.debate__entries {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.debate__entry {
  padding: var(--space-4);
  border: 1px solid var(--color-border);
  border-left: 3px solid var(--color-border-strong);
  border-radius: var(--radius-md);
  background: var(--color-surface-2);
}

.debate__entry--challenge {
  border-left-color: var(--color-warning);
}

.debate__entry--response {
  border-left-color: var(--color-accent);
}

.debate__entry--arbitrate {
  border-left-color: var(--color-text-faint);
  border-left-style: dashed;
}

.debate__entry.is-referee {
  background: var(--color-surface);
  border-color: var(--color-border-strong);
}

.debate__meta {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  margin-bottom: var(--space-2);
}

.debate__speaker {
  font-size: var(--text-sm);
  font-weight: 650;
}

.debate__stance {
  font-size: var(--text-xs);
  color: var(--color-text-faint);
  border: 1px solid var(--color-border);
  border-radius: 999px;
  padding: 0 var(--space-2);
}

.debate__text {
  font-size: var(--text-sm);
  color: var(--color-text);
}

.debate__refs {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin-top: var(--space-3);
}

.debate__entry.is-unsupported {
  border-left-color: var(--color-negative);
}

.debate__warn {
  font-size: var(--text-xs);
  font-weight: 600;
  color: var(--color-negative);
}

.debate__ref {
  font-size: var(--text-xs);
  color: var(--color-text-faint);
  border: 1px dashed var(--color-border-strong);
  border-radius: var(--radius-sm);
  padding: 0.05rem 0.4rem;
}
</style>
