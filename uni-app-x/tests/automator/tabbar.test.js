const { defineCases, steps } = require('./helpers/assertions')
const { testCase, openFixture, captureAfterEach } = require('./helpers/page')
defineCases('tabbar', [
  {
    id: 'tabbar.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'tap',
        selector: '.wd-tabbar-item',
        index: 1
      },
      {
        kind: 'text',
        selector: '#value',
        expected: 'value:b'
      }
    ]
  },
  {
    id: 'tabbar.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'tap',
        selector: '.wd-tabbar-item',
        index: 1
      },
      {
        kind: 'text',
        selector: '#value',
        expected: 'value:b'
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'tap',
        selector: '.wd-tabbar-item',
        index: 0
      },
      {
        kind: 'text',
        selector: '#value',
        expected: 'value:a'
      }
    ]
  }
])

describe('Tabbar 拦截与动态布局', () => {
  captureAfterEach('tabbar-interactions')
  testCase('[tabbar.async-change] 异步拒绝恢复同项不触发以及目标卸载使迟到允许失效', async () => {
    const page = await openFixture('tabbar')
    await steps(page, [
      { kind: 'tap', selector: '#async' },
      { kind: 'tap', selector: '.wd-tabbar-item', index: 1 },
      { kind: 'text', selector: '#events', expected: 'calls:1;changes:0;last:' },
      { kind: 'text', selector: '#value', expected: 'value:a' },
      { kind: 'tap', selector: '#deny' },
      { kind: 'tap', selector: '.wd-tabbar-item', index: 1 },
      { kind: 'text', selector: '#events', expected: 'calls:2;changes:0;last:' },
      { kind: 'tap', selector: '#allow' },
      { kind: 'text', selector: '#value', expected: 'value:b' },
      { kind: 'text', selector: '#events', expected: 'calls:2;changes:1;last:string:b' },
      { kind: 'tap', selector: '.wd-tabbar-item', index: 1 },
      { kind: 'settle', ms: 100 },
      { kind: 'text', selector: '#events', expected: 'calls:2;changes:1;last:string:b' },
      { kind: 'tap', selector: '.wd-tabbar-item', index: 0 },
      { kind: 'tap', selector: '#allow' },
      { kind: 'text', selector: '#value', expected: 'value:a' },
      { kind: 'tap', selector: '.wd-tabbar-item', index: 1 },
      { kind: 'text', selector: '#events', expected: 'calls:4;changes:2;last:string:a' },
      { kind: 'tap', selector: '#remove-b' },
      { kind: 'count', selector: '.wd-tabbar-item', expected: 1 },
      { kind: 'tap', selector: '#allow' },
      { kind: 'settle', ms: 100 },
      { kind: 'text', selector: '#value', expected: 'value:a' },
      { kind: 'text', selector: '#events', expected: 'calls:4;changes:2;last:string:a' }
    ])
  })

  testCase('[tabbar.index-fixed] 无名动态子项按实际顺序回传数字索引固定占位与条高一致', async () => {
    const page = await openFixture('tabbar')
    await steps(page, [
      { kind: 'tap', selector: '#indexed' },
      { kind: 'text', selector: '#typed', expected: 'number:0' },
      { kind: 'tap', selector: '#reverse' },
      { kind: 'text', selector: '.wd-tabbar-item__body-title', index: 0, expected: 'B' },
      { kind: 'tap', selector: '.wd-tabbar-item', index: 1 },
      { kind: 'text', selector: '#typed', expected: 'number:1' },
      { kind: 'text', selector: '#events', expected: 'calls:0;changes:1;last:number:1' },
      { kind: 'tap', selector: '#fixed' },
      { kind: 'style', selector: '.wd-tabbar', property: 'position', expected: 'fixed' }
    ])
    const deadline = Date.now() + 6000
    let geometry
    do {
      const bar = await page.$('.wd-tabbar')
      const wrapper = await page.$('.wd-tabbar__wrapper')
      geometry = { bar: (await bar.size()).height, placeholder: (await wrapper.size()).height }
      if (geometry.bar > 0 && Math.abs(geometry.bar - geometry.placeholder) <= 1) break
      await page.waitFor(100)
    } while (Date.now() < deadline)
    console.log('tabbar actual placeholder', JSON.stringify(geometry))
    expect(geometry.bar).toBeGreaterThan(0)
    expect(Math.abs(geometry.bar - geometry.placeholder)).toBeLessThanOrEqual(1)
    await steps(page, [
      { kind: 'tap', selector: '.wd-tabbar-item', index: 0 },
      { kind: 'text', selector: '#typed', expected: 'number:0' },
      { kind: 'tap', selector: '#fixed' },
      { kind: 'style', selector: '.wd-tabbar', property: 'position', expected: 'relative' }
    ])
  })
})
