const { defineCases } = require('./helpers/assertions')
const { testCase, openFixture, captureAfterEach } = require('./helpers/page')
const { steps } = require('./helpers/assertions')
defineCases('gap', [
  {
    id: 'gap.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'size',
        selector: '.wd-gap',
        property: 'height',
        expected: 20,
        tolerance: 1
      }
    ]
  },
  {
    id: 'gap.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'size',
        selector: '.wd-gap',
        property: 'height',
        expected: 20,
        tolerance: 1
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'size',
        selector: '.wd-gap',
        property: 'height',
        expected: 40,
        tolerance: 1
      }
    ]
  },
  {
    id: 'gap.default-zero',
    title: '默认透明背景和14px高度，数值0不回退',
    steps: [
      { kind: 'tap', selector: '#default' },
      { kind: 'size', selector: '.wd-gap', property: 'height', expected: 14, tolerance: 1 },
      { kind: 'style', selector: '.wd-gap', property: 'background-color', expected: '#00000000' },
      { kind: 'tap', selector: '#zero' },
      { kind: 'size', selector: '.wd-gap', property: 'height', expected: 0, tolerance: 0.1 }
    ]
  },
  {
    id: 'gap.appearance',
    title: '外部类背景、显式背景和根样式按优先级切换',
    steps: [
      { kind: 'style', selector: '.wd-gap', property: 'background-color', expected: '#fef3c7' },
      { kind: 'tap', selector: '#color' },
      { kind: 'style', selector: '.wd-gap', property: 'background-color', expected: '#0f766e' },
      { kind: 'tap', selector: '#custom' },
      { kind: 'style', selector: '.wd-gap', property: 'background-color', expected: '#dbeafe' },
      { kind: 'size', selector: '.wd-gap', property: 'width', expected: 150, tolerance: 1 },
      { kind: 'size', selector: '.wd-gap', property: 'height', expected: 12, tolerance: 1 }
    ]
  }
])

describe('gap 实际单位与安全区', () => {
  captureAfterEach('gap-native')
  testCase('[gap.rpx] rpx高度按当前窗口宽度换算', async () => {
    const page = await openFixture('gap')
    const info = await program.systemInfo()
    await steps(page, [
      { kind: 'tap', selector: '#rpx' },
      { kind: 'size', selector: '.wd-gap', property: 'height', expected: (120 * info.windowWidth) / 750, tolerance: 1 }
    ])
  })
  testCase('[gap.safe-area] 安全区解析为设备底部间距且关闭后清零', async () => {
    const page = await openFixture('gap')
    const info = await program.systemInfo()
    const expected = Number(info.safeAreaInsets?.bottom ?? 0)
    await steps(page, [
      { kind: 'tap', selector: '#safe' },
      { kind: 'text', selector: '#state', expected: 'mode:safe;safe:true;colored:false' }
    ])
    const gap = await page.$('.wd-gap')
    await page.waitFor(async () => Math.abs(Number.parseFloat(await gap.style('padding-bottom')) - expected) <= 1)
    console.log('gap safe area', JSON.stringify({ expected, padding: await gap.style('padding-bottom'), size: await gap.size(), info }))
    expect(Number.parseFloat(await gap.style('height'))).toBeCloseTo(120, 0)
    await steps(page, [
      { kind: 'tap', selector: '#safe' },
      { kind: 'text', selector: '#state', expected: 'mode:safe;safe:false;colored:false' }
    ])
    await page.waitFor(async () => Number.parseFloat(await gap.style('padding-bottom')) === 0)
    expect(Number.parseFloat(await gap.style('padding-bottom'))).toBe(0)
    expect(Number.parseFloat(await gap.style('height'))).toBeCloseTo(120, 0)
  })
})
