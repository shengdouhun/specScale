<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'

import ReportBody from '@/components/report/ReportBody.vue'
import { findReport, REPORT_INDEX } from '@/data/reports'

const route = useRoute()

const ticker = computed(() => String(route.params.ticker ?? '').toUpperCase())
const report = computed(() => findReport(ticker.value))
const available = computed(() => REPORT_INDEX.slice(0, 8))
</script>

<template>
  <div class="report-view">
    <template v-if="report">
      <header class="report-head">
        <div>
          <p class="eyebrow">尽调报告</p>
          <h1 class="report-head__name">{{ report.companyName }}</h1>
          <p class="report-head__meta muted">
            <span class="num">{{ report.ticker }}</span> · 数据截止 {{ report.asOf }}
          </p>
        </div>
        <span class="report-head__demo">事实 · 评分 · 行情</span>
      </header>

      <ReportBody :document="report" />
    </template>

    <section v-else class="card report-missing">
      <p class="eyebrow">尽调报告</p>
      <h1 class="report-missing__title">暂无 {{ ticker }} 的报告</h1>
      <p class="muted">
        报告由事实、评分、行情三份快照组合而成。这个代码还没有构建报告，或者不在 A+H 标的池里。
      </p>
      <ul class="report-missing__list">
        <li v-for="item in available" :key="item.ticker">
          <RouterLink class="report-missing__link" :to="`/report/${item.ticker}`">
            <span>{{ item.companyName }}</span>
            <span class="num faint">{{ item.ticker }}</span>
          </RouterLink>
        </li>
      </ul>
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
  color: var(--color-accent);
  background: var(--color-accent-soft);
  border: 1px solid color-mix(in srgb, var(--color-accent) 24%, transparent);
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

.report-missing__list {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: var(--space-2);
  margin-top: var(--space-4);
}

.report-missing__link {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--space-2);
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  font-size: var(--text-sm);
}

.report-missing__link:hover {
  background: var(--color-surface-2);
  border-color: var(--color-border-strong);
}

@media (max-width: 767px) {
  .report-head {
    flex-direction: column;
    gap: var(--space-2);
  }
}
</style>
