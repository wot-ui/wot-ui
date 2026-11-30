const { defineCases } = require('./helpers/assertions')
const { testCase, openFixture, waitText, textOf, captureAfterEach } = require('./helpers/page')
defineCases('count-to', [
  {
    id: 'count-to.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'text',
        selector: '.wd-count-to__main-text',
        expected: '1,234.50'
      }
    ]
  },
  {
    id: 'count-to.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'text',
        selector: '.wd-count-to__main-text',
        expected: '1,234.50'
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'text',
        selector: '.wd-count-to__main-text',
        expected: '-25.50'
      }
    ]
  }
])

describe('CountTo 真实动画控制', () => {
  captureAfterEach('count-to-animation')
  testCase('[count-to.controls] 线性动画推进暂停保持恢复结束一次且重置返回起值', async () => {
    const page = await openFixture('count-to')
    await (await page.$('#kinetic')).tap()
    await waitText(page, '.wd-count-to__main-text', '0.00')
    await waitText(page, '#finishes', 'finishes:0')
    await (await page.$('#start')).tap()
    const deadline = Date.now() + 3000
    let current = 0
    while (Date.now() < deadline) {
      current = Number(await textOf(page, '.wd-count-to__main-text'))
      if (current > 0 && current < 100) break
      await page.waitFor(100)
    }
    expect(current).toBeGreaterThan(0)
    expect(current).toBeLessThan(100)
    await (await page.$('#pause')).tap()
    const paused = await textOf(page, '.wd-count-to__main-text')
    await page.waitFor(400)
    expect(await textOf(page, '.wd-count-to__main-text')).toBe(paused)
    await waitText(page, '#finishes', 'finishes:0')
    await (await page.$('#start')).tap()
    await waitText(page, '.wd-count-to__main-text', '100.00')
    await waitText(page, '#finishes', 'finishes:1')
    await page.waitFor(250)
    await waitText(page, '#finishes', 'finishes:1')
    await (await page.$('#reset')).tap()
    await waitText(page, '.wd-count-to__main-text', '0.00')
    await page.waitFor(400)
    await waitText(page, '.wd-count-to__main-text', '0.00')
    console.log('count-to controls', JSON.stringify({ first: current, paused, finishes: await textOf(page, '#finishes') }))
  })
})
