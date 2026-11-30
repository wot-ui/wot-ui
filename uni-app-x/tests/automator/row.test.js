const { defineCases, element, steps } = require('./helpers/assertions')
const { captureAfterEach, openFixture, testCase } = require('./helpers/page')

defineCases('row', [
  {
    id: 'row.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'ratio',
        selector: '.wd-col',
        parentSelector: '.wd-row',
        expected: 0.5,
        tolerance: 0.01
      }
    ]
  },
  {
    id: 'row.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'ratio',
        selector: '.wd-col',
        parentSelector: '.wd-row',
        expected: 0.5,
        tolerance: 0.01
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'ratio',
        selector: '.wd-col',
        parentSelector: '.wd-row',
        expected: 1,
        tolerance: 0.01
      }
    ]
  }
])

// 与公共 offsetRatio 一致：App 的 offset 相对于直接父节点，Web 的 offset 相对于页面。
const nativeOffset = ['ios', 'android', 'harmony', 'harmonyos'].includes(String(process.env.UNI_OS_NAME).toLowerCase())
const webLayout = process.env.UNI_PLATFORM === 'h5'

async function layout(page, parentSelector, ...childSelectors) {
  const parent = await element(page, parentSelector)
  const { width, height } = await parent.size()
  const origin = nativeOffset ? { left: 0, top: 0 } : await parent.offset()
  const children = []
  for (const selector of childSelectors) {
    const child = await element(page, selector)
    const offset = await child.offset()
    children.push({
      ...(await child.size()),
      left: offset.left - origin.left,
      top: offset.top - origin.top
    })
  }
  return { width, height, children }
}

function near(actual, expected, field, tolerance = 1) {
  if (!Number.isFinite(actual) || !Number.isFinite(expected) || Math.abs(actual - expected) > tolerance) {
    throw new Error(`${field}: expected ${expected} ± ${tolerance}px, got ${actual}`)
  }
}

async function expectLayout(page, label, check) {
  const deadline = Date.now() + 6000
  let lastError
  do {
    try {
      const actual = await check()
      console.log('Row / Col 实测布局', JSON.stringify({ label, actual }))
      return
    } catch (error) {
      lastError = error
    }
    if (Date.now() >= deadline) break
    await page.waitFor(100)
  } while (Date.now() < deadline)
  throw new Error(`${label}: ${String(lastError)}`)
}

async function tap(page, selector) {
  await steps(page, [{ kind: 'tap', selector }])
}

async function checkSpan(page, wrapped) {
  const {
    width,
    height,
    children: [a, b]
  } = await layout(page, '.edge-wrap-row', '.edge-wrap-a', '.edge-wrap-b')
  near(width, 240, '栅格行宽')
  near(a.width, 230, 'span 23 宽')
  near(b.width, wrapped ? 20 : 10, 'span 1/2 宽')
  near(a.left, 0, '第一列起点')
  near(a.top, 0, '第一列纵坐标')
  near(b.left, wrapped ? 0 : 230, '第二列起点')
  near(b.top, wrapped ? a.height : 0, '第二列纵坐标')
  near(a.height, 20, '第一列高度')
  near(b.height, 20, '第二列高度')
  near(height, wrapped ? 40 : 20, '行高随换行更新')
  return { width, height, columns: [a, b] }
}

async function checkOffset(page, shifted) {
  const {
    width,
    children: [col]
  } = await layout(page, '.edge-offset-row', '.edge-offset-col')
  near(width, 240, '偏移行宽')
  near(col.width, 10, 'offset 更新期间的 span 1 宽')
  near(col.left, shifted ? 230 : 0, 'offset 23/0 的真实位移')
  return col
}

async function checkInsets(page, parent, child, expected, style) {
  const {
    width,
    children: [box]
  } = await layout(page, parent, child)
  near(box.left, expected, `${child} 左侧`)
  const right = width - box.left - box.width
  // 右边缘由三项读数相减，iOS 的整数几何读数可累积取整误差。
  near(right, expected, `${child} 右侧`, nativeOffset && !Number.isInteger(expected) ? 2 : 1)
  const target = await element(page, style === 'margin' ? child : parent)
  const computed = []
  for (const side of ['left', 'right']) {
    const value = String((await target.style(`${style}-${side}`)) ?? '').trim()
    const pixels = value ? Number.parseFloat(value) : 0
    near(pixels, expected, `${style}-${side}`, 0)
    computed.push(pixels)
  }
  return { left: box.left, right, parentWidth: width, childWidth: box.width, computed }
}

async function checkGutter(page, halfGutter, hasExtra) {
  await steps(page, [
    { kind: 'text', selector: '#edge-text-direct', expected: '直接列' },
    { kind: 'text', selector: '#edge-text-nested', expected: '内层列' },
    { kind: 'count', selector: '.edge-gutter-extra', expected: hasExtra ? 1 : 0 },
    hasExtra ? { kind: 'text', selector: '#edge-text-extra', expected: '新增列' } : { kind: 'count', selector: '#edge-text-extra', expected: 0 }
  ])
  await expectLayout(page, `外层 gutter=${halfGutter * 2}、新增列=${hasExtra}`, async () => {
    const outerMargin = await checkInsets(page, '#edge-outer-frame', '.edge-outer-row', -halfGutter, 'margin')
    const outerPadding = await checkInsets(page, '.edge-gutter-direct', '#edge-fill-direct', halfGutter, 'padding')
    const innerMargin = await checkInsets(page, '#edge-inner-frame', '.edge-inner-row', -12, 'margin')
    const innerPadding = await checkInsets(page, '.edge-gutter-nested', '#edge-fill-nested', 12, 'padding')
    const extraPadding = hasExtra ? await checkInsets(page, '.edge-gutter-extra', '#edge-fill-extra', halfGutter, 'padding') : null
    return { outerMargin, outerPadding, innerMargin, innerPadding, extraPadding }
  })
}

