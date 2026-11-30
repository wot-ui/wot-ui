const { defineCases, steps } = require('./helpers/assertions')
const { testCase, openFixture, captureAfterEach } = require('./helpers/page')
defineCases('drop-menu', [
  {
    id: 'drop-menu.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'tap',
        selector: '.wd-drop-menu__option'
      },
      {
        kind: 'count',
        selector: '.wd-drop-item__option',
        expected: 0
      }
    ]
  },
  {
    id: 'drop-menu.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'tap',
        selector: '.wd-drop-menu__option'
      },
      {
        kind: 'count',
        selector: '.wd-drop-item__option',
        expected: 0
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'tap',
        selector: '.wd-drop-menu__option'
      },
      {
        kind: 'text',
        selector: '.wd-drop-item__title-text',
        expected: '选项乙'
      },
      {
        kind: 'tap',
        selector: '.wd-drop-item__option'
      },
      {
        kind: 'text',
        selector: '#result',
        expected: 'b'
      }
    ]
  }
])

describe('DropMenu 展开互斥与异步拦截', () => {
  captureAfterEach('drop-menu-toggle')
  testCase('[drop-menu.mutual-open] 打开第二项关闭第一项选择后仅更新第二项并关闭', async () => {
    const page = await openFixture('drop-menu')
    await steps(page, [
      { kind: 'tap', selector: '#multiple' },
      { kind: 'count', selector: '.wd-drop-menu__option', expected: 2 },
      { kind: 'tap', selector: '.wd-drop-menu__option', index: 0 },
      { kind: 'text', selector: '#states', expected: 'first:true;second:false' },
      { kind: 'style', selector: '.wd-drop-item__transition', index: 0, property: 'display', expected: 'flex' },
      { kind: 'tap', selector: '.wd-drop-menu__option', index: 1 },
      { kind: 'text', selector: '#states', expected: 'first:false;second:true' },
      { kind: 'count', selector: '.wd-drop-item__transition', expected: 1 },
      { kind: 'style', selector: '.wd-drop-item__transition', property: 'display', expected: 'flex' },
      { kind: 'text', selector: '.wd-drop-item__title-text', expected: '选项丁' }
    ])
    const options = await page.$$('.wd-drop-item__option')
    for (const option of options) {
      const label = await option.$('.wd-drop-item__title-text')
      if (label && (await label.text()) === '选项丁') {
        await option.tap()
        break
      }
    }
    await steps(page, [
      { kind: 'text', selector: '#second-value', expected: 'd' },
      { kind: 'text', selector: '#result', expected: 'a' },
      { kind: 'text', selector: '#states', expected: 'first:false;second:false' },
      { kind: 'count', selector: '.wd-drop-item__transition', expected: 0 }
    ])
  })
  testCase('[drop-menu.before-toggle] 异步拒绝首次展开再次允许后打开并可关闭', async () => {
    const page = await openFixture('drop-menu')
    await steps(page, [
      { kind: 'tap', selector: '#guard' },
      { kind: 'tap', selector: '.wd-drop-menu__option' },
      { kind: 'text', selector: '#attempts', expected: 'attempts:1;target:true' },
      { kind: 'settle', ms: 200 },
      { kind: 'text', selector: '#states', expected: 'first:false;second:false' },
      { kind: 'count', selector: '.wd-drop-item__option', expected: 0 },
      { kind: 'tap', selector: '.wd-drop-menu__option' },
      { kind: 'text', selector: '#states', expected: 'first:true;second:false' },
      { kind: 'text', selector: '.wd-drop-item__title-text', expected: '选项乙' },
      { kind: 'tap', selector: '.wd-drop-menu__option' },
      { kind: 'text', selector: '#attempts', expected: 'attempts:3;target:false' },
      { kind: 'text', selector: '#states', expected: 'first:false;second:false' },
      { kind: 'count', selector: '.wd-drop-item__transition', expected: 0 }
    ])
  })
})
