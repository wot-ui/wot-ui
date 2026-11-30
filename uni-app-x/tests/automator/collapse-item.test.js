const { defineCases } = require('./helpers/assertions')
defineCases('collapse-item', [
  {
    id: 'collapse-item.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'tap',
        selector: '.wd-collapse-item__header'
      },
      {
        kind: 'text',
        selector: '#value',
        expected: 'value:'
      }
    ]
  },
  {
    id: 'collapse-item.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'tap',
        selector: '.wd-collapse-item__header'
      },
      {
        kind: 'text',
        selector: '#value',
        expected: 'value:'
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'tap',
        selector: '.wd-collapse-item__header'
      },
      {
        kind: 'text',
        selector: '#hook-state',
        expected: 'calls:1;settled:1;allowed:false'
      },
      {
        kind: 'text',
        selector: '#value',
        expected: 'value:'
      },
      {
        kind: 'size',
        selector: '.wd-collapse-item__wrapper',
        property: 'height',
        expected: 0,
        tolerance: 0.1
      },
      {
        kind: 'tap',
        selector: '#allow'
      },
      {
        kind: 'tap',
        selector: '.wd-collapse-item__header'
      },
      {
        kind: 'text',
        selector: '#value',
        expected: 'value:a'
      },
      {
        kind: 'text',
        selector: '#hook-state',
        expected: 'calls:2;settled:2;allowed:true'
      },
      {
        kind: 'laidOut',
        selector: '.wd-collapse-item__wrapper',
        expected: true
      },
      {
        kind: 'tap',
        selector: '.wd-collapse-item__header'
      },
      {
        kind: 'text',
        selector: '#value',
        expected: 'value:'
      },
      {
        kind: 'size',
        selector: '.wd-collapse-item__wrapper',
        property: 'height',
        expected: 0,
        tolerance: 0.1
      }
    ]
  }
])
