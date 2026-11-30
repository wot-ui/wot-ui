const { defineCases, steps } = require('./helpers/assertions')
const { testCase, openFixture, captureAfterEach } = require('./helpers/page')

async function choose(page, label) {
  const deadline = Date.now() + 6000
  while (Date.now() < deadline) {
    const rows = await page.$$('.wd-cascader__list-item')
    for (const row of rows) {
      const text = await row.$('.wd-cascader__list-item-label')
      if (text && (await text.text()) === label) {
        await row.tap()
        return
      }
    }
    await page.waitFor(100)
  }
  throw new Error(`未出现级联选项 ${label}`)
}
defineCases('cascader', [
  {
    id: 'cascader.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'tap',
        selector: '#show'
      },
      {
        kind: 'text',
        selector: '.wd-cascader__list-item-label',
        expected: '叶子'
      },
      {
        kind: 'tap',
        selector: '.wd-cascader__list-item'
      },
      {
        kind: 'text',
        selector: '#result',
        expected: 'value:;changes:0'
      }
    ]
  },
  {
    id: 'cascader.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'tap',
        selector: '#show'
      },
      {
        kind: 'text',
        selector: '.wd-cascader__list-item-label',
        expected: '叶子'
      },
      {
        kind: 'tap',
        selector: '.wd-cascader__list-item'
      },
      {
        kind: 'text',
        selector: '#result',
        expected: 'value:;changes:0'
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'tap',
        selector: '.wd-cascader__list-item'
      },
      {
        kind: 'text',
        selector: '#result',
        expected: 'value:a;changes:1'
      }
    ]
  }
])

describe('Cascader 多级路径与异步加载', () => {
  captureAfterEach('cascader-path')
  testCase('[cascader.tree-path] 选择父子节点后确认叶子值及完整路径并关闭', async () => {
    const page = await openFixture('cascader')
    await steps(page, [
      { kind: 'tap', selector: '#tree' },
      { kind: 'tap', selector: '#show' }
    ])
    await choose(page, '父项')
    await steps(page, [{ kind: 'text', selector: '#result', expected: 'value:;changes:0' }])
    await choose(page, '子项')
    await steps(page, [
      { kind: 'text', selector: '#result', expected: 'value:leaf;changes:1' },
      { kind: 'text', selector: '#payload', expected: '"leaf";root/leaf' },
      { kind: 'text', selector: '#visible', expected: 'visible:false' }
    ])
  })
  testCase('[cascader.lazy-path] 异步子项加载后回传数组路径且叶子不重复加载', async () => {
    const page = await openFixture('cascader')
    await steps(page, [
      { kind: 'tap', selector: '#lazy' },
      { kind: 'tap', selector: '#show' }
    ])
    await choose(page, '异步父项')
    await choose(page, '异步子项')
    await steps(page, [
      { kind: 'text', selector: '#result', expected: 'value:root,lazy-leaf;changes:1' },
      { kind: 'text', selector: '#payload', expected: '["root","lazy-leaf"];root/lazy-leaf' },
      { kind: 'text', selector: '#loads', expected: 'loads:1' },
      { kind: 'text', selector: '#visible', expected: 'visible:false' }
    ])
  })
  testCase('[cascader.closed-late-load] 关闭后迟到子项不污染重开且新加载仍可确认', async () => {
    const page = await openFixture('cascader')
    await steps(page, [
      { kind: 'tap', selector: '#stale' },
      { kind: 'tap', selector: '#show' }
    ])
    await choose(page, '异步父项')
    await steps(page, [{ kind: 'text', selector: '#loads', expected: 'loads:1' }])
    const close = await page.$('.wd-action-sheet__close')
    await (await close.$('.wd-icon')).tap()
    await steps(page, [
      { kind: 'text', selector: '#visible', expected: 'visible:false' },
      { kind: 'tap', selector: '#release' },
      { kind: 'text', selector: '#released', expected: 'released:1' },
      { kind: 'text', selector: '#result', expected: 'value:;changes:0' },
      { kind: 'tap', selector: '#show' }
    ])
    await choose(page, '异步父项')
    await choose(page, '异步子项')
    await steps(page, [
      { kind: 'text', selector: '#loads', expected: 'loads:2' },
      { kind: 'text', selector: '#payload', expected: '["root","lazy-leaf"];root/lazy-leaf' },
      { kind: 'text', selector: '#visible', expected: 'visible:false' }
    ])
  })
})
