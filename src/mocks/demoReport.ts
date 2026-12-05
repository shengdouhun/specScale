import type { ReportDocument } from '@/types/report'

/**
 * 演示数据。公司与数字均为虚构，仅用于验证报告渲染契约。
 * 真实数据由 `fact-base` 与 `scorecard-engine` 两个变更接入。
 */
export const demoReport: ReportDocument = {
  schemaVersion: 1,
  ticker: 'DEMO',
  companyName: '示例控股',
  asOf: '2025-12-31',
  conclusion: {
    summary:
      '资产端便宜是三家共识，分歧集中在两件事：折价是不是真的，以及成长值不值这个价。格雷厄姆因为商誉占比触发否决，巴菲特给观察，费雪认为成长被报表低估。三位老师没有互相说服，但都同意下一步该查同一组数据。',
    masters: [
      {
        masterId: 'graham',
        verdict: 'reject',
        oneLiner: '折价够厚，但商誉占了净资产的四成，清算视角站不住。',
      },
      {
        masterId: 'buffett',
        verdict: 'watch',
        oneLiner: '护城河看得见，增量资本回报还没跟上，等一个更好的价格。',
      },
      {
        masterId: 'fisher',
        verdict: 'pass',
        oneLiner: '研发与客户留存连续三年上行，报表把成长记成了费用。',
      },
    ],
  },
  scorecards: [
    {
      masterId: 'graham',
      dimensions: [
        {
          dimensionId: 'asset-discount',
          score: 88,
          confidence: 0.94,
          factRefs: ['bs.equity', 'bs.cash'],
        },
        {
          dimensionId: 'moat',
          score: 58,
          confidence: 0.78,
          factRefs: ['is.revenue', 'bs.goodwill'],
        },
        {
          dimensionId: 'growth',
          score: 30,
          confidence: 0.86,
          factRefs: ['is.revenue', 'cf.capex'],
        },
        {
          dimensionId: 'management',
          score: 48,
          confidence: 0.71,
          factRefs: ['note.dividend_history'],
        },
        {
          dimensionId: 'price',
          score: 42,
          confidence: 0.95,
          factRefs: ['bs.equity', 'is.eps'],
        },
      ],
      vetoes: [
        { ruleId: 'goodwill-over-30pct', triggered: true, factRef: 'bs.goodwill' },
        { ruleId: 'current-ratio-below-2', triggered: false, factRef: 'bs.current_ratio' },
      ],
    },
    {
      masterId: 'buffett',
      dimensions: [
        {
          dimensionId: 'asset-discount',
          score: 46,
          confidence: 0.9,
          factRefs: ['bs.equity', 'bs.cash'],
        },
        {
          dimensionId: 'moat',
          score: 74,
          confidence: 0.82,
          factRefs: ['is.revenue', 'is.rd_expense'],
        },
        {
          dimensionId: 'growth',
          score: 62,
          confidence: 0.84,
          factRefs: ['is.revenue', 'cf.capex'],
        },
        {
          dimensionId: 'management',
          score: 70,
          confidence: 0.75,
          factRefs: ['note.dividend_history', 'note.related_party'],
        },
        {
          dimensionId: 'price',
          score: 38,
          confidence: 0.93,
          factRefs: ['is.eps', 'bs.equity'],
        },
      ],
      vetoes: [
        { ruleId: 'roic-below-wacc', triggered: false, factRef: 'is.operating_profit' },
      ],
    },
    {
      masterId: 'fisher',
      dimensions: [
        {
          dimensionId: 'asset-discount',
          score: 28,
          confidence: 0.88,
          factRefs: ['bs.equity', 'bs.cash'],
        },
        {
          dimensionId: 'moat',
          score: 80,
          confidence: 0.8,
          factRefs: ['is.revenue', 'is.rd_expense'],
        },
        {
          dimensionId: 'growth',
          score: 84,
          confidence: 0.83,
          factRefs: ['is.revenue', 'is.rd_expense'],
        },
        {
          dimensionId: 'management',
          score: 78,
          confidence: 0.72,
          factRefs: ['note.related_party'],
        },
        {
          dimensionId: 'price',
          score: 22,
          confidence: 0.9,
          factRefs: ['is.eps', 'bs.equity'],
        },
      ],
      vetoes: [{ ruleId: 'single-customer-over-50pct', triggered: false }],
    },
  ],
  divergence: [
    {
      dimensionId: 'asset-discount',
      spread: 60,
      masterScores: [
        { masterId: 'graham', score: 88 },
        { masterId: 'buffett', score: 46 },
        { masterId: 'fisher', score: 28 },
      ],
    },
    {
      dimensionId: 'growth',
      spread: 54,
      masterScores: [
        { masterId: 'graham', score: 30 },
        { masterId: 'buffett', score: 62 },
        { masterId: 'fisher', score: 84 },
      ],
    },
    {
      dimensionId: 'management',
      spread: 30,
      masterScores: [
        { masterId: 'graham', score: 48 },
        { masterId: 'buffett', score: 70 },
        { masterId: 'fisher', score: 78 },
      ],
    },
  ],
  debate: [
    {
      divergenceId: 'asset-discount',
      speakerId: 'graham',
      stance: 'challenge',
      text: '按清算视角，折价是够厚的。但问题不在便宜，而在便宜之后资产会不会继续缩水，商誉这一项必须先从净资产里拿掉。',
      factRefs: ['bs.equity', 'bs.goodwill'],
    },
    {
      divergenceId: 'asset-discount',
      speakerId: 'fisher',
      stance: 'response',
      text: '折价来自市场对增长的怀疑。研发投入和客户留存连续三年上行，这部分资产在报表上被记成了费用，账面当然显得重。',
      factRefs: ['is.rd_expense', 'is.revenue'],
    },
    {
      divergenceId: 'asset-discount',
      speakerId: 'referee',
      stance: 'arbitrate',
      text: '两位在给不同的东西定价：一个按账面，一个按再生成本。裁决需要一项新数据——近三年资本开支里维护性部分的占比。',
      factRefs: ['cf.capex'],
    },
    {
      divergenceId: 'growth',
      speakerId: 'buffett',
      stance: 'challenge',
      text: '增长是真的，但增量资本回报没有同步抬升。规模变大之后，这条护城河是在变深，还是在变成一个资本黑洞？',
      factRefs: ['is.operating_profit', 'cf.capex'],
    },
    {
      divergenceId: 'growth',
      speakerId: 'fisher',
      stance: 'response',
      text: '回报率滞后于增长是投入期的常态。关键看新客户的获取成本是否还在下降，只要这条还在改善，我就愿意等。',
      factRefs: ['is.revenue'],
    },
    {
      divergenceId: 'growth',
      speakerId: 'referee',
      stance: 'arbitrate',
      text: '需要把新增产能的回报单独拆出来。用整体回报率论证局部投入，双方都会得出自己想看到的结论。',
      factRefs: ['cf.capex', 'is.operating_profit'],
    },
    {
      divergenceId: 'management',
      speakerId: 'graham',
      stance: 'challenge',
      text: '过去三年两次调整分红政策，股东回报的可预测性在下降。对以股息为安全边际的人来说，这是硬伤。',
      factRefs: ['note.dividend_history'],
    },
    {
      divergenceId: 'management',
      speakerId: 'fisher',
      stance: 'response',
      text: '分红波动来自扩张节奏。管理层把利润留在能产生更高回报的地方，这在我看来是加分项，不是减分项。',
      factRefs: ['note.dividend_history', 'is.operating_profit'],
    },
    {
      divergenceId: 'management',
      speakerId: 'referee',
      stance: 'arbitrate',
      text: '需要拆出留存利润的实际再投资回报。否则「留在公司更好」只是一句叙事，不是证据。',
      factRefs: ['is.operating_profit'],
    },
  ],
  hypotheses: [
    {
      id: 'H1',
      question: '维护性资本开支占资本开支总额的比例是否低于 40%？',
      whyItMatters: '决定资产折价是真实的现金，还是账面上的数字。',
    },
    {
      id: 'H2',
      question: '新增客户的获取成本是否连续两年下降？',
      whyItMatters: '费雪的成长论证成立与否，几乎完全取决于这一条。',
    },
    {
      id: 'H3',
      question: '大股东近三年是否有供股、大比例配售或减持？',
      whyItMatters: '港股深度价值的第一杀手，属于一票否决级证据。',
    },
  ],
}
