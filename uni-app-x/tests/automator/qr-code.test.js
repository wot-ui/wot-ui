const { defineCases, steps } = require('./helpers/assertions')
const { testCase, openFixture, captureAfterEach } = require('./helpers/page')
defineCases('qr-code', [
  {
    id: 'qr-code.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'tap',
        selector: '#export'
      },
      { kind: 'text', selector: '#result', expected: 'exported:1' },
      {
        kind: 'qr',
        selector: '#file-data',
        expected: 'WOT-AUTOMATION'
      }
    ]
  },
  {
    id: 'qr-code.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'tap',
        selector: '#export'
      },
      { kind: 'text', selector: '#result', expected: 'exported:1' },
      {
        kind: 'qr',
        selector: '#file-data',
        expected: 'WOT-AUTOMATION'
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      { kind: 'text', selector: '#qr-text', expected: 'WOT-UPDATED' },
      {
        kind: 'tap',
        selector: '#export'
      },
      { kind: 'text', selector: '#result', expected: 'exported:2' },
      {
        kind: 'qr',
        selector: '#file-data',
        expected: 'WOT-UPDATED'
      }
    ]
  }
])

describe('QRCode 错误恢复和多实例', () => {
  captureAfterEach('qr-code-boundaries')
  testCase('[qr-code.error-recovery] 非法边距上报且导出拒绝恢复及logo失败降级仍可解码', async () => {
    const page = await openFixture('qr-code')
    await steps(page, [
      { kind: 'tap', selector: '.wd-qr-code' },
      { kind: 'text', selector: '#clicks', expected: 'clicks:1' },
      { kind: 'tap', selector: '#invalid-margin' },
      { kind: 'text', selector: '#errors', expected: 'errors:margin' },
      { kind: 'tap', selector: '#export' },
      { kind: 'text', selector: '#result', expected: 'rejected:margin:1' },
      { kind: 'text', selector: '#file-data', expected: '' },
      { kind: 'tap', selector: '#recover' },
      { kind: 'tap', selector: '#export' },
      { kind: 'text', selector: '#result', expected: 'exported:2' },
      { kind: 'qr', selector: '#file-data', expected: 'WOT-AUTOMATION' },
      { kind: 'tap', selector: '#bad-logo' },
      { kind: 'text', selector: '#errors', expected: 'errors:margin,logo' },
      { kind: 'tap', selector: '#export' },
      { kind: 'text', selector: '#result', expected: 'exported:3' },
      { kind: 'qr', selector: '#file-data', expected: 'WOT-AUTOMATION' },
      { kind: 'tap', selector: '#recover' },
      { kind: 'tap', selector: '#change' },
      { kind: 'tap', selector: '#export' },
      { kind: 'text', selector: '#result', expected: 'exported:4' },
      { kind: 'qr', selector: '#file-data', expected: 'WOT-UPDATED' },
      { kind: 'text', selector: '#errors', expected: 'errors:margin,logo' }
    ])
  })

  testCase('[qr-code.multi-instance] 两实例导出内容隔离更新卸载重建不串码', async () => {
    const page = await openFixture('qr-code')
    await steps(page, [
      { kind: 'tap', selector: '#multiple' },
      { kind: 'count', selector: '.wd-qr-code', expected: 2 },
      { kind: 'tap', selector: '#export' },
      { kind: 'text', selector: '#result', expected: 'exported:1' },
      { kind: 'qr', selector: '#file-data', expected: 'WOT-AUTOMATION' },
      { kind: 'tap', selector: '#second-export' },
      { kind: 'text', selector: '#second-result', expected: 'exported:1' },
      { kind: 'qr', selector: '#second-data', expected: 'WOT-SECOND' },
      { kind: 'tap', selector: '#change' },
      { kind: 'tap', selector: '#export' },
      { kind: 'text', selector: '#result', expected: 'exported:2' },
      { kind: 'qr', selector: '#file-data', expected: 'WOT-UPDATED' },
      { kind: 'tap', selector: '#second-export' },
      { kind: 'text', selector: '#second-result', expected: 'exported:2' },
      { kind: 'qr', selector: '#second-data', expected: 'WOT-SECOND' },
      { kind: 'tap', selector: '#multiple' },
      { kind: 'count', selector: '.wd-qr-code', expected: 1 },
      { kind: 'tap', selector: '#multiple' },
      { kind: 'tap', selector: '#second-export' },
      { kind: 'text', selector: '#second-result', expected: 'exported:3' },
      { kind: 'qr', selector: '#second-data', expected: 'WOT-SECOND' },
      { kind: 'text', selector: '#errors', expected: 'errors:' }
    ])
    const ids = await Promise.all((await page.$$('canvas')).map((canvas) => canvas.attribute('id')))
    expect(ids.length).toBe(2)
    expect(ids.every(Boolean)).toBe(true)
    expect(new Set(ids).size).toBe(2)
  })
})
