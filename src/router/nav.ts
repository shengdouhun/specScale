import { REPORT_INDEX } from '@/data/reports'

export interface NavItem {
  /** 与路由 name 对应，用于判定选中态。 */
  name: string
  label: string
  to: string
}

/** 报告入口指向第一份可用报告，避免出现无效链接。 */
const firstReport = REPORT_INDEX[0]?.ticker ?? '00914'

export const NAV_ITEMS: readonly NavItem[] = [
  { name: 'workbench', label: '工作台', to: '/' },
  { name: 'report', label: '尽调报告', to: `/report/${firstReport}` },
  { name: 'settings', label: '设置', to: '/settings' },
]