async function checkEvenly(page) {
  const {
    width,
    children: [a, b]
  } = await layout(page, '.edge-align-row', '.edge-align-a', '.edge-align-b')
  near(width, 240, '对齐行宽')
  near(a.width, 60, '对齐 A 列宽')
  near(b.width, 60, '对齐 B 列宽')
  near(a.left, 40, '首间隙')
  near(b.left - a.left - a.width, 40, '中间隙')
  near(width - b.left - b.width, 40, '尾间隙')
  near(a.height, 40, 'middle A 保持内容高度')
  near(b.height, 20, 'middle B 保持内容高度')
  near(a.top + a.height / 2, b.top + b.height / 2, 'middle 两列中心等高')
  return { width, columns: [a, b] }
}

async function checkDefaultAlignment(page) {
  const actual = await layout(page, '.edge-align-row', '.edge-align-a', '.edge-align-b')
  const implicit = await layout(page, '.edge-default-row', '.edge-default-a', '.edge-default-b')
  near(actual.width, 240, '默认行宽')
  near(actual.width, implicit.width, '显式与省略的行宽一致')
  near(actual.height, implicit.height, '显式与省略的行高一致')
  const [a, b] = actual.children
  near(a.left, 0, 'start 首列贴左')
  near(b.left, 60, 'start 两列紧邻')
  near(a.top, 0, 'top A 起点')
  near(b.top, 0, 'top B 起点')
  for (const [index, col] of actual.children.entries()) {
    near(col.width, 60, `默认列 ${index + 1} 的 span 6 宽`)
    for (const field of ['width', 'height', 'left', 'top']) {
      near(col[field], implicit.children[index][field], `显式与省略列 ${index + 1} 的 ${field}`)
    }
  }
  if (webLayout) {
    near(a.height, 40, 'Web 默认 A 高')
    near(b.height, 40, 'Web 默认 stretch 拉伸 B')
  }
  return { explicit: actual, implicit }
}

describe('Row 与 Col 受支持的 API 边界', () => {
  captureAfterEach('row-edges')

  testCase('[row.span-offset-wrap] 24 栅格边界换行与独立偏移', async () => {
    const page = await openFixture('row')
    await tap(page, '#show-span-edges')
    await expectLayout(page, '初始 23+1 同行', () => checkSpan(page, false))
    await expectLayout(page, '初始 offset 23', () => checkOffset(page, true))

    await tap(page, '#toggle-edge-offset')
    await expectLayout(page, '清除 offset', () => checkOffset(page, false))
    await expectLayout(page, '独立偏移不改变另一行', () => checkSpan(page, false))
    await tap(page, '#toggle-edge-offset')
    await expectLayout(page, '恢复 offset 23', () => checkOffset(page, true))

    await tap(page, '#toggle-edge-wrap')
    await expectLayout(page, '23+2 换行且列宽保持', () => checkSpan(page, true))
  })

  testCase('[row.nested-gutter-members] 最近 Row 间距继承与插槽增删', async () => {
    const page = await openFixture('row')
    await tap(page, '#show-gutter-edges')
    await checkGutter(page, 7.5, false)
    await tap(page, '#toggle-edge-member')
    await checkGutter(page, 7.5, true)
    await tap(page, '#toggle-edge-gutter')
    await checkGutter(page, 0, true)
    await tap(page, '#toggle-edge-member')
    await checkGutter(page, 0, false)
  })

  testCase('[row.alignment-defaults] 均分对齐默认复位与根样式覆盖', async () => {
    const page = await openFixture('row')
    await tap(page, '#show-align-edges')
    await expectLayout(page, 'space-evenly + middle', () => checkEvenly(page))

    await tap(page, '#reset-edge-align')
    await expectLayout(page, '显式 start/top 与省略等效', () => checkDefaultAlignment(page))
    await tap(page, '#toggle-edge-style')
    await expectLayout(page, 'customStyle 覆盖 Row justify 和 Col width', async () => {
      const {
        width,
        children: [a, b]
      } = await layout(page, '.edge-align-row', '.edge-align-a', '.edge-align-b')
      near(width, 240, '覆盖后行宽')
      near(a.width, 60, '未覆盖列宽')
      near(b.width, 80, '覆盖列宽')
      near(a.left, 100, 'flex-end 的首列位置')
      near(b.left, 160, 'flex-end 的尾列位置')
      return { width, columns: [a, b] }
    })
    await tap(page, '#toggle-edge-style')
    await expectLayout(page, '移除覆盖恢复默认布局', () => checkDefaultAlignment(page))
  })
})
