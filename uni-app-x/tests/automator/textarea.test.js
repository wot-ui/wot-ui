const { defineCases, steps } = require('./helpers/assertions')
const { testCase, openFixture, captureAfterEach } = require('./helpers/page')

async function waitHeight(page, accepts) {
  const deadline = Date.now() + 6000
  let height
  while (Date.now() < deadline) {
    height = (await (await page.$('.wd-textarea__inner')).size()).height
    if (accepts(height)) return height
    await page.waitFor(100)
  }
  throw new Error(`Textarea actual height mismatch: ${height}`)
}
defineCases('textarea', [
  {
    id: 'textarea.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'value',
        selector: '.wd-textarea__inner',
        expected: ''
      }
    ]
  },
  {
    id: 'textarea.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'value',
        selector: '.wd-textarea__inner',
        expected: ''
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'value',
        selector: '.wd-textarea__inner',
        expected: 'next'
      }
    ]
  },
  {
    id: 'textarea.keyboard',
    title: '真实键盘输入更新模型并通过清空按钮清除',
    steps: [
      { kind: 'tap', selector: '#focus' },
      { kind: 'text', selector: '#textarea-focus-request', expected: 'requested:true' },
      { kind: 'tap', selector: '.wd-textarea__inner' },
      ...(process.env.UNI_PLATFORM === 'mp-weixin' ? [{ kind: 'property', selector: '.wd-textarea__inner', property: 'focus', expected: 1 }] : []),
      { kind: 'input', selector: '.wd-textarea__inner', rootSelector: '.wd-textarea', text: '123wot' },
      { kind: 'value', selector: '.wd-textarea__inner', expected: '123wot' },
      { kind: 'text', selector: '#textarea-state', expected: 'value:123wot;clears:0' },
      { kind: 'text', selector: '#textarea-input-event', expected: 'input:fired' },
      { kind: 'tap', selector: '.wd-textarea__clear' },
      { kind: 'text', selector: '#textarea-state', expected: 'value:;clears:1' },
      { kind: 'value', selector: '.wd-textarea__inner', expected: '' }
    ]
  },
  {
    id: 'textarea.focus',
    title: '公开 focus 属性驱动原生聚焦并派发 focus 事件',
    steps: [
      { kind: 'tap', selector: '#focus' },
      { kind: 'text', selector: '#textarea-focus-request', expected: 'requested:true' },
      { kind: 'tap', selector: '.wd-textarea__inner' },
      { kind: 'text', selector: '#textarea-focus', expected: 'focused:true' }
    ]
  }
])

describe('Textarea 多行与边界', () => {
  captureAfterEach('textarea-boundaries')
  testCase('[textarea.multiline-height] 实际多行键盘输入增高清空回缩并接受父级多行赋值', async () => {
    const page = await openFixture('textarea')
    await steps(page, [{ kind: 'tap', selector: '#auto-height' }])
    const initial = await waitHeight(page, (height) => height > 0)
    await steps(page, [
      { kind: 'tap', selector: '#focus' },
      { kind: 'tap', selector: '.wd-textarea__inner' },
      { kind: 'text', selector: '#textarea-focus', expected: 'focused:true' },
      { kind: 'input', selector: '.wd-textarea__inner', text: '12\n34\n56\n78\n90' },
      { kind: 'value', selector: '.wd-textarea__inner', expected: '12\n34\n56\n78\n90' },
      { kind: 'text', selector: '#textarea-shape', expected: '12|34|56|78|90' },
      { kind: 'text', selector: '.wd-textarea__count-text', expected: '14/120' }
    ])
    const expanded = await waitHeight(page, (height) => height > initial + 25)
    console.log('textarea measured keyboard height', JSON.stringify({ initial, expanded }))
    expect(Number((await (await page.$('#line-changes')).text()).replace('lines:', ''))).toBeGreaterThan(0)
    await steps(page, [
      { kind: 'tap', selector: '.wd-textarea__clear' },
      { kind: 'value', selector: '.wd-textarea__inner', expected: '' },
      { kind: 'text', selector: '.wd-textarea__count-text', expected: '0/120' }
    ])
    const cleared = await waitHeight(page, (height) => Math.abs(height - initial) <= 2)
    await steps(page, [
      { kind: 'tap', selector: '#parent-lines' },
      { kind: 'value', selector: '.wd-textarea__inner', expected: '12\n34\n56\n78\n90' },
      { kind: 'text', selector: '.wd-textarea__count-text', expected: '14/120' }
    ])
    const external = await waitHeight(page, (height) => height > initial + 25)
    console.log('textarea measured recovery height', JSON.stringify({ initial, cleared, external }))
  })

  testCase('[textarea.length-boundary] 真实键盘maxlength边界清空与再次输入保持字数同步', async () => {
    const page = await openFixture('textarea')
    await steps(page, [
      { kind: 'tap', selector: '#focus' },
      { kind: 'tap', selector: '.wd-textarea__inner' },
      { kind: 'text', selector: '#textarea-focus', expected: 'focused:true' },
      { kind: 'input', selector: '.wd-textarea__inner', text: '1234567890123456789012345' },
      { kind: 'value', selector: '.wd-textarea__inner', expected: '12345678901234567890' },
      { kind: 'text', selector: '#textarea-shape', expected: '12345678901234567890' },
      { kind: 'text', selector: '.wd-textarea__count-text', expected: '20/20' },
      { kind: 'tap', selector: '.wd-textarea__clear' },
      { kind: 'value', selector: '.wd-textarea__inner', expected: '' },
      { kind: 'tap', selector: '.wd-textarea__inner' },
      { kind: 'input', selector: '.wd-textarea__inner', text: '678' },
      { kind: 'value', selector: '.wd-textarea__inner', expected: '678' },
      { kind: 'text', selector: '.wd-textarea__count-text', expected: '3/20' }
    ])
  })
})
