const { defineCases } = require('./helpers/assertions')
defineCases('navbar-capsule', [
  {
    id: 'navbar-capsule.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'count',
        selector: '.wd-navbar-capsule__item',
        expected: 2
      },
      {
        kind: 'count',
        selector: '.wd-navbar-capsule__separator',
        expected: 1
      },
      {
        kind: 'tap',
        selector: '.wd-navbar-capsule__item'
      },
      {
        kind: 'text',
        selector: '#value',
        expected: 'backs:1;homes:0'
      }
    ]
  },
  {
    id: 'navbar-capsule.home-action',
    title: '第二触点只触发 back-home 且双触点保持可见',
    steps: [
      {
        kind: 'count',
        selector: '.wd-navbar-capsule__item',
        expected: 2
      },
      {
        kind: 'tap',
        selector: '.wd-navbar-capsule__item',
        index: 1
      },
      {
        kind: 'text',
        selector: '#value',
        expected: 'backs:0;homes:1'
      },
      {
        kind: 'tap',
        selector: '.wd-navbar-capsule__item',
        index: 0
      },
      {
        kind: 'text',
        selector: '#value',
        expected: 'backs:1;homes:1'
      }
    ]
  },
  {
    id: 'navbar-capsule.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'tap',
        selector: '.wd-navbar-capsule__item'
      },
      {
        kind: 'text',
        selector: '#value',
        expected: 'backs:1;homes:0'
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'count',
        selector: '.wd-navbar-capsule',
        expected: 0
      }
    ]
  }
])
