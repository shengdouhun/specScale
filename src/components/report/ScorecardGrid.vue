<script setup lang="ts">
import { computed } from 'vue'

import EmptyState from './EmptyState.vue'
import { dimensionLabel, masterLabel, VERDICT_LABELS } from '@/constants/labels'
import type { DimensionScore, MasterScorecard, MasterVerdict } from '@/types/report'

const props = defineProps<{
  scorecards: MasterScorecard[]
  verdicts: MasterVerdict[]
}>()

const dimensions = computed(
  () => props.scorecards[0]?.dimensions.map((item) => item.dimensionId) ?? [],
)

const verdictBadges = computed(() =>
  props.scorecards.map((card) => {
    const verdict = props.verdicts.find((item) => item.masterId === card.masterId)
    return {
      masterId: card.masterId,
      label: masterLabel(card.masterId),
      verdictLabel: verdict ? VERDICT_LABELS[verdict.verdict] : '',
      badgeClass: verdict ? `badge--${verdict.verdict}` : '',
    }
  }),
)

interface ScoreCell {
  masterId: string
  score: DimensionScore | undefined
}

interface ScoreRow {
  dimensionId: string
  label: string
  cells: ScoreCell[]
}

const rows = computed<ScoreRow[]>(() =>
  dimensions.value.map((dimensionId) => ({
    dimensionId,
    label: dimensionLabel(dimensionId),
    cells: props.scorecards.map((card) => ({
      masterId: card.masterId,
      score: card.dimensions.find((item) => item.dimensionId === dimensionId),
    })),
  })),
)

const vetoGroups = computed(() =>
  props.scorecards.map((card) => ({
    masterId: card.masterId,
    label: masterLabel(card.masterId),
    rules: card.vetoes.map((veto) => ({
      ruleId: veto.ruleId,
      triggered: veto.triggered,
    })),
  })),
)

function confidencePercent(value: number): number {
  return Math.round(value * 100)
}
</script>

<template>
  <section class="scorecards" aria-labelledby="scorecards-title">
    <div class="section-head">
      <h2 id="scorecards-title" class="section-title">并排评分卡</h2>
      <span class="section-note">同一套维度，各自的权重</span>
    </div>

    <EmptyState
      v-if="scorecards.length === 0"
      title="暂无评分"
      message="没有老师对该标的完成评分，可能因为关键字段缺失。"
    />

    <template v-else>
      <div class="scorecards__scroll">
        <table class="scorecards__table">
          <thead>
            <tr>
              <th scope="col" class="scorecards__dimension">维度</th>
              <th v-for="badge in verdictBadges" :key="badge.masterId" scope="col">
                <span class="scorecards__master">{{ badge.label }}</span>
                <span v-if="badge.verdictLabel" class="badge" :class="badge.badgeClass">
                  {{ badge.verdictLabel }}
                </span>
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in rows" :key="row.dimensionId">
              <th scope="row" class="scorecards__dimension">{{ row.label }}</th>
              <td v-for="cell in row.cells" :key="cell.masterId">
                <div v-if="cell.score" class="score">
                  <div class="score__row">
                    <span class="num score__value">{{ cell.score.score }}</span>
                    <span class="score__confidence">
                      置信 {{ confidencePercent(cell.score.confidence) }}%
                    </span>
                  </div>
                  <div class="score__bar" aria-hidden="true">
                    <span class="score__fill" :style="{ width: `${cell.score.score}%` }" />
                  </div>
                </div>
                <span v-else class="faint">—</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="vetoes">
        <p class="vetoes__title eyebrow">一票否决</p>
        <ul class="vetoes__list">
          <li v-for="group in vetoGroups" :key="group.masterId" class="vetoes__group">
            <span class="vetoes__master">{{ group.label }}</span>
            <span
              v-for="rule in group.rules"
              :key="rule.ruleId"
              class="vetoes__rule"
              :class="{ 'is-triggered': rule.triggered, 'is-clear': !rule.triggered }"
            >
              {{ rule.ruleId }}
            </span>
          </li>
        </ul>
      </div>
    </template>
  </section>
</template>

<style scoped>
.scorecards__scroll {
  overflow-x: auto;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
}

.scorecards__table {
  width: 100%;
  min-width: 560px;
  border-collapse: collapse;
  font-size: var(--text-sm);
}

.scorecards__table th,
.scorecards__table td {
  padding: var(--space-3) var(--space-4);
  text-align: left;
  border-bottom: 1px solid var(--color-border);
  vertical-align: top;
}

.scorecards__table thead th {
  background: var(--color-surface-2);
  font-weight: 600;
  white-space: nowrap;
}

.scorecards__table tbody tr:last-child th,
.scorecards__table tbody tr:last-child td {
  border-bottom: none;
}

.scorecards__dimension {
  width: 140px;
  font-weight: 550;
  color: var(--color-text-muted);
}

.scorecards__master {
  display: block;
  margin-bottom: var(--space-1);
}

.score {
  min-width: 96px;
}

.score__row {
  display: flex;
  align-items: baseline;
  gap: var(--space-2);
}

.score__value {
  font-size: var(--text-lg);
  font-weight: 650;
}

.score__confidence {
  font-size: var(--text-xs);
  color: var(--color-text-faint);
}

.score__bar {
  margin-top: var(--space-1);
  height: 4px;
  border-radius: 999px;
  background: var(--color-surface-2);
  overflow: hidden;
}

.score__fill {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: var(--color-accent);
}

.vetoes {
  margin-top: var(--space-4);
}

.vetoes__list {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3);
  margin-top: var(--space-2);
}

.vetoes__group {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
}

.vetoes__master {
  font-size: var(--text-xs);
  color: var(--color-text-muted);
}

.vetoes__rule {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  padding: 0.1rem 0.45rem;
  border-radius: var(--radius-sm);
  border: 1px solid var(--color-border);
  color: var(--color-text-faint);
}

.vetoes__rule.is-clear {
  border-style: dashed;
}

.vetoes__rule.is-triggered {
  color: var(--color-negative);
  border-color: color-mix(in srgb, var(--color-negative) 40%, transparent);
  background: var(--color-negative-soft);
}
</style>
