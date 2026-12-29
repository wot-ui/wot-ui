const { defineCases } = require('./helpers/assertions')
const { testCase, openFixture, captureAfterEach } = require('./helpers/page')
const { steps } = require('./helpers/assertions')
defineCases('text', [
  {
    id: 'text.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'text',
        selector: '.wd-text__content',
        expected: '前:第一段:后'
      }
    ]
  },
  {
    id: 'text.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'text',
        selector: '.wd-text__content',
        expected: '前:第一段:后'
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'text',
        selector: '.wd-text__content',
        expected: '前:第二段:后'
      },
      {
        kind: 'style',
        selector: '.wd-text__content',
        property: 'font-size',
        expected: '24px'
      }
    ]
  },
  {
    id: 'text.zero-price-date',
    title: '数字零、金额和固定本地日期显示真实格式化结果',
    steps: [
      { kind: 'tap', selector: '#zero' },
      { kind: 'text', selector: '.wd-text__content', expected: '0' },
      { kind: 'tap', selector: '#price' },
      { kind: 'text', selector: '.wd-text__content', expected: '16,354.16' },
      { kind: 'tap', selector: '#date' },
      { kind: 'text', selector: '.wd-text__content', expected: '2026-01-02' }
    ]
  },
  {
    id: 'text.mask',
    title: '电话号码和姓名脱敏可切换并还原原值',
    steps: [
      { kind: 'tap', selector: '#phone' },
      { kind: 'text', selector: '.wd-text__content', expected: '18888888888' },
      { kind: 'tap', selector: '#mask' },
      { kind: 'text', selector: '.wd-text__content', expected: '188****8888' },
      { kind: 'tap', selector: '#mask' },
      { kind: 'text', selector: '.wd-text__content', expected: '18888888888' },
      { kind: 'tap', selector: '#name' },
      { kind: 'text', selector: '.wd-text__content', expected: '张**三' }
    ]
  },
  {
    id: 'text.types',
    title: '五种主题类型在实际文本节点响应颜色变化',
    steps: [
      { kind: 'style', selector: '.wd-text__content', property: 'color', expected: '#868a9c' },
      { kind: 'tap', selector: '#type' },
      { kind: 'style', selector: '.wd-text__content', property: 'color', expected: '#1c64fd' },
      { kind: 'tap', selector: '#type' },
      { kind: 'style', selector: '.wd-text__content', property: 'color', expected: '#12b886' },
      { kind: 'tap', selector: '#type' },
      { kind: 'style', selector: '.wd-text__content', property: 'color', expected: '#f57f00' },
      { kind: 'tap', selector: '#type' },
      { kind: 'style', selector: '.wd-text__content', property: 'color', expected: '#f14646' }
    ]
  },
  {
    id: 'text.typography',
    title: '排版属性和customStyle在实际文本节点生效',
    steps: [
      { kind: 'tap', selector: '#style' },
      { kind: 'size', selector: '.wd-text__content', property: 'width', expected: 180, tolerance: 1 },
      { kind: 'style', selector: '.wd-text__content', property: 'text-align', expected: 'right' },
      { kind: 'count', selector: '.wd-text__content--bold', expected: 1 },
      { kind: 'style', selector: '.wd-text__content', property: 'font-size', expected: '20px' },
      { kind: 'style', selector: '.wd-text__content', property: 'line-height', expected: '30px' },
      { kind: 'style', selector: '.wd-text__content', property: 'text-decoration-line', expected: 'underline' },
      { kind: 'style', selector: '.wd-text', property: 'background-color', expected: '#fef3c7' },
      { kind: 'tap', selector: '#custom' },
      { kind: 'style', selector: '.wd-text__content', property: 'text-align', expected: 'left' },
      { kind: 'style', selector: '.wd-text__content', property: 'color', expected: '#123456' },
      { kind: 'style', selector: '.wd-text__content', property: 'font-size', expected: '22px' },
      { kind: 'style', selector: '.wd-text__content', property: 'line-height', expected: '32px' },
      {
        kind: 'style',
        selector: '.wd-text__content',
        property: 'text-decoration-line',
        expected: process.env.UNI_OS_NAME === 'ios' ? 'linethrough' : 'line-through'
      }
    ]
  },
  {
    id: 'text.click-guard',
    title: '文本点击透传事件，call关闭及空号码不发起拨号',
    steps: [
      { kind: 'tap', selector: '#phone' },
      { kind: 'tap', selector: '.wd-text__content' },
      { kind: 'text', selector: '#events', expected: 'clicks:1;payload:object' },
      { kind: 'tap', selector: '#blank-call' },
      { kind: 'tap', selector: '.wd-text' },
      { kind: 'text', selector: '#events', expected: 'clicks:2;payload:object' }
    ]
  }
])

describe('text 实际截断布局', () => {
  captureAfterEach('text-layout')
  testCase('[text.slots] 前后缀插槽优先于属性，缺少一侧插槽时使用属性回退', async () => {
    const page = await openFixture('text')
    const readParts = async () => {
      const content = await page.$('.wd-text__content')
      if (process.env.UNI_OS_NAME !== 'ios') return content.text()
      const nodes = await content.$$('text')
      return (await Promise.all(nodes.map((node) => node.text()))).join('')
    }
    await steps(page, [
      { kind: 'tap', selector: '#slots' },
      { kind: 'size', selector: '.wd-text__content', property: 'width', expected: 180, tolerance: 1 },
      { kind: 'style', selector: '.wd-text__content', property: 'text-align', expected: 'center' },
      { kind: 'text', selector: '#state', expected: 'mode:slots;type:default;lines:2' }
    ])
    await page.waitFor(async () => (await readParts()) === '槽前123槽后')
    expect(await readParts()).toBe('槽前123槽后')
    await steps(page, [
      { kind: 'tap', selector: '#prefix-slot' },
      { kind: 'text', selector: '#state', expected: 'mode:prefix-slot;type:default;lines:2' }
    ])
    await page.waitFor(async () => (await readParts()) === '槽前123属性后')
    expect(await readParts()).toBe('槽前123属性后')
  })
  testCase('[text.lines] 两行截断限制实际高度，解除后恢复全部行', async () => {
    const page = await openFixture('text')
    await steps(page, [
      { kind: 'tap', selector: '#lines' },
      { kind: 'style', selector: '.wd-text__content', property: 'text-align', expected: 'center' },
      { kind: 'text', selector: '#state', expected: 'mode:long;type:default;lines:2' }
    ])
    let content = await page.$('.wd-text')
    await page.waitFor(async () => {
      const size = await content.size()
      return size.height > 20 && size.height <= 41
    })
    const clamped = await content.size()
    expect(clamped.height).toBeGreaterThan(20)
    expect(clamped.width).toBeCloseTo(120, 0)
    await steps(page, [
      { kind: 'tap', selector: '#unclamp' },
      { kind: 'text', selector: '#state', expected: 'mode:long;type:default;lines:0' }
    ])
    content = await page.$('.wd-text')
    await page.waitFor(async () => (await content.size()).height > clamped.height * 2)
    console.log('text line clamp', JSON.stringify({ clamped, full: await content.size() }))
  })
})
