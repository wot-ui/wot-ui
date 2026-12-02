const { testCase, openFixture, waitText, captureAfterEach } = require('./helpers/page')
const { steps } = require('./helpers/assertions')

async function expectLine(page, index, count) {
  const deadline = Date.now() + 6000
  let observed
  while (Date.now() < deadline) {
    const line = await page.$('.wd-tabs__line')
    const nav = await page.$('.wd-tabs__nav')
    const width = (await nav.size()).width
    observed = { left: Number.parseFloat(await line.style('left')), width: (await line.size()).width, opacity: await line.style('opacity') }
    if (Math.abs(observed.left - (width * (index + 0.5)) / count) <= 2 && Math.abs(observed.width - 24) <= 1 && Number(observed.opacity) === 1) {
      console.log('tabs measured indicator', JSON.stringify({ index, count, navWidth: width, ...observed }))
      return
    }
    await page.waitFor(100)
  }
  throw new Error(`Tabs indicator actual geometry mismatch ${JSON.stringify(observed)}`)
}

captureAfterEach('tabs')

describe('Tabs 目标页面冒烟', () => {
  testCase('[tabs.disabled] 切换到 B，点击禁用 C 后仍保持 B', async () => {
    const page = await openFixture('tabs')
    const tabs = (await page.$('.wd-tabs')) || (await page.$('wd-tabs'))
    expect(tabs).not.toBeNull()
    await page.waitFor(async () => (await tabs.$$('.wd-tabs__nav-item')).length === 3)
    const items = await tabs.$$('.wd-tabs__nav-item')
    await items[1].tap()
    await waitText(page, '#tabs-state', 'active:b;disabled:0')
    await items[2].tap()
    await waitText(page, '#tabs-state', 'active:b;disabled:1')
  })

  testCase('[tabs.external] 父级切换显示 B 面板，点击 A 后恢复 A 面板', async () => {
    const page = await openFixture('tabs')
    const tabs = (await page.$('.wd-tabs')) || (await page.$('wd-tabs'))
    expect(tabs).not.toBeNull()
    await page.waitFor(async () => (await tabs.$$('.wd-tabs__nav-item')).length === 3)
    const panels = await page.$$('.wd-tab')
    expect(panels).toHaveLength(3)
    const a = await panels[0].$('.wd-tab__body')
    expect(a).not.toBeNull()
    expect(await a.style('display')).toBe('flex')
    await (await page.$('#select-b')).tap()
    await waitText(page, '#tabs-state', 'active:b;disabled:0')
    await page.waitFor(async () => (await panels[1].$('.wd-tab__body')) !== null)
    const b = await panels[1].$('.wd-tab__body')
    expect(await a.style('display')).toBe('none')
    expect(await b.style('display')).toBe('flex')
    expect(await (await b.$('text')).text()).toBe('Panel B')
    await (await tabs.$$('.wd-tabs__nav-item'))[0].tap()
    await waitText(page, '#tabs-state', 'active:a;disabled:0')
    expect(await a.style('display')).toBe('flex')
    expect(await b.style('display')).toBe('none')
  })

  testCase('[tabs.dynamic-order] 首次懒挂载切回保留内容重排改名禁用更新与指示线位置一致', async () => {
    const page = await openFixture('tabs')
    await steps(page, [
      { kind: 'count', selector: '#panel-counter', expected: 0 },
      { kind: 'tap', selector: '.wd-tabs__nav-item', index: 1 },
      { kind: 'text', selector: '#tabs-state', expected: 'active:b;disabled:0' },
      { kind: 'text', selector: '#last-change', expected: 'change:1:b' },
      { kind: 'tap', selector: '#panel-counter' },
      { kind: 'text', selector: '#panel-counter', expected: 'count:1' }
    ])
    await expectLine(page, 1, 3)
    await steps(page, [
      { kind: 'tap', selector: '.wd-tabs__nav-item', index: 0 },
      { kind: 'style', selector: '.wd-tab__body', index: 1, property: 'display', expected: 'none' },
      { kind: 'tap', selector: '.wd-tabs__nav-item', index: 1 },
      { kind: 'text', selector: '#panel-counter', expected: 'count:1' },
      { kind: 'tap', selector: '.wd-tabs__nav-item', index: 0 },
      { kind: 'tap', selector: '#reorder' },
      { kind: 'text', selector: '.wd-tabs__nav-item', index: 0, expected: 'Beta' },
      { kind: 'tap', selector: '.wd-tabs__nav-item', index: 0 },
      { kind: 'text', selector: '#tabs-state', expected: 'active:b2;disabled:0' },
      { kind: 'text', selector: '#last-change', expected: 'change:0:b2' },
      { kind: 'text', selector: '#panel-counter', expected: 'count:1' }
    ])
    await expectLine(page, 0, 3)
    await steps(page, [
      { kind: 'tap', selector: '.wd-tabs__nav-item', index: 2 },
      { kind: 'text', selector: '#tabs-state', expected: 'active:b2;disabled:1' },
      { kind: 'tap', selector: '#enable-c' },
      { kind: 'tap', selector: '.wd-tabs__nav-item', index: 2 },
      { kind: 'text', selector: '#tabs-state', expected: 'active:c;disabled:1' },
      { kind: 'text', selector: '#last-change', expected: 'change:2:c' },
      { kind: 'tap', selector: '#remove-b' },
      { kind: 'count', selector: '.wd-tabs__nav-item', expected: 2 },
      { kind: 'count', selector: '#panel-counter', expected: 0 },
      { kind: 'tap', selector: '.wd-tabs__nav-item', index: 0 },
      { kind: 'text', selector: '#tabs-state', expected: 'active:a;disabled:1' },
      { kind: 'text', selector: '#last-change', expected: 'change:0:a' }
    ])
    await expectLine(page, 0, 2)
  })
})

