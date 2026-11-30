const { defineCases, steps } = require('./helpers/assertions')
const { testCase, openFixture, captureAfterEach } = require('./helpers/page')
defineCases('checkbox-group', [
  {
    id: 'checkbox-group.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'tap',
        selector: '.wd-checkbox',
        index: 0
      },
      {
        kind: 'text',
        selector: '#value',
        expected: 'value:a'
      },
      {
        kind: 'tap',
        selector: '.wd-checkbox',
        index: 1
      },
      {
        kind: 'text',
        selector: '#value',
        expected: 'value:a'
      }
    ]
  },
  {
    id: 'checkbox-group.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'tap',
        selector: '.wd-checkbox',
        index: 0
      },
      {
        kind: 'text',
        selector: '#value',
        expected: 'value:a'
      },
      {
        kind: 'tap',
        selector: '.wd-checkbox',
        index: 1
      },
      {
        kind: 'text',
        selector: '#value',
        expected: 'value:a'
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'tap',
        selector: '.wd-checkbox',
        index: 1
      },
      {
        kind: 'text',
        selector: '#value',
        expected: 'value:a,b'
      }
    ]
  }
])

describe('CheckboxGroup 公开整组切换', () => {
  captureAfterEach('checkbox-group-all')
  testCase('[checkbox-group.toggle-all] 程序整组切换保留禁用已选项且不套用用户点击上限', async () => {
    const page = await openFixture('checkbox-group')
    await steps(page, [
      { kind: 'tap', selector: '#multi' },
      { kind: 'count', selector: '.wd-checkbox', expected: 3 },
      { kind: 'text', selector: '#value', expected: 'value:c' },
      { kind: 'tap', selector: '#all' },
      { kind: 'text', selector: '#value', expected: 'value:a,b,c' },
      { kind: 'count', selector: '.wd-checkbox__shape', expected: 3 },
      { kind: 'tap', selector: '#none' },
      { kind: 'text', selector: '#value', expected: 'value:c' },
      { kind: 'count', selector: '.wd-checkbox__shape', expected: 1 }
    ])
  })
  testCase('[checkbox-group.remove-child] 删除子项后整组切换不包含已卸载选项', async () => {
    const page = await openFixture('checkbox-group')
    await steps(page, [
      { kind: 'tap', selector: '#multi' },
      { kind: 'tap', selector: '#remove' },
      { kind: 'count', selector: '.wd-checkbox', expected: 2 },
      { kind: 'tap', selector: '#all' },
      { kind: 'text', selector: '#value', expected: 'value:a,c' },
      { kind: 'count', selector: '.wd-checkbox__shape', expected: 2 }
    ])
  })
})

function expectSelection(page, value, ...acceptedSelections) {
  const events = acceptedSelections.flatMap((accepted) => [
    ['update:modelValue', accepted],
    ['change', { value: accepted }]
  ])
  return steps(page, [
    { kind: 'text', selector: '#limit-value', expected: JSON.stringify(value) },
    { kind: 'text', selector: '#limit-events', expected: JSON.stringify(events) },
    { kind: 'count', selector: '.wd-checkbox__shape', expected: value.length }
  ])
}

function tapSelection(page, ...selectors) {
  return steps(
    page,
    selectors.map((selector) => ({ kind: 'tap', selector }))
  )
}

async function tapLimitOption(page, label) {
  await steps(page, [{ kind: 'count', selector: '.wd-checkbox', expected: 3 }])
  const labels = await page.$$('.wd-checkbox__label-text')
  const visible = await Promise.all(labels.map((node) => node.text()))
  const index = visible.findIndex((text) => String(text).trim() === label)
  expect(index).toBeGreaterThanOrEqual(0)
  await steps(page, [{ kind: 'tap', selector: '.wd-checkbox', index }])
}

describe('CheckboxGroup 点击边界', () => {
  captureAfterEach('checkbox-group-click')

  testCase('[checkbox-group.selection-limits] 实际点击遵守数量上下限并区分数字字符串和布尔值', async () => {
    const page = await openFixture('checkbox-group')
    await tapSelection(page, '#limits')
    await expectSelection(page, [0])

    await tapLimitOption(page, '数字 0')
    await expectSelection(page, [0])
    await tapLimitOption(page, '字符串 0')
    await expectSelection(page, [0, '0'], [0, '0'])
    await tapLimitOption(page, '布尔 false')
    await expectSelection(page, [0, '0'], [0, '0'])
    await tapLimitOption(page, '数字 0')
    await expectSelection(page, ['0'], [0, '0'], ['0'])
    await tapLimitOption(page, '布尔 false')
    await expectSelection(page, ['0', false], [0, '0'], ['0'], ['0', false])
  })

  testCase('[checkbox-group.item-protection] 子项显式解除组只读和禁用后仅该项可以切换', async () => {
    const page = await openFixture('checkbox-group')
    await tapSelection(page, '#limits', '#limit-readonly')
    await tapLimitOption(page, '布尔 false')
    await expectSelection(page, [0])
    await tapLimitOption(page, '字符串 0')
    await expectSelection(page, [0, '0'], [0, '0'])

    await tapSelection(page, '#limit-disabled')
    await tapLimitOption(page, '数字 0')
    await expectSelection(page, [0, '0'], [0, '0'])
    await tapLimitOption(page, '字符串 0')
    await expectSelection(page, [0], [0, '0'], [0])
    await tapLimitOption(page, '布尔 false')
    await expectSelection(page, [0], [0, '0'], [0])
    await tapSelection(page, '#limit-enabled')
    await tapLimitOption(page, '布尔 false')
    await expectSelection(page, [0, false], [0, '0'], [0], [0, false])
  })
})
