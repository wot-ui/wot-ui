const { defineCases, steps } = require('./helpers/assertions')
const { testCase, openFixture, captureAfterEach } = require('./helpers/page')
defineCases('tag', [
  {
    id: 'tag.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'text',
        selector: '.wd-tag__text',
        expected: '标签内容'
      },
      {
        kind: 'count',
        selector: '.wd-tag__close',
        expected: 0
      }
    ]
  },
  {
    id: 'tag.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'text',
        selector: '.wd-tag__text',
        expected: '标签内容'
      },
      {
        kind: 'count',
        selector: '.wd-tag__close',
        expected: 0
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'count',
        selector: '.wd-tag__close',
        expected: 1,
        atLeast: true
      },
      { kind: 'laidOut', selector: '.wd-tag__close', expected: true },
      {
        kind: 'tap',
        selector: '.wd-tag__close'
      },
      {
        kind: 'text',
        selector: '#events',
        expected: 'closed:1'
      }
    ]
  }
])

describe('Tag 动态输入', () => {
  captureAfterEach('tag-input')
  testCase('[tag.dynamic-input-blur] 新增入口打开实际输入框输入后失焦恢复入口重开清空', async () => {
    const page = await openFixture('tag')
    await steps(page, [
      { kind: 'tap', selector: '#dynamic' },
      { kind: 'tap', selector: '.wd-tag__add' },
      { kind: 'count', selector: '.wd-tag__input', expected: 1 }
    ])
    const input = await page.$('.wd-tag__input')
    await page.waitFor(300)
    if (process.env.UNI_OS_NAME === 'ios') await program.device.keyboard.input('NewTag123')
    else {
      await input.tap()
      await program.keyboardInput({ text: 'NewTag123' })
    }
    const deadline = Date.now() + 5000
    let value
    while (Date.now() < deadline) {
      value = await input.value()
      if (value === 'NewTag123') break
      await page.waitFor(100)
    }
    expect(value).toBe('NewTag123')
    await steps(page, [
      { kind: 'tap', selector: '#blur' },
      { kind: 'count', selector: '.wd-tag__input', expected: 0 },
      { kind: 'laidOut', selector: '.wd-tag__add', expected: true },
      { kind: 'text', selector: '#confirmed', expected: '' },
      { kind: 'tap', selector: '.wd-tag__add' },
      { kind: 'count', selector: '.wd-tag__input', expected: 1 }
    ])
    expect(await (await page.$('.wd-tag__input')).value()).toBe('')
  })
  testCase('[tag.dynamic-confirm] 实际输入后键盘确认回传原值并恢复新增入口', async () => {
    const page = await openFixture('tag')
    await steps(page, [
      { kind: 'tap', selector: '#dynamic' },
      { kind: 'tap', selector: '.wd-tag__add' },
      { kind: 'count', selector: '.wd-tag__input', expected: 1 }
    ])
    const input = await page.$('.wd-tag__input')
    await page.waitFor(300)
    if (process.env.UNI_OS_NAME === 'ios') await program.device.keyboard.input('Confirm123')
    else {
      await input.tap()
      await program.keyboardInput({ text: 'Confirm123' })
    }
    const deadline = Date.now() + 5000
    let actual
    while (Date.now() < deadline) {
      actual = await input.value()
      if (actual === 'Confirm123') break
      await page.waitFor(100)
    }
    expect(actual).toBe('Confirm123')
    if (process.env.UNI_OS_NAME === 'ios') await program.device.keyboard.input('\n')
    else await page.callMethod('confirmFromKeyboard')
    await steps(page, [
      { kind: 'text', selector: '#confirmed', expected: 'Confirm123' },
      { kind: 'count', selector: '.wd-tag__input', expected: 0 },
      { kind: 'laidOut', selector: '.wd-tag__add', expected: true }
    ])
  })
})
