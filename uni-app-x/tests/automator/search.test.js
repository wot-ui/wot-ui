const { defineCases, element, steps } = require('./helpers/assertions')
const { captureAfterEach, openFixture, testCase, textOf, waitText } = require('./helpers/page')
defineCases('search', [
  {
    id: 'search.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'value',
        selector: '.wd-search__input',
        expected: 'query'
      },
      {
        kind: 'count',
        selector: '.wd-search__cancel',
        expected: 1
      }
    ]
  },
  {
    id: 'search.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'value',
        selector: '.wd-search__input',
        expected: 'query'
      },
      {
        kind: 'count',
        selector: '.wd-search__cancel',
        expected: 1
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'count',
        selector: '.wd-search__cancel',
        expected: 0
      },
      {
        kind: 'tap',
        selector: '.wd-search__clear'
      },
      {
        kind: 'text',
        selector: '#value',
        expected: 'value:'
      },
      {
        kind: 'value',
        selector: '.wd-search__input',
        expected: ''
      }
    ]
  }
])

const input = '.wd-search__input'
const clear = '.wd-search__clear'
const cancel = '.wd-search__cancel'
const field = ['.wd-search__block', '.wd-search__field']
const isWeb = () => process.env.UNI_PLATFORM === 'h5'
const isIos = () => process.env.UNI_OS_NAME === 'ios'

async function tapSearch(page, selector, ancestors = []) {
  await steps(page, [{ kind: 'laidOut', selector, expected: true }])
  const target = await element(page, selector)
  if (isWeb()) {
    const hit = selector === input ? (await page.$('input.wd-search__input')) || target : target
    const { left, top } = await hit.offset()
    const { width, height } = await hit.size()
    await program.appApi.tap({ x: left + width / 2, y: top + height / 2 })
  } else if (isIos()) {
    const { screenHeight } = await program.systemInfo()
    const viewport = await page.size()
    const { width, height } = await target.size()
    const ownOffset = await target.offset()
    let x = ownOffset.left + width / 2
    let y = screenHeight - viewport.height + ownOffset.top + height / 2
    for (const parent of ['.fixture', '.wd-search', ...ancestors]) {
      const offset = await (await element(page, parent)).offset()
      x += offset.left
      y += offset.top
    }
    await program.device.tap(x, y)
  } else {
    await target.tap()
  }
}

async function expectEvents(page, events) {
  const expected = JSON.stringify(events)
  await waitText(page, '#search-events', expected)
  await page.waitFor(350)
  expect(await textOf(page, '#search-events')).toBe(expected)
}

function expectValue(page, value, clearCount) {
  return steps(page, [
    { kind: 'value', selector: input, expected: value },
    { kind: 'text', selector: '#value', expected: `value:${value}` },
    { kind: 'count', selector: clear, expected: clearCount }
  ])
}

async function typeSearch(text) {
  if (isWeb()) await program.keyboardInput({ text })
  else if (isIos()) await program.device.keyboard.input(text)
  else throw new Error('本场景的真实键盘路径仅配置 H5 和 iOS')
}

describe('Search 输入与事件补验', () => {
  captureAfterEach('search-events')

  testCase('[search.keyboard-clear] 真实键盘输入与清空各发一次对应事件', async () => {
    const page = await openFixture('search')
    await steps(page, [{ kind: 'tap', selector: '#empty-value' }])
    await expectValue(page, '', 0)
    await expectEvents(page, [])
    await tapSearch(page, input, field)
    const focused = ['focus', { value: '' }]
    await waitText(page, '#search-events', JSON.stringify([focused]))

    await typeSearch('7')

    const entered = [focused, ['update:modelValue', '7'], ['change', { value: '7' }]]
    await expectValue(page, '7', 1)
    await expectEvents(page, entered)
    await tapSearch(page, clear, field)
    await expectValue(page, '', 0)
    await expectEvents(page, [...entered, ['change', { value: '' }], ['update:modelValue', ''], ['clear']])
  })

  testCase('[search.cancel-payload] 点击取消回传当前值并保留输入', async () => {
    const page = await openFixture('search')
    await expectValue(page, 'query', 1)
    await tapSearch(page, cancel)
    await expectValue(page, 'query', 1)
    await expectEvents(page, [['cancel', { value: 'query' }]])
  })

  testCase('[search.keyboard-confirm] 实际确认键只发送一次搜索事件且保留值', async () => {
    const page = await openFixture('search')
    await expectValue(page, 'query', 1)
    await tapSearch(page, input, field)
    const focused = ['focus', { value: 'query' }]
    await expectEvents(page, [focused])
    await typeSearch('\n')
    await expectEvents(page, [focused, ['search', { value: 'query' }]])
    await expectValue(page, 'query', 1)
  })

  testCase('[search.disabled-events] 禁用时隐藏清空并且搜索块只发一次点击事件', async () => {
    const page = await openFixture('search')
    await expectValue(page, 'query', 1)
    await steps(page, [{ kind: 'tap', selector: '#disable-search' }])
    await expectValue(page, 'query', 0)
    await expectEvents(page, [])

    await tapSearch(page, '.wd-search__left-icon', field)
    await expectValue(page, 'query', 0)
    await expectEvents(page, [['click']])
  })
})
