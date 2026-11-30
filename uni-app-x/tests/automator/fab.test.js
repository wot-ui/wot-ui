const { defineCases } = require('./helpers/assertions')
defineCases('fab', [
  {
    id: 'fab.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'laidOut',
        selector: '.wd-fab',
        expected: true
      },
      {
        kind: 'style',
        selector: '.wd-fab',
        property: 'visibility',
        expected: 'visible'
      },
      {
        kind: 'count',
        selector: '.wd-fab__actions',
        expected: 0
      },
      {
        kind: 'tap',
        selector: '.wd-button__native'
      },
      {
        kind: 'text',
        selector: '#result',
        expected: 'active:false'
      },
      {
        kind: 'text',
        selector: '#clicks',
        expected: 'clicks:0'
      }
    ]
  },
  {
    id: 'fab.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'tap',
        selector: '.wd-button__native'
      },
      {
        kind: 'text',
        selector: '#result',
        expected: 'active:false'
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'tap',
        selector: '.wd-button__native'
      },
      {
        kind: 'text',
        selector: '#result',
        expected: 'active:true'
      },
      {
        kind: 'count',
        selector: '.wd-fab__actions--top',
        expected: 1
      },
      {
        kind: 'laidOut',
        selector: '.wd-fab__actions',
        expected: true
      },
      {
        kind: 'settle',
        ms: 100
      },
      {
        kind: 'style',
        selector: '.wd-fab__actions',
        property: 'opacity',
        expected: '1'
      },
      {
        kind: 'text',
        selector: '#action',
        expected: '操作入口'
      },
      {
        kind: 'tap',
        selector: '.wd-button__native'
      },
      {
        kind: 'text',
        selector: '#result',
        expected: 'active:false'
      },
      {
        kind: 'settle',
        ms: 350
      },
      {
        kind: 'count',
        selector: '.wd-fab__actions',
        expected: 0
      }
    ]
  }
])
