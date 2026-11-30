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

describe('Tabs 目标页面冒烟', () => {
  captureAfterEach('tabs')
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