const isDevice = () => ['ios', 'android'].includes(process.env.UNI_OS_NAME)

// 第一次点击前记录页面顶部偏移，软键盘出现后只重新测控件位置。
const screenInsets = new WeakMap()
async function screenRect(page, id) {
  const rect = await page.callMethod('measureControl', id)
  expect(rect).toBeTruthy()
  expect(rect.width).toBeGreaterThan(0)
  expect(rect.height).toBeGreaterThan(0)
  if (!screenInsets.has(page)) {
    const info = await program.systemInfo()
    const viewport = await page.size()
    screenInsets.set(page, info.screenHeight - viewport.height)
  }
  return { ...rect, top: rect.top + screenInsets.get(page) }
}

async function tapControl(page, id) {
  if (isDevice()) {
    const rect = await screenRect(page, id)
    await program.device.tap(rect.left + rect.width / 2, rect.top + rect.height / 2)
  } else {
    await (await page.$('#' + id)).tap()
  }
}

async function swipePanel(page, id, reverse) {
  if (isDevice()) {
    const rect = await screenRect(page, id)
    const left = rect.left + rect.width * 0.2
    const right = rect.left + rect.width * 0.8
    const y = rect.top + rect.height / 2
    console.log('Tabs device swipe', { id, left, right, y, reverse })
    await program.device.swipe(reverse ? left : right, y, reverse ? right : left, y, { duration: 400 })
    return
  }
  // 小程序和 Web 的自动化接口在页面元素上派发触摸序列。
  const panel = await page.$('.wd-tabs__panels')
  const start = { identifier: 1, clientX: reverse ? 50 : 200, clientY: 100, pageX: reverse ? 50 : 200, pageY: 100 }
  const end = { ...start, clientX: reverse ? 200 : 50, pageX: reverse ? 200 : 50 }
  await panel.touchstart({ touches: [start], changedTouches: [start] })
  await panel.touchmove({ touches: [end], changedTouches: [end] })
  await panel.touchend({ touches: [], changedTouches: [end] })
}

