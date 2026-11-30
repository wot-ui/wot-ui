const { defineCases, steps } = require('./helpers/assertions')
const { testCase, openFixture, captureAfterEach } = require('./helpers/page')
defineCases('password-input', [
  {
    id: 'password-input.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'count',
        selector: '.wd-password-input__item',
        expected: 6
      },
      {
        kind: 'text',
        selector: '.wd-password-input__info',
        expected: '输入密码'
      }
    ]
  },
  {
    id: 'password-input.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'count',
        selector: '.wd-password-input__item',
        expected: 6
      },
      {
        kind: 'text',
        selector: '.wd-password-input__info',
        expected: '输入密码'
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'text',
        selector: '.wd-password-input__info',
        expected: '密码错误'
      }
    ]
  }
])

describe('PasswordInput 展示状态', () => {
  captureAfterEach('password-input-display')
  testCase('[password-input.mask-cursor] 明文遮罩切换满位无光标长度裁切显示及提示恢复', async () => {
    const page = await openFixture('password-input')
    await steps(page, [
      { kind: 'count', selector: '.wd-password-input__text', expected: 2 },
      { kind: 'count', selector: '.wd-password-input__cursor', expected: 1 },
      { kind: 'tap', selector: '#mask' },
      { kind: 'count', selector: '.wd-password-input__text', expected: 0 },
      { kind: 'style', selector: '.wd-password-input__mask', index: 0, property: 'visibility', expected: 'visible' },
      { kind: 'style', selector: '.wd-password-input__mask', index: 1, property: 'visibility', expected: 'visible' },
      { kind: 'tap', selector: '#focus' },
      { kind: 'count', selector: '.wd-password-input__cursor', expected: 0 },
      { kind: 'tap', selector: '#change' },
      { kind: 'count', selector: '.wd-password-input__mask', expected: 6 },
      { kind: 'text', selector: '.wd-password-input__info', expected: '密码错误' },
      { kind: 'tap', selector: '#focus' },
      { kind: 'count', selector: '.wd-password-input__cursor', expected: 0 },
      { kind: 'tap', selector: '#mask' },
      { kind: 'count', selector: '.wd-password-input__text', expected: 6 },
      { kind: 'tap', selector: '#length' },
      { kind: 'count', selector: '.wd-password-input__item', expected: 4 },
      { kind: 'count', selector: '.wd-password-input__text', expected: 4 },
      { kind: 'tap', selector: '#change' },
      { kind: 'count', selector: '.wd-password-input__cursor', expected: 1 },
      { kind: 'count', selector: '.wd-password-input__text', expected: 2 },
      { kind: 'text', selector: '.wd-password-input__info', expected: '输入密码' }
    ])
    expect(await (await page.$$('.wd-password-input__text'))[0].text()).toBe('1')
    expect(await (await page.$$('.wd-password-input__text'))[1].text()).toBe('2')
  })
})
