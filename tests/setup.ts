import { beforeEach } from 'vitest'

import { installMatchMedia, resetViewport } from './helpers/viewport'

beforeEach(() => {
  installMatchMedia()
  resetViewport()
  window.localStorage.clear()
  document.documentElement.dataset.theme = 'light'
})
