const { steps } = require('./helpers/assertions')
const { testCase, openFixture, tapButton, captureAfterEach } = require('./helpers/page')

describe('Button 与原生条件插槽对照', () => {
  captureAfterEach('button-slot-control')
  testCase('[button.slot-child-conditional] 固定默认插槽中的条件内容更新且实际按钮可点击', async () => {
    const page = await openFixture('button-slot-control')
    await steps(page, [
      { kind: 'count', selector: '#inner-slot', expected: 0 },
      { kind: 'count', selector: '#button-inner-slot', expected: 0 },
      { kind: 'tap', selector: '#toggle' },
      { kind: 'text', selector: '#state', expected: 'shown:true' },
      { kind: 'text', selector: '#inner-slot', expected: '固定插槽内的条件内容' },
      { kind: 'text', selector: '#button-inner-slot', expected: '按钮固定插槽内容' }
    ])
    await tapButton(page, '#button-target')
    await steps(page, [
      { kind: 'text', selector: '#clicks', expected: 'clicks:1' },
      { kind: 'tap', selector: '#toggle' },
      { kind: 'text', selector: '#state', expected: 'shown:false' },
      { kind: 'count', selector: '#inner-slot', expected: 0 },
      { kind: 'count', selector: '#button-inner-slot', expected: 0 }
    ])
  })
  testCase('[button.native-conditional-slot] 无 Wot 原生参照条件默认插槽应动态替换回退内容', async () => {
    const page = await openFixture('button-slot-control')
    await steps(page, [
      { kind: 'count', selector: '#conditional-slot', expected: 0 },
      { kind: 'tap', selector: '#toggle' },
      { kind: 'text', selector: '#state', expected: 'shown:true' },
      { kind: 'text', selector: '#conditional-slot', expected: '原生条件插槽' }
    ])
  })
})
