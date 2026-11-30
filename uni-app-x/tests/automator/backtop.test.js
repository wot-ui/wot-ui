const { defineCases, steps } = require('./helpers/assertions')
const { testCase, openFixture, textOf, captureAfterEach } = require('./helpers/page')
const fs = require('node:fs')
const path = require('node:path')
defineCases('backtop', [
  {
    id: 'backtop.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'style',
        selector: '.wd-backtop',
        property: 'display',
        expected: 'none'
      }
    ]
  },
  {
    id: 'backtop.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'style',
        selector: '.wd-backtop',
        property: 'display',
        expected: 'none'
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'style',
        selector: '.wd-backtop',
        property: 'display',
        expected: 'flex'
      },
      {
        kind: 'text',
        selector: '.wd-backtop__text',
        expected: '返回顶部'
      }
    ]
  }
])

describe('Backtop 实际页面回顶', () => {
  captureAfterEach('backtop-page-scroll')
  testCase('[backtop.actual-return] 页面滚动超过阈值后点击按钮实际回顶并隐藏', async () => {
    const page = await openFixture('backtop')
    await steps(page, [{ kind: 'tap', selector: '#long-page' }])
    await page.waitFor(200)
    await program.pageScrollTo(600)
    const deadline = Date.now() + 6000
    let actual = 0
    while (Date.now() < deadline) {
      actual = Number(await textOf(page, '#page-top'))
      if (actual > 400) break
      await page.waitFor(100)
    }
    expect(actual).toBeGreaterThan(400)
    await steps(page, [{ kind: 'style', selector: '.wd-backtop', property: 'display', expected: 'flex' }])
    const directory = path.resolve(__dirname, '../../.automator/screenshots')
    fs.mkdirSync(directory, { recursive: true })
    await program.screenshot({ path: path.join(directory, `backtop-before-return-${Date.now()}.png`) })
    await steps(page, [
      { kind: 'tap', selector: '.wd-backtop' },
      { kind: 'text', selector: '#page-top', expected: '0' },
      { kind: 'style', selector: '.wd-backtop', property: 'display', expected: 'none' }
    ])
    console.log('backtop actual return', JSON.stringify({ before: actual, after: await textOf(page, '#page-top') }))
  })
})
