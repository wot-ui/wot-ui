const { defineCases } = require('./helpers/assertions')
defineCases('empty', [
  {
    id: 'empty.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'text',
        selector: '.wd-icon__glyph',
        expected: '\uE7CD'
      },
      {
        kind: 'text',
        selector: '.wd-empty__text-content',
        expected: '暂无数据'
      },
      {
        kind: 'text',
        selector: '#bottom',
        expected: '重试入口'
      }
    ]
  },
  {
    id: 'empty.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'text',
        selector: '.wd-icon__glyph',
        expected: '\uE7CD'
      },
      {
        kind: 'text',
        selector: '.wd-empty__text-content',
        expected: '暂无数据'
      },
      {
        kind: 'text',
        selector: '#bottom',
        expected: '重试入口'
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'count',
        selector: '.wd-empty__text-content',
        expected: 0
      },
      {
        kind: 'text',
        selector: '.wd-icon__glyph',
        expected: '\uE6F7'
      },
      {
        kind: 'text',
        selector: '#bottom',
        expected: '重试入口'
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'text',
        selector: '.wd-empty__text-content',
        expected: '暂无数据'
      },
      {
        kind: 'text',
        selector: '.wd-icon__glyph',
        expected: '\uE7CD'
      }
    ]
  }
])
