const { defineCases, sameColor, steps } = require('./helpers/assertions')
const { testCase, openFixture, captureAfterEach } = require('./helpers/page')

async function avatarSize(page, name, expected) {
  const deadline = Date.now() + 6000
  let actual
  while (Date.now() < deadline) {
    const text = (await page.$$('.wd-avatar__text'))[name === 'outer' ? 0 : 1]
    actual = text ? await text.style('font-size') : undefined
    if (actual === expected) return
    await page.waitFor(100)
  }
  throw new Error(`${name} avatar size expected ${expected}, got ${actual}`)
}

async function buttonColor(page, name, expected) {
  const deadline = Date.now() + 6000
  let actual
  while (Date.now() < deadline) {
    const button = await page.$(`.${name}-button`)
    actual = button ? await button.style('background-color') : undefined
    if (sameColor(actual, expected)) return
    await page.waitFor(100)
  }
  throw new Error(`${name} button color expected ${expected}, got ${actual}`)
}
defineCases('config-provider', [
  {
    id: 'config-provider.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'style',
        selector: '.wd-avatar__text',
        property: 'font-size',
        expected: '24px'
      }
    ]
  },
  {
    id: 'config-provider.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'style',
        selector: '.wd-avatar__text',
        property: 'font-size',
        expected: '24px'
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'style',
        selector: '.wd-avatar__text',
        property: 'font-size',
        expected: '48px'
      }
    ]
  }
])

describe('ConfigProvider 嵌套配置继承', () => {
  captureAfterEach('provider-nesting')
  testCase('[config-provider.nested-vars] 内层覆盖隔离父更新移除覆盖后恢复动态继承', async () => {
    const page = await openFixture('config-provider')
    await avatarSize(page, 'outer', '24px')
    await avatarSize(page, 'inner', '32px')
    await steps(page, [{ kind: 'tap', selector: '#change' }])
    await avatarSize(page, 'outer', '48px')
    await avatarSize(page, 'inner', '32px')
    await steps(page, [{ kind: 'tap', selector: '#clear-override' }])
    await avatarSize(page, 'inner', '48px')
    await steps(page, [{ kind: 'tap', selector: '#change' }])
    await avatarSize(page, 'inner', '24px')
  })
  testCase('[config-provider.button-inheritance] 按钮默认配置内层覆盖与移除后恢复父级类型', async () => {
    const page = await openFixture('config-provider')
    await buttonColor(page, 'outer', '#12b886')
    await buttonColor(page, 'inner', '#f14646')
    const outer = await page.$('.outer-button')
    const inner = await page.$('.inner-button')
    expect(Math.abs((await outer.size()).height - (await inner.size()).height)).toBeLessThan(1)
    await steps(page, [{ kind: 'tap', selector: '#clear-override' }])
    await buttonColor(page, 'inner', '#12b886')
    const initial = (await inner.size()).height
    await steps(page, [{ kind: 'tap', selector: '#change' }])
    const deadline = Date.now() + 5000
    let updated = initial
    while (Date.now() < deadline) {
      updated = (await inner.size()).height
      if (updated > initial) break
      await page.waitFor(100)
    }
    expect(updated).toBeGreaterThan(initial)
    console.log('provider button size inheritance', JSON.stringify({ initial, updated }))
  })
})
