const { defineCases, steps } = require('./helpers/assertions')
const { testCase, openFixture, textOf, captureAfterEach } = require('./helpers/page')
defineCases('rich-text', [
  {
    id: 'rich-text.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'tap',
        selector: '#read'
      },
      {
        kind: 'text',
        selector: '#result',
        expected: 'text:自动化富文本'
      },
      {
        kind: 'laidOut',
        selector: '#empty',
        expected: false
      }
    ]
  },
  {
    id: 'rich-text.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'tap',
        selector: '#read'
      },
      {
        kind: 'text',
        selector: '#result',
        expected: 'text:自动化富文本'
      },
      {
        kind: 'laidOut',
        selector: '#empty',
        expected: false
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'text',
        selector: '#empty',
        expected: '暂无内容'
      },
      {
        kind: 'laidOut',
        selector: '#empty',
        expected: true
      },
      {
        kind: 'tap',
        selector: '#read'
      },
      {
        kind: 'text',
        selector: '#result',
        expected: 'text:'
      }
    ]
  }
])

describe('RichText 链接与内容替换', () => {
  captureAfterEach('rich-text-links')
  testCase('[rich-text.link-event] 点击实际链接回传href且公开文本读取包含前后文', async () => {
    const page = await openFixture('rich-text')
    await steps(page, [
      { kind: 'tap', selector: '#links' },
      { kind: 'text', selector: '.wd-rich-text__link-text', expected: '本地事件链接' },
      { kind: 'tap', selector: '.wd-rich-text__link-text' },
      { kind: 'text', selector: '#link-event', expected: 'https://example.com/wot-test' },
      { kind: 'tap', selector: '#read' }
    ])
    expect((await textOf(page, '#result')).replace(/\s+/g, '')).toBe('text:前文本地事件链接后文')
    await steps(page, [
      { kind: 'tap', selector: '#change' },
      { kind: 'count', selector: '.wd-rich-text__link-text', expected: 0 },
      { kind: 'text', selector: '#empty', expected: '暂无内容' }
    ])
  })
})
