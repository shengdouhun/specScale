export interface NavItem {
  /** 与路由 name 对应，用于判定选中态。 */
  name: string
  label: string
  to: string
}

export const NAV_ITEMS: readonly NavItem[] = [
  { name: 'workbench', label: '工作台', to: '/' },
  { name: 'report', label: '尽调报告', to: '/report/DEMO' },
  { name: 'settings', label: '设置', to: '/settings' },
]
