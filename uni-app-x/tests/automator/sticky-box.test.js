const { defineCases } = require('./helpers/assertions')
defineCases('sticky-box', [
  {
    id: 'sticky-box.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'text',
        selector: '#content',
        expected: '粘性内容'
      },
      {
        kind: 'size',
        selector: '.wd-sticky',
        property: 'height',
        expected: 40,
        tolerance: 1
      }
    ]
  },
  {
    id: 'sticky-box.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'text',
        selector: '#content',
        expected: '粘性内容'
      },
      {
        kind: 'size',
        selector: '.wd-sticky',
        property: 'height',
        expected: 40,
        tolerance: 1
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'size',
        selector: '.wd-sticky',
        property: 'height',
        expected: 80,
        tolerance: 1
      }
    ]
  }
])
