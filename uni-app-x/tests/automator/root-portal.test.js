const { defineCases } = require('./helpers/assertions')
defineCases('root-portal', [
  {
    id: 'root-portal.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'text',
        selector: '#content',
        expected: '内联内容'
      },
      {
        kind: 'text',
        selector: '#result',
        expected: 'mode:inline;error:'
      }
    ]
  },
  {
    id: 'root-portal.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'text',
        selector: '#content',
        expected: '内联内容'
      },
      {
        kind: 'text',
        selector: '#result',
        expected: 'mode:inline;error:'
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'text',
        selector: '#result',
        expected: 'mode:inline;error:missing-provider'
      },
      {
        kind: 'count',
        selector: '.wd-root-portal',
        expected: 0
      }
    ]
  }
])