describe('Tabs 导航与表单面板', () => {
  testCase('[tabs.sticky-map] 导航吸顶后打开地图，禁用项保留地图，选择摘要后收起', async () => {
    const page = await openFixture('tabs-interactions')
    await steps(page, [
      { kind: 'tap', selector: '#scroll-down' },
      { kind: 'style', selector: '.wd-tabs__header', property: 'position', expected: 'fixed', timeout: 8000 }
    ])
    expect(Number(await (await page.$('#scroll-state')).text())).toBeGreaterThan(152)
    const header = await page.$('.wd-tabs__header')
    const top = Number.parseFloat(await header.style('top'))
    if (process.env.UNI_PLATFORM !== 'h5') expect(top).toBeCloseTo(8, 0)
    await steps(page, [
      { kind: 'tap', selector: '.wd-tabs__map-btn' },
      { kind: 'text', selector: '.wd-tabs__map-title', expected: '订单导航' },
      { kind: 'tap', selector: '.wd-tabs__map-nav-item', index: 2 },
      { kind: 'text', selector: '#tab-events', expected: 'form;changes:0;disabled:1' },
      { kind: 'laidOut', selector: '.wd-tabs__map-body', expected: true },
      { kind: 'tap', selector: '.wd-tabs__map-nav-item', index: 1 },
      { kind: 'text', selector: '#tab-events', expected: 'summary;changes:1;disabled:1' },
      { kind: 'count', selector: '.wd-tabs__map-body', expected: 0 },
      { kind: 'count', selector: '.wd-tabs__mask', expected: 0 },
      { kind: 'laidOut', selector: '#summary-panel', expected: true }
    ])
  })

  testCase('[tabs.title-badge] 标题徽标从数字更新为截断值，隐藏后恢复', async () => {
    const page = await openFixture('tabs-interactions')
    await steps(page, [
      { kind: 'text', selector: '.wd-badge__text', expected: '3' },
      { kind: 'tap', selector: '#badge-update' },
      { kind: 'text', selector: '#badge-config', expected: '12/false' },
      { kind: 'text', selector: '.wd-badge__text', expected: '9+' },
      { kind: 'tap', selector: '#badge-hide' },
      { kind: 'count', selector: '.wd-badge__content', expected: 0 },
      { kind: 'tap', selector: '#badge-hide' },
      { kind: 'text', selector: '.wd-badge__text', expected: '9+' },
      { kind: 'text', selector: '#tab-events', expected: 'form;changes:0;disabled:0' }
    ])
  })

  testCase('[tabs.form-swipe] 输入并保存备注，双向滑动高矮面板并点击面板内按钮', async () => {
    const page = await openFixture('tabs-interactions')
    const panels = await page.$('.wd-tabs__panels')
    const tall = (await panels.size()).height
    expect(tall).toBeGreaterThanOrEqual(750)
    const input = await page.$('#order-input')
    if (isDevice()) {
      await tapControl(page, 'order-input')
      await waitText(page, '#focus-state', 'focus:true')
      if (process.env.UNI_OS_NAME === 'ios') await program.device.keyboard.input('tabs42')
      else await program.adbCommand('input text tabs42')
    } else {
      await input.input('tabs42')
    }
    await waitText(page, '#form-state', '备注:tabs42;保存:;次数:0')
    await tapControl(page, 'save-order')
    await waitText(page, '#form-state', '备注:tabs42;保存:tabs42;次数:1')
    await swipePanel(page, 'form-grip', false)
    await waitText(page, '#tab-events', 'summary;changes:1;disabled:0')
    await page.waitFor(async () => {
      const height = (await panels.size()).height
      return height >= 160 && height < 210
    })
    await tapControl(page, 'summary-action')
    await waitText(page, '#summary-state', '确认:1')
    await swipePanel(page, 'summary-grip', true)
    await waitText(page, '#tab-events', 'form;changes:2;disabled:0')
    await waitText(page, '#form-state', '备注:tabs42;保存:tabs42;次数:1')
    await page.waitFor(async () => Math.abs((await panels.size()).height - tall) <= 2)
  })
})
