const { defineCases, element, steps } = require('./helpers/assertions')
const { captureAfterEach, openFixture, testCase } = require('./helpers/page')
defineCases('navbar', [
  {
    id: 'navbar.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'text',
        selector: '.wd-navbar__title-text',
        expected: '旧标题'
      },
      {
        kind: 'tap',
        selector: '.wd-navbar__left'
      },
      {
        kind: 'tap',
        selector: '.wd-navbar__right'
      },
      {
        kind: 'text',
        selector: '#value',
        expected: 'clicks:0;right:0'
      }
    ]
  },
  {
    id: 'navbar.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'text',
        selector: '.wd-navbar__title-text',
        expected: '旧标题'
      },
      {
        kind: 'tap',
        selector: '.wd-navbar__left'
      },
      {
        kind: 'tap',
        selector: '.wd-navbar__right'
      },
      {
        kind: 'text',
        selector: '#value',
        expected: 'clicks:0;right:0'
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'text',
        selector: '.wd-navbar__title-text',
        expected: '新标题'
      },
      {
        kind: 'tap',
        selector: '.wd-navbar__left'
      },
      {
        kind: 'tap',
        selector: '.wd-navbar__right'
      },
      {
        kind: 'text',
        selector: '#value',
        expected: 'clicks:1;right:1'
      }
    ]
  }
])

describe('Navbar 下边框', () => {
  captureAfterEach('navbar-border')

  testCase('[navbar.border-toggle] 下边框开启后贴底且关闭后移除', async () => {
    const page = await openFixture('navbar')
    const borderSelector = '.wd-navbar__border'
    await steps(page, [
      { kind: 'count', selector: borderSelector, expected: 0 },
      { kind: 'tap', selector: '#toggle-border' },
      { kind: 'count', selector: borderSelector, expected: 1 },
      { kind: 'laidOut', selector: borderSelector, expected: true },
      { kind: 'style', selector: borderSelector, property: 'background-color', expected: '#e5e6eb' }
    ])
    const bar = await element(page, '.wd-navbar')
    const border = await element(page, borderSelector)
    const barSize = await bar.size()
    const borderSize = await border.size()
    const borderOffset = await border.offset()
    const barOffset = await bar.offset()
    const absolute = process.env.UNI_PLATFORM === 'h5'
    expect(Math.abs(borderSize.width - barSize.width)).toBeLessThanOrEqual(1)
    expect(Math.abs(borderSize.height - 1)).toBeLessThanOrEqual(0.5)
    expect(Math.abs(borderOffset.left - (absolute ? barOffset.left : 0))).toBeLessThanOrEqual(1)
    expect(Math.abs(borderOffset.top + borderSize.height - (absolute ? barOffset.top : 0) - barSize.height)).toBeLessThanOrEqual(1)
    await steps(page, [
      { kind: 'tap', selector: '#toggle-border' },
      { kind: 'count', selector: borderSelector, expected: 0 }
    ])
  })
})
