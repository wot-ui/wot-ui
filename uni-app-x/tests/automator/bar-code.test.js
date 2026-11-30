const { defineCases } = require('./helpers/assertions')
defineCases('bar-code', [
  {
    id: 'bar-code.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'tap',
        selector: '#export'
      },
      {
        kind: 'png',
        selector: '#file-data',
        expected: true
      }
    ]
  },
  {
    id: 'bar-code.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'tap',
        selector: '#export'
      },
      {
        kind: 'png',
        selector: '#file-data',
        expected: true
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'tap',
        selector: '#export'
      },
      {
        kind: 'png',
        selector: '#file-data',
        expected: true
      },
      {
        kind: 'text',
        selector: '#image-changed',
        expected: 'true'
      },
      {
        kind: 'tap',
        selector: '#empty'
      },
      {
        kind: 'size',
        selector: '.wd-bar-code',
        property: 'width',
        expected: 0,
        tolerance: 0.1
      },
      {
        kind: 'tap',
        selector: '#export'
      },
      {
        kind: 'text',
        selector: '#result',
        expected: 'Error: Barcode value is empty'
      },
      {
        kind: 'tap',
        selector: '#empty'
      },
      {
        kind: 'tap',
        selector: '#export'
      },
      {
        kind: 'png',
        selector: '#file-data',
        expected: true
      }
    ]
  }
])
