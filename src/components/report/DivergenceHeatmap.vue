<script setup lang="ts">
import { computed } from 'vue'

import EmptyState from './EmptyState.vue'
import { dimensionLabel, masterLabel } from '@/constants/labels'
import type { DivergencePoint } from '@/types/report'

const props = withDefaults(
  defineProps<{
    divergence: DivergencePoint[]
    /** 分差达到该阈值即认为存在实质分歧 */
    threshold?: number
  }>(),
  { threshold: 30 },
)

const masterIds = computed(
  () => props.divergence[0]?.masterScores.map((item) => item.masterId) ?? [],
)

const columns = computed(
  () => `minmax(96px, 1.4fr) repeat(${masterIds.value.length}, minmax(56px, 1fr)) 72px`,
)

/** 分差 0-60 映射到 0-1，60 及以上满色。 */
function intensity(spread: number): number {
  return Math.max(0, Math.min(1, spread / 60))
}

function scoreOf(point: DivergencePoint, masterId: string): string {
  const found = point.masterScores.find((item) => item.masterId === masterId)
  return found ? String(found.score) : '—'
}

function isDebated(spread: number): boolean {
  return spread >= props.threshold
}
</script>

<template>
  <section class="heatmap" aria-labelledby="heatmap-title">
    <div class="section-head">
      <h2 id="heatmap-title" class="section-title">分歧热力图</h2>
      <span class="section-note">分差 ≥ {{ threshold }} 进入辩论</span>
    </div>

    <EmptyState
      v-if="divergence.length === 0"
      title="暂无分歧"
      message="各位老师的评分没有拉开差距，也可能只有一位老师完成了评分。"
    />

    <template v-else>
      <div class="heatmap__table" role="table" aria-label="各维度分差">
        <div class="heatmap__row heatmap__row--head" role="row" :style="{ gridTemplateColumns: columns }">
          <span role="columnheader">维度</span>
          <span v-for="masterId in masterIds" :key="masterId" role="columnheader">
            {{ masterLabel(masterId) }}
          </span>
          <span role="columnheader">分差</span>
        </div>
        <div
          v-for="point in divergence"
          :key="point.dimensionId"
          class="heatmap__row"
          role="row"
          :style="{ gridTemplateColumns: columns }"
        >
          <span class="heatmap__dimension" role="rowheader">
            {{ dimensionLabel(point.dimensionId) }}
          </span>
          <span
            v-for="masterId in masterIds"
            :key="masterId"
            class="num heatmap__score"
            role="cell"
          >
            {{ scoreOf(point, masterId) }}
          </span>
          <span
            class="num heatmap__spread"
            :class="{ 'is-debated': isDebated(point.spread) }"
            role="cell"
            :style="`--intensity:${intensity(point.spread)}`"
          >
            {{ point.spread }}
          </span>
        </div>
      </div>

      <p class="heatmap__legend faint">
        底色越深，分歧越大。分差达到阈值的维度会被送进圆桌辩论。
      </p>
    </template>
  </section>
</template>

<style scoped>
.heatmap__table {
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  overflow: hidden;
}

.heatmap__row {
  display: grid;
  gap: var(--space-2);
  align-items: center;
  padding: var(--space-2) var(--space-3);
  border-bottom: 1px solid var(--color-border);
  font-size: var(--text-sm);
}

.heatmap__row:last-child {
  border-bottom: none;
}

.heatmap__row--head {
  background: var(--color-surface-2);
  font-size: var(--text-xs);
  color: var(--color-text-faint);
  font-weight: 600;
}

.heatmap__dimension {
  font-weight: 550;
  color: var(--color-text-muted);
}

.heatmap__score {
  text-align: center;
  color: var(--color-text);
}

.heatmap__spread {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 30px;
  border-radius: var(--radius-sm);
  font-weight: 650;
  background: color-mix(
    in srgb,
    var(--color-heat) calc(var(--intensity) * 100%),
    var(--color-surface)
  );
  color: color-mix(in srgb, #ffffff calc(var(--intensity) * 100%), var(--color-text-muted));
  border: 1px solid
    color-mix(in srgb, var(--color-heat) calc(var(--intensity) * 100%), var(--color-border));
}

.heatmap__legend {
  margin-top: var(--space-3);
  font-size: var(--text-xs);
}
</style>
