const { defineCases, steps } = require('./helpers/assertions')
const { testCase, openFixture, textOf, captureAfterEach } = require('./helpers/page')

async function dragPanel(page, shown, expand, horizontal = false) {
  const header = await page.$('.wd-floating-panel__header')
  const size = await header.size()
  const info = await program.systemInfo()
  const native = process.env.UNI_OS_NAME === 'ios'
  const viewport = await page.size()
  const x = size.width / 2
  const y = (native ? info.screenHeight : viewport.height) - shown + size.height / 2
  const deltaX = horizontal ? 100 : 0
  const deltaY = horizontal ? 0 : expand ? -200 : 200
  console.log('floating panel gesture', JSON.stringify({ x, y, deltaX, deltaY, size }))
  if (native) await program.device.swipe(x, y, x + deltaX, y + deltaY, { duration: 700 })
  else {
    const point = (ratio) => ({
      identifier: 1,
      clientX: x + deltaX * ratio,
      clientY: y + deltaY * ratio,
      pageX: x + deltaX * ratio,
      pageY: y + deltaY * ratio
    })
    await header.touchstart({ touches: [point(0)], changedTouches: [point(0)] })
    for (let index = 1; index <= 8; index++) await header.touchmove({ touches: [point(index / 8)], changedTouches: [point(index / 8)] })
    await header.touchend({ touches: [], changedTouches: [point(1)] })
  }
}
defineCases('floating-panel', [
  {
    id: 'floating-panel.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'text',
        selector: '#content',
        expected: '浮动面板内容'
      },
      {
        kind: 'translate',
        selector: '.wd-floating-panel',
        expected: { x: 0, y: 200 }
      }
    ]
  },
  {
    id: 'floating-panel.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'text',
        selector: '#content',
        expected: '浮动面板内容'
      },
      {
        kind: 'translate',
        selector: '.wd-floating-panel',
        expected: { x: 0, y: 200 }
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'translate',
        selector: '.wd-floating-panel',
        expected: { x: 0, y: 0 }
      }
    ]
  }
])

describe('FloatingPanel 实际锚点拖动', () => {
  captureAfterEach('floating-panel-gesture')
  testCase('[floating-panel.anchor-drag] 手柄上下拖动吸附最大最小锚点并同步高度事件', async () => {
    const page = await openFixture('floating-panel')
    await dragPanel(page, 100, true)
    await steps(page, [
      { kind: 'text', selector: '#height', expected: '300' },
      { kind: 'text', selector: '#events', expected: 'changes:1;last:300' },
      { kind: 'translate', selector: '.wd-floating-panel', expected: { x: 0, y: 0 } }
    ])
    await dragPanel(page, 300, false)
    await steps(page, [
      { kind: 'text', selector: '#height', expected: '100' },
      { kind: 'text', selector: '#events', expected: 'changes:2;last:100' },
      { kind: 'translate', selector: '.wd-floating-panel', expected: { x: 0, y: 200 } }
    ])
  })
  testCase('[floating-panel.horizontal-ignore] 手柄横向滑动不修改高度或派发吸附事件', async () => {
    const page = await openFixture('floating-panel')
    await dragPanel(page, 100, true, true)
    expect(await textOf(page, '#height')).toBe('100')
    expect(await textOf(page, '#events')).toBe('changes:0;last:0')
    await steps(page, [{ kind: 'translate', selector: '.wd-floating-panel', expected: { x: 0, y: 200 } }])
  })
})
