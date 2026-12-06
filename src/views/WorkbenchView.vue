<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'

import { useViewport } from '@/composables/useViewport'
import { CATALOG, searchCatalog } from '@/data/reports'

const router = useRouter()
const { isReadonly } = useViewport()

const available = computed(() => CATALOG.filter((entry) => entry.hasReport))
const pending = computed(() => CATALOG.filter((entry) => !entry.hasReport))

const query = ref('')

const matched = computed(() => searchCatalog(query.value))

function submit(): void {
  const only = matched.value[0]
  if (matched.value.length === 1 && only) {
    void router.push(`/report/${only.hkCode}`)
  }
}

const steps = [
  { id: '01', name: '事实底座', description: '财报字段逐项溯源，标注可信度' },
  { id: '02', name: '并排评分', description: '同一套维度，各位老师各自的权重' },
  { id: '03', name: '分歧检测', description: '分差超过阈值的维度才进入辩论' },
  { id: '04', name: '圆桌裁决', description: '老师各自反驳，证据裁判追问依据' },
  { id: '05', name: '待验证', description: '留下下一步该查什么，而不是买入建议' },
]
</script>

<template>
  <div class="workbench">
    <section class="hero">
      <p class="eyebrow">工作台</p>
      <h1 class="hero__title">把一家公司，交给几位老师</h1>
      <p class="hero__lede muted">
        同一份财报，格雷厄姆看资产，巴菲特看护城河，费雪看成长。他们没有互相说服的义务，分歧才是你要读的部分。
      </p>
    </section>

    <section class="card start" aria-labelledby="catalog-title">
      <div class="section-head">
        <h2 id="catalog-title" class="section-title">A+H 标的池</h2>
        <span class="section-note">{{ available.length }} 只有报告 · 共 {{ CATALOG.length }} 只</span>
      </div>

      <form v-if="!isReadonly" class="search" @submit.prevent="submit">
        <input
          v-model="query"
          class="search__input"
          type="search"
          placeholder="输入股票名称或代码，例如 平安 / 00914 / 601318"
          autocomplete="off"
        />
        <button class="search__btn" type="submit">查找</button>
      </form>
      <p v-if="query && matched.length === 0" class="search__empty">
        标的池里没有匹配项。当前只覆盖 24 只 A+H，纯港资与 A 股暂不支持。
      </p>

      <ul class="catalog">
        <li v-for="entry in matched" :key="entry.hkCode">
          <RouterLink class="catalog__item" :to="`/report/${entry.hkCode}`">
            <span class="catalog__name">{{ entry.name }}</span>
            <span class="catalog__meta faint">
              <span class="num">{{ entry.hkCode }}</span> · {{ entry.industry }}
            </span>
          </RouterLink>
        </li>
      </ul>

      <p v-if="pending.length > 0" class="start__hint faint">
        另有 {{ pending.length }} 只标的缺少快照，暂不可查看。
      </p>
    </section>

    <section class="flow" aria-labelledby="flow-title">
      <div class="section-head">
        <h2 id="flow-title" class="section-title">一份报告要经过五步</h2>
      </div>
      <ol class="steps">
        <li v-for="step in steps" :key="step.id" class="step">
          <span class="step__id num">{{ step.id }}</span>
          <span class="step__name">{{ step.name }}</span>
          <span class="step__desc faint">{{ step.description }}</span>
        </li>
      </ol>
    </section>
  </div>
</template>

<style scoped>
.workbench {
  max-width: var(--content-max);
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
}

.hero {
  padding-top: var(--space-4);
}

.hero__title {
  font-size: var(--text-3xl);
  font-weight: 750;
  letter-spacing: -0.03em;
  line-height: 1.25;
  margin-top: var(--space-2);
}

.hero__lede {
  margin-top: var(--space-3);
  max-width: 62ch;
}

.start {
  padding: var(--space-5);
}

.search {
  display: flex;
  gap: var(--space-2);
  margin-bottom: var(--space-4);
}

.search__input {
  flex: 1;
  min-width: 0;
  padding: var(--space-2) var(--space-3);
  font-size: var(--text-sm);
  color: var(--color-text);
  background: var(--color-surface-2);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
}

.search__input:focus {
  border-color: var(--color-accent);
}

.search__btn {
  padding: var(--space-2) var(--space-4);
  border-radius: var(--radius-md);
  background: var(--color-accent);
  color: var(--color-accent-contrast);
  font-size: var(--text-sm);
  font-weight: 600;
}

.search__empty {
  margin-bottom: var(--space-3);
  font-size: var(--text-sm);
  color: var(--color-text-muted);
}

.catalog {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: var(--space-2);
}

.catalog__item {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface-2);
  transition: border-color 0.15s ease, background-color 0.15s ease;
}

.catalog__item:hover {
  border-color: var(--color-accent);
  background: var(--color-accent-soft);
}

.catalog__name {
  font-size: var(--text-sm);
  font-weight: 600;
}

.catalog__meta {
  font-size: var(--text-xs);
}

.start__hint {
  margin-top: var(--space-3);
  font-size: var(--text-xs);
}

.steps {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: var(--space-3);
}

.step {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  padding: var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
}

.step__id {
  font-size: var(--text-xs);
  color: var(--color-accent);
  font-weight: 700;
}

.step__name {
  font-size: var(--text-sm);
  font-weight: 650;
}

.step__desc {
  font-size: var(--text-xs);
}

@media (max-width: 767px) {
  .hero__title {
    font-size: var(--text-2xl);
  }
}
</style>
