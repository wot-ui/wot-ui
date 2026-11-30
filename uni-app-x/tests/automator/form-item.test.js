const { defineCases } = require('./helpers/assertions')
defineCases('form-item', [
  {
    id: 'form-item.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'text',
        selector: '.wd-form-item__placeholder',
        expected: '请填写姓名'
      },
      {
        kind: 'tap',
        selector: '#validate'
      },
      {
        kind: 'text',
        selector: '#result',
        expected: 'invalid'
      },
      {
        kind: 'text',
        selector: '.wd-form-item__error-text',
        expected: '姓名必填'
      }
    ]
  },
  {
    id: 'form-item.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'text',
        selector: '.wd-form-item__placeholder',
        expected: '请填写姓名'
      },
      {
        kind: 'tap',
        selector: '#validate'
      },
      {
        kind: 'text',
        selector: '#result',
        expected: 'invalid'
      },
      {
        kind: 'text',
        selector: '.wd-form-item__error-text',
        expected: '姓名必填'
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'text',
        selector: '.wd-form-item__placeholder',
        expected: '请填写联系人'
      },
      {
        kind: 'tap',
        selector: '#validate'
      },
      {
        kind: 'text',
        selector: '#result',
        expected: 'invalid'
      },
      {
        kind: 'text',
        selector: '.wd-form-item__error-text',
        expected: '联系人必填'
      },
      {
        kind: 'tap',
        selector: '#fill'
      },
      {
        kind: 'tap',
        selector: '#validate'
      },
      {
        kind: 'text',
        selector: '#result',
        expected: 'valid'
      },
      {
        kind: 'count',
        selector: '.wd-form-item__error-text',
        expected: 0
      },
      {
        kind: 'text',
        selector: '.wd-form-item__value',
        expected: '张三'
      }
    ]
  }
])
