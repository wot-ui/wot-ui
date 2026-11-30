import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  createIndexBarMeasureController,
  resolveIndexAnchorMeasure,
  resolveIndexBarLayout,
  resolveIndexBarSidebar
} from '../uni_modules/wot-ui-x/components/wd-index-bar/measure'

interface Selection {
  selector: string
  all: boolean
}

let selectors: Selection[] = []
let scopeUsed: unknown = null
let respond: ((selections: Selection[]) => unknown) | null = null
let answer: boolean

function stubQuery() {
  vi.stubGlobal('uni', {
    createSelectorQuery() {
      const query = {
        in(value: unknown) {
          scopeUsed = value
          return query
        },
        select(selector: string) {
          selectors.push({ selector, all: false })
          return { boundingClientRect: () => query }
        },
        selectAll(selector: string) {
          selectors.push({ selector, all: true })
          return { boundingClientRect: () => query }
        },
        exec(done: (result: unknown) => void) {
          if (!answer || !respond) return
          done(respond(selectors))
        }
      }
      return query
    }
  })
}

beforeEach(() => {
  selectors = []
  scopeUsed = null
  answer = true
  respond = (list) => list.map(() => ({ top: 0, left: 0, width: 100, height: 20 }))
  stubQuery()
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('IndexBar 测量：结果解析', () => {
  it('布局要求可见视口与有限内容高度', () => {
    expect(resolveIndexBarLayout({ top: 10, width: 300, height: 400 }, { top: 10, width: 300, height: 1200 })).toEqual({
      viewport: { top: 10, width: 300, height: 400, left: undefined },
      contentHeight: 1200
    })
    expect(resolveIndexBarLayout({ top: 10, width: 300, height: 0 }, { height: 1200 })).toBeNull()
    expect(resolveIndexBarLayout({ top: 10, height: 400 }, null)).toBeNull()
    expect(resolveIndexBarLayout({ top: 10, height: 400 }, { height: -1 })).toBeNull()
  })

  it('侧栏要求有效 top 与首项高度；空项返回 null', () => {
    expect(resolveIndexBarSidebar({ top: 100, height: 200 }, [{ height: 18 }, { height: 18 }])).toEqual({ top: 100, itemHeight: 18 })
    expect(resolveIndexBarSidebar({ top: 100, height: 200 }, [])).toBeNull()
    expect(resolveIndexBarSidebar({ top: 100, height: 200 }, [{ height: 0 }])).toBeNull()
    expect(resolveIndexBarSidebar(null, [{ height: 18 }])).toBeNull()
  })

  it('锚点测量保留 top/height/width，零高或 NaN 为 null', () => {
    expect(resolveIndexAnchorMeasure({ top: 42, height: 18, width: 300 })).toEqual({ top: 42, height: 18, width: 300 })
    expect(resolveIndexAnchorMeasure({ top: 42, height: 0, width: 300 })).toBeNull()
    expect(resolveIndexAnchorMeasure({ top: Number.NaN, height: 18 })).toBeNull()
  })
})

describe('IndexBar 测量：请求、超时与清理', () => {
  it('父级测量自身容器/内容并传入 scope', async () => {
    const scope = { proxy: true }
    const controller = createIndexBarMeasureController(scope)
    respond = () => [
      { top: 0, width: 300, height: 400 },
      { top: 0, width: 300, height: 900 }
    ]
    await expect(controller.layout('bar', 'content')).resolves.toEqual({
      viewport: { top: 0, width: 300, height: 400, left: undefined },
      contentHeight: 900
    })
    expect(scopeUsed).toBe(scope)
    expect(selectors.map((item) => item.selector)).toEqual(['#bar', '#content'])
  })

  it('Anchor 只查询自身 id，不跨组件选择子项', async () => {
    const controller = createIndexBarMeasureController({})
    respond = () => [{ top: 30, width: 300, height: 18 }]
    await expect(controller.anchor('wot-index-bar-anchor-1')).resolves.toEqual({ top: 30, width: 300, height: 18 })
    expect(selectors).toEqual([{ selector: '#wot-index-bar-anchor-1', all: false }])
  })

  it('500ms 无回调按失败结算，迟到结果不覆盖', async () => {
    vi.useFakeTimers()
    const controller = createIndexBarMeasureController({})
    answer = false
    const pending = controller.layout('bar', 'content')
    await vi.advanceTimersByTimeAsync(500)
    await expect(pending).resolves.toBeNull()
    controller.dispose()
  })

  it('dispose 立即结算在途请求，之后的请求直接 null', async () => {
    const controller = createIndexBarMeasureController({})
    answer = false
    const pending = controller.anchor('a')
    controller.dispose()
    await expect(pending).resolves.toBeNull()
    await expect(controller.anchor('a')).resolves.toBeNull()
  })

  it('查询 API 缺失或抛错时返回 null，不伪造零矩形', async () => {
    vi.unstubAllGlobals()
    vi.stubGlobal('uni', {})
    const missing = createIndexBarMeasureController({})
    await expect(missing.anchor('a')).resolves.toBeNull()

    vi.stubGlobal('uni', {
      createSelectorQuery() {
        throw new Error('boom')
      }
    })
    const broken = createIndexBarMeasureController({})
    await expect(broken.layout('bar', 'content')).resolves.toBeNull()
  })
})
