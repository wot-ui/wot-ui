const { defineCases } = require('./helpers/assertions')
const { testCase, openFixture, captureAfterEach } = require('./helpers/page')
const { steps } = require('./helpers/assertions')

function scaleOf(value) {
  if (!value || value === 'none') return { x: 1, y: 1 }
  const matrix = value.match(/^matrix(3d)?\((.+)\)$/)
  if (matrix) {
    const values = matrix[2].split(',').map(Number)
    return { x: values[0], y: values[matrix[1] ? 5 : 3] }
  }
  const scale = value.match(/^scale([XY])?\((.+)\)$/)
  if (!scale) throw new Error(`无法解析线条缩放 ${value}`)
  const values = scale[2].split(',').map(Number)
  if (scale[1] === 'X') return { x: values[0], y: 1 }
  if (scale[1] === 'Y') return { x: 1, y: values[0] }
  return { x: values[0], y: values[1] ?? values[0] }
}
defineCases('divider', [
  {
    id: 'divider.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'count',
        selector: '.wd-divider__line--before',
        expected: 1
      },
      {
        kind: 'count',
        selector: '.wd-divider__content',
        expected: 1
      }
    ]
  },
  {
    id: 'divider.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'count',
        selector: '.wd-divider__line--before',
        expected: 1
      },
      {
        kind: 'count',
        selector: '.wd-divider__content',
        expected: 1
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'count',
        selector: '.wd-divider__line--before',
        expected: 0
      },
      {
        kind: 'count',
        selector: '.wd-divider__content',
        expected: 0
      },
      {
        kind: 'count',
        selector: '.wd-divider__line--vertical',
        expected: 1
      }
    ]
  },
  {
    id: 'divider.plain',
    title: '无插槽时居中只显示单线，左右模式仍保留双线',
    steps: [
      { kind: 'tap', selector: '#plain' },
      { kind: 'count', selector: '.wd-divider__content', expected: 0 },
      { kind: 'count', selector: '.wd-divider__line--before', expected: 1 },
      { kind: 'count', selector: '.wd-divider__line--after', expected: 0 },
      { kind: 'tap', selector: '#left' },
      { kind: 'count', selector: '.wd-divider__line--after', expected: 1 },
      { kind: 'tap', selector: '#right' },
      { kind: 'count', selector: '.wd-divider__line--after', expected: 1 }
    ]
  },
  {
    id: 'divider.appearance',
    title: '文字颜色通过作用域插槽生效而线色保持主题色，根样式覆盖外部类',
    steps: [
      { kind: 'text', selector: '#slot-content', expected: '分隔文案' },
      { kind: 'style', selector: '.wd-divider', property: 'background-color', expected: '#fef3c7' },
      { kind: 'tap', selector: '#color' },
      { kind: 'style', selector: '#slot-content', property: 'color', expected: '#0f766e' },
      { kind: 'style', selector: '.wd-divider__line--before', property: 'border-top-color', expected: '#e5e6eb' },
      { kind: 'tap', selector: '#custom' },
      { kind: 'size', selector: '.wd-divider', property: 'width', expected: 280, tolerance: 1 },
      { kind: 'style', selector: '.wd-divider', property: 'margin-top', expected: '4px' },
      { kind: 'style', selector: '.wd-divider', property: 'background-color', expected: '#dbeafe' }
    ]
  }
])

describe('divider 实际线条布局', () => {
  captureAfterEach('divider-layout')
  testCase('[divider.position] 左右内容位置改变实际前后线段长度', async () => {
    const page = await openFixture('divider')
    const sizes = async () => ({
      before: (await (await page.$('.wd-divider__line--before')).size()).width,
      after: (await (await page.$('.wd-divider__line--after')).size()).width
    })
    const centered = await sizes()
    expect(Math.abs(centered.before - centered.after)).toBeLessThanOrEqual(1)
    await steps(page, [{ kind: 'tap', selector: '#left' }])
    await page.waitFor(async () => {
      const size = await sizes()
      return size.before > 0 && size.before < size.after / 3
    })
    const left = await sizes()
    await steps(page, [{ kind: 'tap', selector: '#right' }])
    await page.waitFor(async () => {
      const size = await sizes()
      return size.after > 0 && size.after < size.before / 3
    })
    console.log('divider positions', JSON.stringify({ centered, left, right: await sizes() }))
  })
  testCase('[divider.line-style] 虚线与细线缩放在水平和垂直方向分别生效', async () => {
    const page = await openFixture('divider')
    let line = await page.$('.wd-divider__line--before')
    expect(scaleOf(await line.style('transform'))).toEqual({ x: 1, y: 0.5 })
    await steps(page, [
      { kind: 'tap', selector: '#hairline' },
      { kind: 'tap', selector: '#dashed' },
      { kind: 'style', selector: '.wd-divider__line--before', property: 'border-top-style', expected: 'dashed' },
      { kind: 'style', selector: '.wd-divider__line--before', property: 'border-top-width', expected: '3px' }
    ])
    expect(scaleOf(await line.style('transform'))).toEqual({ x: 1, y: 1 })
    await steps(page, [
      { kind: 'tap', selector: '#change' },
      { kind: 'count', selector: '.wd-divider__content', expected: 0 },
      { kind: 'size', selector: '.wd-divider', property: 'width', expected: 3, tolerance: 0.5 },
      { kind: 'size', selector: '.wd-divider', property: 'height', expected: 16, tolerance: 0.5 },
      { kind: 'style', selector: '.wd-divider__line--vertical', property: 'border-left-style', expected: 'dashed' },
      { kind: 'tap', selector: '#hairline' }
    ])
    line = await page.$('.wd-divider__line--vertical')
    await page.waitFor(async () => scaleOf(await line.style('transform')).x === 0.5)
    expect(scaleOf(await line.style('transform'))).toEqual({ x: 0.5, y: 1 })
  })
})
