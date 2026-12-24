const { defineCases } = require('./helpers/assertions')
const { testCase, openFixture, waitText, captureAfterEach } = require('./helpers/page')
defineCases('table', [
  {
    id: 'table.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'text',
        selector: '.wd-table__header-text',
        expected: '姓名'
      },
      {
        kind: 'text',
        selector: '.wd-table__value',
        expected: '张三'
      },
      {
        kind: 'count',
        selector: '.wd-table__value',
        expected: 2
      }
    ]
  },
  {
    id: 'table.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'text',
        selector: '.wd-table__header-text',
        expected: '姓名'
      },
      {
        kind: 'text',
        selector: '.wd-table__value',
        expected: '张三'
      },
      {
        kind: 'count',
        selector: '.wd-table__value',
        expected: 2
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'text',
        selector: '.wd-table__header-text',
        expected: '新姓名'
      },
      {
        kind: 'text',
        selector: '.wd-table__value',
        expected: '李四'
      },
      {
        kind: 'count',
        selector: '.wd-table__value',
        expected: 1
      }
    ]
  }
])

describe('Table 原生行点击与虚拟滚动', () => {
  captureAfterEach('table-gesture')
  testCase('[table.row-click] 点击实际单元格回传行索引且更新后仍正确', async () => {
    const page = await openFixture('table')
    const cells = await page.$$('.wd-table__value')
    await cells[1].tap()
    await waitText(page, '#row-event', 'row:1;clicks:1')
    await (await page.$('#change')).tap()
    await page.waitFor(async () => (await page.$$('.wd-table__value')).length === 1)
    await (await page.$('.wd-table__value')).tap()
    await waitText(page, '#row-event', 'row:0;clicks:2')
  })

  testCase('[table.virtual-scroll] 千行虚拟表格实际滚动后更新窗口且保持有界渲染', async () => {
    const page = await openFixture('table')
    await (await page.$('#virtual')).tap()
    await waitText(page, '#mode', 'virtual:true')
    await page.waitFor(async () => {
      const first = await page.$('.wd-table__value')
      return first && (await first.text()) === 'row-0'
    })
    const initial = await page.$$('.wd-table__value')
    expect(initial.length).toBeLessThan(100)
    const local = ['android', 'ios'].includes(process.env.UNI_OS_NAME)
    const selectors = ['.fixture', '.wd-table', '.wd-table__hscroll', '.wd-table__horizontal-content', '.wd-table__body-wrap', '.wd-table__vscroll']
    let left = 0
    let top = 0
    let viewport
    for (const selector of selectors) {
      const node = await page.$(selector)
      if (!node) throw new Error(`缺少滚动定位节点 ${selector}`)
      const offset = await node.offset()
      left = local ? left + offset.left : offset.left
      top = local ? top + offset.top : offset.top
      viewport = node
    }
    const size = await viewport.size()
    const info = await program.systemInfo()
    const pageSize = await page.size()
    const chrome = local ? info.screenHeight - pageSize.height : 0
    const start = { x: left + Math.min(size.width, 300) * 0.5, y: top + size.height * 0.85 + chrome }
    const end = { x: start.x, y: top + size.height * 0.15 + chrome }
    console.log('table virtual device gesture', JSON.stringify({ start, end, size, info, pageSize }))
    if (process.env.UNI_OS_NAME === 'android') {
      async function range() {
        const rendered = await page.$$('.wd-table__value')
        expect(rendered.length).toBeLessThan(100)
        const texts = await Promise.all(rendered.map((cell) => cell.text()))
        const rows = texts.filter((text) => /^row-\d+$/.test(text)).map((text) => Number(text.slice(4)))
        expect(rows.length).toBeGreaterThan(0)
        return { min: Math.min(...rows), max: Math.max(...rows), count: rendered.length, rowCount: rows.length }
      }

      const before = await range()
      console.log('table virtual window before swipe', JSON.stringify(before))
      expect(before.min).toBe(0)
      let after = before
      // 40px 行高、5 行 buffer；单次短划可能仍合法保留首行，但尾端应随着滚动扩展。
      // 最多 4 次真实手势跨过缓冲区；不放宽原有的窗口迁移与有界渲染断言。
      for (let i = 0; i < 4 && after.min === 0; i++) {
        await program.device.swipe(start.x, start.y, end.x, end.y, { duration: 700 })
        await new Promise((resolve) => setTimeout(resolve, 650))
        after = await range()
        console.log('table virtual window after swipe', JSON.stringify({ i, after }))
        expect(after.max).toBeGreaterThan(before.max)
        expect(after.count).toBeLessThan(100)
      }
      expect(after.min).toBeGreaterThan(0)

      await program.device.swipe(end.x, end.y, start.x, start.y, { duration: 700 })
      await new Promise((resolve) => setTimeout(resolve, 650))
      const back = await range()
      console.log('table virtual window after reverse', JSON.stringify(back))
      expect(back.min).toBeLessThan(after.min)
      expect(back.count).toBeLessThan(100)
      return
    }
    if (local) await program.device.swipe(start.x, start.y, end.x, end.y, { duration: 700 })
    else await viewport.scrollTo(0, 400)
    let first
    await page.waitFor(async () => {
      try {
        first = await (await page.$('.wd-table__value')).text()
        return /^row-\d+$/.test(first) && Number(first.slice(4)) > 0
      } catch {
        return false
      }
    })
    const rendered = await page.$$('.wd-table__value')
    expect(rendered.length).toBeLessThan(100)
    console.log('table virtual rendered window', JSON.stringify({ first, initialCount: initial.length, count: rendered.length }))
  })
})
