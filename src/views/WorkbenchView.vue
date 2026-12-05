<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'

import { useViewport } from '@/composables/useViewport'
import { demoReport } from '@/mocks/demoReport'

const router = useRouter()
const { isReadonly } = useViewport()

const ticker = ref(demoReport.ticker)

function submit(): void {
  const value = ticker.value.trim().toUpperCase()
  if (!value) {
    return
  }
  void router.push(`/report/${encodeURIComponent(value)}`)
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

    <section v-if="!isReadonly" class="card start">
      <form class="start__form" @submit.prevent="submit">
        <label class="start__label" for="ticker">公司代码</label>
        <div class="start__row">
          <input
            id="ticker"
            v-model="ticker"
            class="start__input num"
            type="text"
            inputmode="text"
            autocomplete="off"
            spellcheck="false"
            placeholder="例如 DEMO"
          />
          <button class="start__submit" type="submit">生成尽调报告</button>
        </div>
        <p class="start__hint faint">
          C1 阶段只有一只演示标的（<span class="num">{{ demoReport.ticker }}</span>），
          其它代码会提示暂无数据。
        </p>
      </form>
    </section>

    <section v-else class="card start">
      <p class="start__readonly">
        移动端为只读视图。发起分析请到桌面端，或直接查看已有的演示报告。
      </p>
      <RouterLink class="start__link" :to="`/report/${demoReport.ticker}`">
        查看演示报告
      </RouterLink>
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

.start__label {
  display: block;
  font-size: var(--text-sm);
  font-weight: 600;
  margin-bottom: var(--space-2);
}

.start__row {
  display: flex;
  gap: var(--space-2);
}

.start__input {
  flex: 1;
  min-width: 0;
  padding: var(--space-2) var(--space-3);
  font-size: var(--text-base);
  color: var(--color-text);
  background: var(--color-surface-2);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
}

.start__input:focus {
  border-color: var(--color-accent);
}

.start__submit {
  padding: var(--space-2) var(--space-4);
  border-radius: var(--radius-md);
  background: var(--color-accent);
  color: var(--color-accent-contrast);
  font-size: var(--text-sm);
  font-weight: 600;
  white-space: nowrap;
}

.start__hint {
  margin-top: var(--space-2);
  font-size: var(--text-xs);
}

.start__readonly {
  font-size: var(--text-sm);
  color: var(--color-text-muted);
}

.start__link {
  display: inline-block;
  margin-top: var(--space-3);
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--color-accent);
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

  .start__row {
    flex-direction: column;
  }
}
</style>
