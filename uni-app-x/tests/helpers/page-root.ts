import { config } from '@vue/test-utils'
import { afterEach, beforeEach } from 'vitest'

/** 在 jsdom 中模拟页面查找，父子关系仍来自实际挂载的 DOM。 */
export function mockPageRoot(isMeasurable: () => boolean = () => true) {
  let previous: typeof config.global.config.globalProperties
  beforeEach(() => {
    previous = config.global.config.globalProperties
    config.global.config.globalProperties = {
      ...previous,
      $page: {
        getElementById(id: string) {
          const element = document.getElementById(id)
          return (
            element && {
              parentElement: element.parentElement,
              getBoundingClientRect: () => ({ width: isMeasurable() ? 390 : 0, height: 800 })
            }
          )
        }
      }
    }
  })
  afterEach(() => {
    config.global.config.globalProperties = previous
  })
}
