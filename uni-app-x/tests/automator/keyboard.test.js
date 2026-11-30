const { defineCases, steps } = require('./helpers/assertions')
const { testCase, openFixture, textOf, captureAfterEach } = require('./helpers/page')

async function waitText(page, selector, expected) {
  await steps(page, [{ kind: 'text', selector, expected, timeout: 6000 }])
}

async function pressKey(page, label) {
  let target
  let keys
  for (const selector of ['.wd-keyboard__keys', '.wd-keyboard__sidebar', '.wd-keyboard__car-keys']) {
    const container = await page.$(selector)
    if (!container) continue
    for (const wrapper of await container.$$('.wd-keyboard__key-wrapper')) {
      const text = await wrapper.$('.wd-keyboard__key-text')
      if (text && (await text.text()) === label) {
        target = wrapper
        keys = container
        break
      }
    }
    if (target) break
  }
  if (!target) throw new Error(`缺少键盘按键 ${label}`)
  if (process.env.UNI_OS_NAME === 'ios') {
    const selectors = ['.wd-keyboard__body']
    let left = 0
    let top = 0
    for (const selector of selectors) {
      const node = await page.$(selector)
      if (!node) throw new Error(`缺少键盘定位节点 ${selector}`)
      const offset = await node.offset()
      left += offset.left
      top += offset.top
    }
    if (!keys) throw new Error('缺少键盘容器')
    const keysOffset = await keys.offset()
    const offset = await target.offset()
    const size = await target.size()
    const info = await program.systemInfo()
    const keyboardSize = await (await page.$('.wd-keyboard')).size()
    const x = left + keysOffset.left + offset.left + size.width / 2
    const y = info.screenHeight - keyboardSize.height + top + keysOffset.top + offset.top + size.height / 2
    console.log('keyboard device tap', JSON.stringify({ label, x, y, size, keyboardSize, body: { left, top }, keysOffset, offset }))
    await program.device.tap(x, y)
  } else {
    const point = { identifier: 1, clientX: 1, clientY: 1, pageX: 1, pageY: 1 }
    await target.touchstart({ touches: [point], changedTouches: [point] })
    await target.touchend({ touches: [], changedTouches: [point] })
  }
}
defineCases('keyboard', [
  {
    id: 'keyboard.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'tap',
        selector: '#show'
      },
      {
        kind: 'text',
        selector: '.wd-keyboard__title',
        expected: '安全键盘'
      },
      {
        kind: 'tap',
        selector: '.wd-keyboard__close'
      },
      {
        kind: 'text',
        selector: '#result',
        expected: 'closed:1'
      }
    ]
  },
  {
    id: 'keyboard.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'tap',
        selector: '#show'
      },
      {
        kind: 'text',
        selector: '.wd-keyboard__title',
        expected: '安全键盘'
      },
      {
        kind: 'tap',
        selector: '.wd-keyboard__close'
      },
      {
        kind: 'text',
        selector: '#result',
        expected: 'closed:1'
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
        kind: 'count',
        selector: '.wd-keyboard__sidebar',
        expected: 1
      }
    ]
  }
])

describe('Keyboard 按键输入与边界', () => {
  captureAfterEach('keyboard-input')
  testCase('[keyboard.input-delete] 数字按键回写模型删除和长度上限生效关闭后状态同步', async () => {
    const page = await openFixture('keyboard')
    await (await page.$('#show')).tap()
    await waitText(page, '.wd-keyboard__title', '安全键盘')
    await page.waitFor(350)
    for (const digit of ['1', '2', '3']) await pressKey(page, digit)
    await waitText(page, '#value', '123')
    await pressKey(page, '4')
    expect(await textOf(page, '#value')).toBe('123')
    await waitText(page, '#events', 'inputs:3;deletes:0;last:3')
    await pressKey(page, '删除')
    await waitText(page, '#value', '12')
    await waitText(page, '#events', 'inputs:3;deletes:1;last:3')
    await (await page.$('.wd-keyboard__close')).tap()
    await waitText(page, '#result', 'closed:1')
    await waitText(page, '#visible', 'visible:false')
  })
  testCase('[keyboard.extra-soft-limit] 额外双字符键按追加前长度规则写入并阻止后续输入', async () => {
    const page = await openFixture('keyboard')
    await (await page.$('#change')).tap()
    await (await page.$('#show')).tap()
    await waitText(page, '.wd-keyboard__title', '安全键盘')
    await page.waitFor(350)
    for (const key of ['1', '2', '00']) await pressKey(page, key)
    await waitText(page, '#value', '1200')
    await pressKey(page, '3')
    expect(await textOf(page, '#value')).toBe('1200')
    await waitText(page, '#events', 'inputs:3;deletes:0;last:00')
    await pressKey(page, '完成')
    await waitText(page, '#visible', 'visible:false')
    await waitText(page, '#result', 'closed:1')
  })
  testCase('[keyboard.car-auto-switch] 省份输入自动切英文删除至空自动回到省份', async () => {
    const page = await openFixture('keyboard')
    await (await page.$('#car')).tap()
    await (await page.$('#show')).tap()
    await waitText(page, '.wd-keyboard__title', '安全键盘')
    await page.waitFor(350)
    await pressKey(page, '京')
    await waitText(page, '#value', '京')
    await pressKey(page, 'A')
    await waitText(page, '#value', '京A')
    await pressKey(page, '删除')
    await waitText(page, '#value', '京')
    await pressKey(page, '删除')
    await waitText(page, '#value', '')
    await pressKey(page, '沪')
    await waitText(page, '#value', '沪')
    await waitText(page, '#events', 'inputs:3;deletes:2;last:沪')
  })
})
