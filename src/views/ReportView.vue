<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'

import ReportBody from '@/components/report/ReportBody.vue'
import { demoReport } from '@/mocks/demoReport'

const route = useRoute()

const ticker = computed(() => String(route.params.ticker ?? '').toUpperCase())
const report = computed(() => (ticker.value === demoReport.ticker ? demoReport : null))
</script>

<template>
  <div class="report-view">
    <template v-if="report">
      <header class="report-head">
        <div>
          <p class="eyebrow">尽调报告 · 演示数据</p>
          <h1 class="report-head__name">{{ report.companyName }}</h1>
          <p class="report-head__meta muted">
            <span class="num">{{ report.ticker }}</span> · 数据截止 {{ report.asOf }}
          </p>
        </div>
        <span class="report-head__demo">演示数据，非真实财报</span>
      </header>

      <ReportBody :document="report" />
    </template>

    <section v-else class="card report-missing">
      <p class="eyebrow">尽调报告</p>
      <h1 class="report-missing__title">暂无 {{ ticker }} 的演示数据</h1>
      <p class="muted">
        C1 阶段只内置了一只演示标的（<span class="num">{{ demoReport.ticker }}</span>）。
        真实数据接入在后续变更中完成。
      </p>
      <RouterLink class="button-link" :to="`/report/${demoReport.ticker}`">
        查看演示报告
      </RouterLink>
    </section>
  </div>
</template>

<style scoped>
.report-view {
  max-width: var(--content-max);
  margin: 0 auto;
}

.report-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-4);
  margin-bottom: var(--space-5);
}

.report-head__name {
  font-size: var(--text-2xl);
  font-weight: 700;
  letter-spacing: -0.02em;
  margin-top: var(--space-1);
}

.report-head__meta {
  font-size: var(--text-sm);
  margin-top: var(--space-1);
}

.report-head__demo {
  flex: 0 0 auto;
  font-size: var(--text-xs);
  color: var(--color-warning);
  background: var(--color-warning-soft);
  border: 1px solid color-mix(in srgb, var(--color-warning) 30%, transparent);
  border-radius: 999px;
  padding: 0.2rem 0.7rem;
}

.report-missing {
  padding: var(--space-6);
}

.report-missing__title {
  font-size: var(--text-xl);
  font-weight: 700;
  margin: var(--space-2) 0 var(--space-3);
}

.button-link {
  display: inline-block;
  margin-top: var(--space-4);
  padding: var(--space-2) var(--space-4);
  border-radius: var(--radius-md);
  background: var(--color-accent);
  color: var(--color-accent-contrast);
  font-size: var(--text-sm);
  font-weight: 600;
}

@media (max-width: 767px) {
  .report-head {
    flex-direction: column;
    gap: var(--space-2);
  }
}
</style>
