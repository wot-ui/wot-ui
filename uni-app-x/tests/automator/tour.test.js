const { defineCases, steps } = require('./helpers/assertions')
const { testCase, openFixture, captureAfterEach } = require('./helpers/page')

async function expectHighlight(page, selector) {
  const target = await page.$(selector)
  const targetSize = await target.size()
  await steps(page, [
    { kind: 'size', selector: '.wd-tour__highlight', property: 'width', expected: targetSize.width + 16, tolerance: 1 },
    { kind: 'size', selector: '.wd-tour__highlight', property: 'height', expected: targetSize.height + 16, tolerance: 1 }
  ])
}
defineCases('tour', [
  {
    id: 'tour.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'tap',
        selector: '#show'
      },
      {
        kind: 'text',
        selector: '#content',
        expected: '引导说明'
      },
      {
        kind: 'laidOut',
        selector: '.wd-tour__finish',
        expected: true
      },
      {
        kind: 'tap',
        selector: '.wd-tour__finish'
      },
      {
        kind: 'text',
        selector: '#result',
        expected: 'open:false;finished:1'
      }
    ]
  },
  {
    id: 'tour.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'tap',
        selector: '#show'
      },
      {
        kind: 'text',
        selector: '#content',
        expected: '引导说明'
      },
      {
        kind: 'laidOut',
        selector: '.wd-tour__finish',
        expected: true
      },
      {
        kind: 'tap',
        selector: '.wd-tour__finish'
      },
      {
        kind: 'text',
        selector: '#result',
        expected: 'open:false;finished:1'
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'tap',
        selector: '#show'
      },
      {
        kind: 'laidOut',
        selector: '.wd-tour__finish',
        expected: true
      },
      {
        kind: 'tap',
        selector: '.wd-tour__finish'
      },
      {
        kind: 'text',
        selector: '#result',
        expected: 'open:false;finished:2'
      }
    ]
  }
])

describe('Tour 多步实际切换', () => {
  captureAfterEach('tour-multi-step')
  testCase('[tour.next-prev-finish] 多步前进返回和完成更新高亮目标与事件', async () => {
    const page = await openFixture('tour')
    await steps(page, [
      { kind: 'tap', selector: '#multi' },
      { kind: 'tap', selector: '#show' },
      { kind: 'text', selector: '#content', expected: '引导说明' }
    ])
    await expectHighlight(page, '#target')
    await steps(page, [
      { kind: 'tap', selector: '.wd-tour__next' },
      { kind: 'text', selector: '#current', expected: '1' },
      { kind: 'text', selector: '#content', expected: '第二步说明' },
      { kind: 'text', selector: '#events', expected: 'next:1;prev:0;skip:0;change:1' }
    ])
    await expectHighlight(page, '#target-two')
    await steps(page, [
      { kind: 'tap', selector: '.wd-tour__prev' },
      { kind: 'text', selector: '#current', expected: '0' },
      { kind: 'text', selector: '#content', expected: '引导说明' }
    ])
    await expectHighlight(page, '#target')
    await steps(page, [
      { kind: 'tap', selector: '.wd-tour__next' },
      { kind: 'text', selector: '#current', expected: '1' },
      { kind: 'tap', selector: '.wd-tour__finish' },
      { kind: 'text', selector: '#result', expected: 'open:false;finished:1' },
      { kind: 'text', selector: '#events', expected: 'next:2;prev:1;skip:0;change:1' }
    ])
  })
  testCase('[tour.skip] 点击跳过关闭引导但不派发完成', async () => {
    const page = await openFixture('tour')
    await steps(page, [
      { kind: 'tap', selector: '#multi' },
      { kind: 'tap', selector: '#show' },
      { kind: 'text', selector: '#content', expected: '引导说明' },
      { kind: 'tap', selector: '.wd-tour__skip' },
      { kind: 'text', selector: '#result', expected: 'open:false;finished:0' },
      { kind: 'text', selector: '#events', expected: 'next:0;prev:0;skip:1;change:-1' }
    ])
  })
})
