const { defineCases } = require('./helpers/assertions')
defineCases('curtain', [
  {
    id: 'curtain.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'tap',
        selector: '#show'
      },
      {
        kind: 'size',
        selector: '.wd-curtain__image',
        property: 'width',
        expected: 200,
        tolerance: 1
      },
      {
        kind: 'tap',
        selector: '.wd-icon'
      },
      {
        kind: 'text',
        selector: '#events',
        expected: 'open:false;closed:1;clicks:0'
      }
    ]
  },
  {
    id: 'curtain.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'tap',
        selector: '#show'
      },
      {
        kind: 'size',
        selector: '.wd-curtain__image',
        property: 'width',
        expected: 200,
        tolerance: 1
      },
      {
        kind: 'tap',
        selector: '.wd-icon'
      },
      {
        kind: 'text',
        selector: '#events',
        expected: 'open:false;closed:1;clicks:0'
      },
      {
        kind: 'tap',
        selector: '#show'
      },
      {
        kind: 'tap',
        selector: '.wd-curtain__image'
      },
      {
        kind: 'text',
        selector: '#events',
        expected: 'open:false;closed:2;clicks:1'
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'tap',
        selector: '#show'
      },
      {
        kind: 'tap',
        selector: '.wd-curtain__image'
      },
      {
        kind: 'text',
        selector: '#events',
        expected: 'open:true;closed:2;clicks:2'
      },
      {
        kind: 'tap',
        selector: '.wd-icon'
      },
      {
        kind: 'text',
        selector: '#events',
        expected: 'open:false;closed:3;clicks:2'
      }
    ]
  }
])
