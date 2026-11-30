const { defineCases, steps } = require('./helpers/assertions')
const { testCase, openFixture, textOf, captureAfterEach } = require('./helpers/page')

async function waitText(page, selector, expected) {
  await steps(page, [{ kind: 'text', selector, expected, timeout: 8000 }])
}
defineCases('count-down', [
  {
    id: 'count-down.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'text',
        selector: '.wd-count-down__text',
        expected: '01:05'
      }
    ]
  },
  {
    id: 'count-down.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'text',
        selector: '.wd-count-down__text',
        expected: '01:05'
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'text',
        selector: '.wd-count-down__text',
        expected: '01:30'
      }
    ]
  }
])

describe('CountDown 真实计时控制', () => {
  captureAfterEach('count-down-timer')
  testCase('[count-down.controls] 开始推进暂停保持恢复结束一次且重置不自启动', async () => {
    const page = await openFixture('count-down')
    await (await page.$('#kinetic')).tap()
    await waitText(page, '.wd-count-down__text', '00:05')
    await (await page.$('#start')).tap()
    const deadline = Date.now() + 5000
    let remaining = 5000
    while (Date.now() < deadline) {
      remaining = Number(await textOf(page, '#remaining'))
      if (remaining < 5000 && remaining > 0) break
      await page.waitFor(100)
    }
    expect(remaining).toBeGreaterThan(0)
    expect(remaining).toBeLessThan(5000)
    await (await page.$('#pause')).tap()
    const paused = await textOf(page, '#remaining')
    const pausedText = await textOf(page, '.wd-count-down__text')
    await page.waitFor(1200)
    expect(await textOf(page, '#remaining')).toBe(paused)
    expect(await textOf(page, '.wd-count-down__text')).toBe(pausedText)
    await waitText(page, '#finishes', 'finishes:0')
    await (await page.$('#start')).tap()
    await waitText(page, '#finishes', 'finishes:1')
    await waitText(page, '#remaining', '0')
    await waitText(page, '.wd-count-down__text', '00:00')
    await page.waitFor(250)
    await waitText(page, '#finishes', 'finishes:1')
    await (await page.$('#reset')).tap()
    await waitText(page, '.wd-count-down__text', '00:05')
    await page.waitFor(1200)
    await waitText(page, '.wd-count-down__text', '00:05')
    await waitText(page, '#finishes', 'finishes:1')
    console.log('count-down controls', JSON.stringify({ paused, pausedText, reset: await textOf(page, '.wd-count-down__text') }))
  })
})
