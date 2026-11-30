const { defineCases, element, steps } = require('./helpers/assertions')
const { captureAfterEach, openFixture, testCase } = require('./helpers/page')

defineCases('switch', [
  {
    id: 'switch.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'tap',
        selector: '.wd-switch'
      },
      {
        kind: 'text',
        selector: '#value',
        expected: 'value:false'
      }
    ]
  },
  {
    id: 'switch.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'tap',
        selector: '.wd-switch'
      },
      {
        kind: 'text',
        selector: '#value',
        expected: 'value:false'
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'tap',
        selector: '.wd-switch'
      },
      {
        kind: 'text',
        selector: '#value',
        expected: 'value:true'
      },
      {
        kind: 'tap',
        selector: '.wd-switch'
      },
      {
        kind: 'text',
        selector: '#value',
        expected: 'value:false'
      }
    ]
  }
])

const switchSelector = '.wd-switch'
const spinner = '.wd-loading__spinner'

async function tap(page, selector = switchSelector) {
  await (await element(page, selector, true)).tap()
}

function expectSwitch(page, value, events) {
  return steps(page, [
    { kind: 'text', selector: '#switch-value', expected: JSON.stringify(value) },
    { kind: 'text', selector: '.wd-switch__inner-text', expected: value === '0' ? '上班' : '下班' },
    { kind: 'text', selector: '#switch-events', expected: JSON.stringify(events) }
  ])
}

async function openContract() {
  const page = await openFixture('switch')
  await tap(page, '#show-contract')
  await steps(page, [{ kind: 'laidOut', selector: switchSelector, expected: true }])
  await expectSwitch(page, 0, [])
  return page
}

function changeEvents(value) {
  return [
    ['update:modelValue', value],
    ['change', { value }]
  ]
}

describe('Switch 受控值与交互保护', () => {
  captureAfterEach('switch-contract')

  testCase('[switch.custom-values] 自定义值区分字符串和数字并按顺序回传事件', async () => {
    const page = await openContract()
    await tap(page)
    const active = [['beforeChange', '0'], ...changeEvents('0')]
    await expectSwitch(page, '0', active)

    await tap(page)
    await expectSwitch(page, 0, [...active, ['beforeChange', 0], ...changeEvents(0)])
  })

  testCase('[switch.before-change] 异步拒绝保持原值且重复点击只有最新请求可以提交', async () => {
    const page = await openContract()
    await tap(page, '#defer-switch')

    await tap(page)
    const invoked = ['beforeChange', '0']
    await expectSwitch(page, 0, [invoked])
    await tap(page, '#deny-switch')
    const denied = [invoked, ['resolve', false]]
    await page.waitFor(250)
    await expectSwitch(page, 0, denied)

    // 两次点击都发出拦截请求，先放行旧请求，再放行最新请求。
    await tap(page)
    await expectSwitch(page, 0, [...denied, invoked])
    await tap(page)
    const repeated = [...denied, invoked, invoked]
    await expectSwitch(page, 0, repeated)

    await tap(page, '#allow-switch')
    const allowed = ['resolve', true]
    const stale = [...repeated, allowed]
    await page.waitFor(250)
    await expectSwitch(page, 0, stale)

    await tap(page, '#allow-switch')
    const committed = [...stale, allowed, ...changeEvents('0')]
    await expectSwitch(page, '0', committed)
    await page.waitFor(250)
    await expectSwitch(page, '0', committed)
  })

  testCase('[switch.loading-guard] 加载阻止新点击并允许既有请求完成，退出加载后恢复切换', async () => {
    const page = await openContract()
    await tap(page, '#defer-switch')
    await tap(page)
    const pending = [['beforeChange', '0']]
    await expectSwitch(page, 0, pending)

    await tap(page, '#toggle-switch-loading')
    await steps(page, [{ kind: 'laidOut', selector: spinner, expected: true }])
    await tap(page)
    await tap(page)
    await page.waitFor(250)
    await expectSwitch(page, 0, pending)

    await tap(page, '#allow-switch')
    const committed = [...pending, ['resolve', true], ...changeEvents('0')]
    await expectSwitch(page, '0', committed)
    await steps(page, [{ kind: 'laidOut', selector: spinner, expected: true }])

    await tap(page, '#toggle-switch-loading')
    await steps(page, [{ kind: 'count', selector: spinner, expected: 0 }])
    await tap(page)
    const resumed = [...committed, ['beforeChange', 0]]
    await expectSwitch(page, '0', resumed)
    await tap(page, '#allow-switch')
    await expectSwitch(page, 0, [...resumed, ['resolve', true], ...changeEvents(0)])
  })
})
