<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'

import ReportBody from '@/components/report/ReportBody.vue'
import { loadCredentials, toLlmConfig } from '@/core/llm/credentials'
import { generateDebate } from '@/core/llm/debate'
import { clearLocalDebate, loadEvidence, loadLocalDebate, saveLocalDebate } from '@/data/local'
import { findReport, REPORT_INDEX } from '@/data/reports'
import { buildReportHints } from '@/core/report/hints'
import { useRuntimeReportStore } from '@/stores/runtimeReport'
import type { DebateEntry } from '@/types/report'

const route = useRoute()

const runtime = useRuntimeReportStore()
const ticker = computed(() => String(route.params.ticker ?? '').toUpperCase())
const report = computed(() => runtime.get(ticker.value) ?? findReport(ticker.value))
const available = computed(() => REPORT_INDEX.slice(0, 8))

const localDebate = ref<DebateEntry[]>([])
const generating = ref(false)
const message = ref('')

watch(
  ticker,
  (value) => {
    localDebate.value = loadLocalDebate(value)
    message.value = ''
  },
  { immediate: true },
)

const hints = computed(() => {
  const evidence = runtime.getEvidence(ticker.value)
  if (!evidence) return []
  return buildReportHints(evidence.facts.company.industry, evidence.market.currency)
})

const displayed = computed(() => {
  const base = report.value
  if (!base) return null
  const merged = new Map<string, DebateEntry>()
  for (const entry of base.debate) {
    merged.set(`${entry.divergenceId}|${entry.speakerId}|${entry.stance}`, entry)
  }
  for (const entry of localDebate.value) {
    merged.set(`${entry.divergenceId}|${entry.speakerId}|${entry.stance}`, entry)
  }
  return { ...base, debate: [...merged.values()] }
})

async function generate(): Promise<void> {
  const credentials = loadCredentials()
  if (!credentials) {
    message.value = '请先到设置页填写模型凭据'
    return
  }
  if (!report.value) return

  generating.value = true
  message.value = '正在生成，通常需要十几秒…'
  try {
    const evidence = runtime.getEvidence(ticker.value) ?? (await loadEvidence(ticker.value))
    if (!evidence) {
      message.value = '缺少该标的的事实或行情数据'
      return
    }
    const result = await generateDebate(
      toLlmConfig(credentials),
      report.value,
      evidence.facts,
      evidence.market,
    )
    if (result.entries.length === 0) {
      message.value = `没有通过校验的发言：${result.rejected.join('；') || '模型未返回有效内容'}`
      return
    }
    localDebate.value = result.entries
    saveLocalDebate(ticker.value, result.entries)
    message.value =
      result.rejected.length > 0
        ? `已生成 ${result.entries.length} 条，丢弃 ${result.rejected.length} 条`
        : `已生成 ${result.entries.length} 条，保存在本机`
  } catch (error) {
    message.value = `生成失败：${error instanceof Error ? error.message : String(error)}`
  } finally {
    generating.value = false
  }
}

function clearGenerated(): void {
  clearLocalDebate(ticker.value)
  localDebate.value = []
  message.value = '已清除本机生成的内容'
}
</script>

<template>
  <div class="report-view">
    <template v-if="displayed">
      <header class="report-head">
        <div>
          <p class="eyebrow">尽调报告</p>
          <h1 class="report-head__name">{{ displayed.companyName }}</h1>
          <p class="report-head__meta muted">
            <span class="num">{{ displayed.ticker }}</span> · 数据截止 {{ displayed.asOf }}
          </p>
          <p v-for="hint in hints" :key="hint.id" class="report-head__note">{{ hint.text }}</p>
        </div>
        <span class="report-head__demo">事实 · 评分 · 行情</span>
      </header>

      <div v-if="displayed.divergence.length > 0" class="debate-bar">
        <button type="button" class="debate-bar__btn" :disabled="generating" @click="generate">
          {{ generating ? '生成中…' : '用我的 key 生成辩论' }}
        </button>
        <button
          v-if="localDebate.length > 0"
          type="button"
          class="debate-bar__btn debate-bar__btn--ghost"
          @click="clearGenerated"
        >
          清除本机内容
        </button>
        <span v-if="message" class="debate-bar__msg">{{ message }}</span>
      </div>

      <ReportBody :document="displayed" />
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
  margin-bottom: var(--space-4);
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

.report-head__note {
  margin-top: var(--space-1);
  font-size: var(--text-xs);
  color: var(--color-warning);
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

.debate-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
  margin-bottom: var(--space-4);
}

.debate-bar__btn {
  padding: var(--space-2) var(--space-4);
  border-radius: var(--radius-md);
  background: var(--color-accent);
  color: var(--color-accent-contrast);
  font-size: var(--text-sm);
  font-weight: 600;
}

.debate-bar__btn--ghost {
  background: transparent;
  color: var(--color-text-muted);
  border: 1px solid var(--color-border);
}

.debate-bar__btn:disabled {
  opacity: 0.6;
  cursor: default;
}

.debate-bar__msg {
  font-size: var(--text-xs);
  color: var(--color-text-muted);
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
