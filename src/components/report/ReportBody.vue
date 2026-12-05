<script setup lang="ts">
import ConclusionSummary from './ConclusionSummary.vue'
import DebateTranscript from './DebateTranscript.vue'
import DivergenceHeatmap from './DivergenceHeatmap.vue'
import HypothesisList from './HypothesisList.vue'
import ScorecardGrid from './ScorecardGrid.vue'
import type { ReportDocument } from '@/types/report'

defineProps<{ document: ReportDocument }>()
</script>

<template>
  <div class="report-body">
    <div class="card report-block">
      <ConclusionSummary :conclusion="document.conclusion" />
    </div>
    <div class="card report-block">
      <ScorecardGrid :scorecards="document.scorecards" :verdicts="document.conclusion.masters" />
    </div>
    <div class="card report-block">
      <DivergenceHeatmap :divergence="document.divergence" />
    </div>
    <div class="card report-block">
      <DebateTranscript :divergence="document.divergence" :debate="document.debate" />
    </div>
    <div class="card report-block">
      <HypothesisList :hypotheses="document.hypotheses" />
    </div>
  </div>
</template>

<style scoped>
.report-body {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
}

.report-block {
  padding: var(--space-5);
}

@media (max-width: 767px) {
  .report-block {
    padding: var(--space-4);
  }
}
</style>
