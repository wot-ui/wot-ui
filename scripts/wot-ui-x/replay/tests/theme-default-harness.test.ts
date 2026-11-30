import assert from 'node:assert/strict'
import test from 'node:test'
import { JSDOM } from 'jsdom'
import { canonicalThemeDefaultElement, canonicalThemeDefaultHtml, themeDefaultDependencies } from '../theme-default-harness'

test('隐藏组件的注释占位与真实渲染节点仍可区分', () => {
  const { document } = new JSDOM('').window
  const placeholder = canonicalThemeDefaultElement(document.createComment('v-if'))
  assert.equal(placeholder, canonicalThemeDefaultElement(document.createComment('')))
  assert.notEqual(placeholder, canonicalThemeDefaultElement(document.createElement('view')))
  assert.notEqual(placeholder, canonicalThemeDefaultElement(document.createTextNode('')))
})

test('只归一化已知生成身份，保留不同节点及同一引用关系', () => {
  const first = '<view id="wot-tab-x-1"><text id="wot-tab-x-1-title" /></view><label for="wot-tab-x-1-title" />'
  const second = '<view id="wot-tab-x-55"><text id="wot-tab-x-55-title" /></view><label for="wot-tab-x-55-title" />'
  assert.equal(canonicalThemeDefaultHtml(first), canonicalThemeDefaultHtml(second))
  assert.notEqual(canonicalThemeDefaultHtml(first), canonicalThemeDefaultHtml(second.replace('for="wot-tab-x-55-title"', 'for="wot-tab-x-55"')))
})

test('不隐藏样式、内容、类名、公开ID或缺失节点', () => {
  const original = '<view id="wd-navbar-1" class="navbar" style="color:red"><text id="business-title">Title</text></view>'
  for (const changed of [
    original.replace('red', 'blue'),
    original.replace('Title', 'Changed'),
    original.replace('navbar"', 'other"'),
    original.replace('business-title', 'business-other'),
    original.replace('<text id="business-title">Title</text>', '')
  ])
    assert.notEqual(canonicalThemeDefaultHtml(original), canonicalThemeDefaultHtml(changed))
  assert.equal(canonicalThemeDefaultHtml('<view id="wd-navbar-business" />'), '<view id="wd-navbar-business" />')
})

test('无实际id节点的data-column身份也归一化，引用错误仍不等价', () => {
  const first = '<view data-column="wot-table-column-x-1" /><view id="wot-table-column-x-2" />'
  const second = '<view data-column="wot-table-column-x-5" /><view id="wot-table-column-x-6" />'
  assert.equal(canonicalThemeDefaultHtml(first), canonicalThemeDefaultHtml(second))
  assert.notEqual(canonicalThemeDefaultHtml(first), canonicalThemeDefaultHtml(second.replace('-x-6', '-x-5')))
})

test('递归收集真实父子配对组件并去重', () => {
  assert.deepEqual(
    themeDefaultDependencies(['wd-form'], {
      'wd-form': [
        {
          props: { model: {} },
          parent: { component: 'wd-config-provider', props: {} },
          children: [{ component: 'wd-form-item', props: { prop: 'a' }, children: [{ component: 'wd-input', props: {} }] }]
        }
      ]
    }),
    ['wd-form', 'wd-config-provider', 'wd-form-item', 'wd-input']
  )
})

test('DOM 默认比较忽略样式承载类，保留显式类、公开属性与文本', () => {
  const make = (html: string) => new JSDOM(html).window.document.querySelector('view') as unknown as Element
  const expected = canonicalThemeDefaultElement(
    make(
      '<view class="wd-button wd-button--primary-bg is-disabled wd-campaign" style="background-color:red;color:blue;display:flex" disabled="true"><text>Save</text></view>'
    ),
    ['color'],
    ['wd-campaign']
  )
  const migrated = canonicalThemeDefaultElement(
    make(
      '<view class="wd-button wd-button--primary-bg wd-button--padding-medium is-disabled wd-campaign" style="background-color:green;color:blue;display:flex" disabled="true"><text>Save</text></view>'
    ),
    ['color'],
    ['wd-campaign']
  )
  assert.equal(expected, migrated)

  const stateChanged = canonicalThemeDefaultElement(
    make(
      '<view class="wd-button wd-button--primary-bg is-disabled wd-campaign" style="background-color:green;color:blue;display:flex" disabled="false" aria-disabled="true"><text>Save</text></view>'
    ),
    ['color'],
    ['wd-campaign']
  )
  const explicitChanged = canonicalThemeDefaultElement(
    make('<view class="wd-button wd-campaign" style="background-color:green;color:red;display:flex" disabled="true"><text>Save</text></view>'),
    ['color'],
    ['wd-campaign']
  )
  const layoutChanged = canonicalThemeDefaultElement(
    make(
      '<view class="wd-button wd-campaign" style="background-color:green;color:blue;display:flex" disabled="true" aria-hidden="true"><text>Save</text></view>'
    ),
    ['color'],
    ['wd-campaign']
  )
  const textChanged = canonicalThemeDefaultElement(
    make('<view class="wd-button wd-campaign" style="background-color:green;color:blue;display:flex" disabled="true"><text>Submit</text></view>'),
    ['color'],
    ['wd-campaign']
  )
  assert.notEqual(expected, stateChanged)
  assert.notEqual(expected, explicitChanged)
  assert.notEqual(expected, layoutChanged)
  assert.notEqual(expected, textChanged)
  assert.notEqual(
    canonicalThemeDefaultElement(make('<view class="wd-button wd-one"><text>Save</text></view>'), [], ['wd-one']),
    canonicalThemeDefaultElement(make('<view class="wd-button wd-two"><text>Save</text></view>'), [], ['wd-two'])
  )
  assert.equal(
    canonicalThemeDefaultElement(make('<view><text>（1/2）</text></view>')),
    canonicalThemeDefaultElement(make('<view><text> （1/2） </text></view>'))
  )
  assert.notEqual(
    canonicalThemeDefaultElement(make('<view><text>（1/2）</text></view>')),
    canonicalThemeDefaultElement(make('<view><text>（1/3）</text></view>'))
  )
  assert.notEqual(
    canonicalThemeDefaultElement(make('<view><text>前置 内容</text></view>')),
    canonicalThemeDefaultElement(make('<view><text>前置内容</text></view>'))
  )
})

test('DOM 默认比较忽略 Vue 编译 scope，但保留业务 data 属性', () => {
  const make = (html: string) => new JSDOM(html).window.document.querySelector('view') as unknown as Element
  assert.equal(
    canonicalThemeDefaultElement(make('<view data-v-085c37d1="" data-state="ready"><text>Save</text></view>')),
    canonicalThemeDefaultElement(make('<view data-v-35ddadee="" data-state="ready"><text>Save</text></view>'))
  )
  assert.notEqual(
    canonicalThemeDefaultElement(make('<view data-state="ready"><text>Save</text></view>')),
    canonicalThemeDefaultElement(make('<view data-state="busy"><text>Save</text></view>'))
  )
  assert.notEqual(
    canonicalThemeDefaultElement(make('<view data-business-id="a"><text>Save</text></view>')),
    canonicalThemeDefaultElement(make('<view data-business-id="b"><text>Save</text></view>'))
  )
})
