const { defineCases, steps } = require('./helpers/assertions')
const { testCase, openFixture, captureAfterEach } = require('./helpers/page')
defineCases('form', [
  {
    id: 'form.initial',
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
    id: 'form.update',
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

describe('Form 提示重置异步与禁用集成', () => {
  captureAfterEach('form-integration')
  testCase('[form.reset-messages] 公开重置清除错误提示但保留模型再校验仍失败', async () => {
    const page = await openFixture('form')
    await steps(page, [
      { kind: 'tap', selector: '#validate' },
      { kind: 'text', selector: '.wd-form-item__error-text', expected: '姓名必填' },
      { kind: 'tap', selector: '#reset' },
      { kind: 'count', selector: '.wd-form-item__error-text', expected: 0 },
      { kind: 'text', selector: '#model', expected: '{"name":"","enabled":false}' },
      { kind: 'tap', selector: '#validate' },
      { kind: 'text', selector: '.wd-form-item__error-text', expected: '姓名必填' }
    ])
  })
  testCase('[form.async-stale] 新模型校验成功后迟到旧错误不覆盖真实提示', async () => {
    const page = await openFixture('form')
    await steps(page, [
      { kind: 'tap', selector: '#race' },
      { kind: 'text', selector: '#race-state', expected: 'old:pending;new:valid' },
      { kind: 'count', selector: '.wd-form-item__error-text', expected: 0 },
      { kind: 'tap', selector: '#release' },
      { kind: 'text', selector: '#race-state', expected: 'old:invalid;new:valid' },
      { kind: 'count', selector: '.wd-form-item__error-text', expected: 0 },
      { kind: 'text', selector: '.wd-form-item__value', expected: '张三' }
    ])
  })
  testCase('[form.schema-rejection] schema 拒绝通过公开 Promise 告知且后续校验可恢复', async () => {
    const page = await openFixture('form')
    await steps(page, [
      { kind: 'tap', selector: '#reject' },
      { kind: 'text', selector: '#result', expected: 'FormSchemaError' },
      { kind: 'count', selector: '.wd-form-item__error-text', expected: 0 },
      { kind: 'tap', selector: '#fill' },
      { kind: 'tap', selector: '#validate' },
      { kind: 'text', selector: '#result', expected: 'valid' }
    ])
  })
  testCase('[form.disabled-inheritance] Form 到 FormItem 和 Switch 禁用继承解除后可点击', async () => {
    const page = await openFixture('form')
    await steps(page, [
      { kind: 'tap', selector: '#disable' },
      { kind: 'tap', selector: '.wd-switch' },
      { kind: 'text', selector: '#model', expected: '{"name":"","enabled":false}' },
      { kind: 'tap', selector: '#disable' },
      { kind: 'tap', selector: '.wd-switch' },
      { kind: 'text', selector: '#model', expected: '{"name":"","enabled":true}' }
    ])
  })
})
