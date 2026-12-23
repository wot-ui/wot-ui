import { test, expect } from '../fixtures/test'
import { demoItem, openDemo, t } from '../helpers/demo'

test.use({ isMobile: false, hasTouch: false })

test('列标题与行数据对应，隐藏表头保留数据', async ({ page }) => {
  await openDemo(page, 'table', '.wd-table')
  const table = demoItem(page, t('jiBenYongFa'))
  await expect(table.locator('.wd-table__cell--header')).toHaveText([t('xing-ming'), t('fen-shu')])
  await expect(table.locator('.wd-table-column').nth(0).locator('.wd-table__cell').first()).toHaveText(t('guan-yu'))
  await expect(table.locator('.wd-table-column').nth(1).locator('.wd-table__cell').first()).toHaveText('66')
  const hidden = demoItem(page, t('bu-zhan-shi-biao-tou'))
  await expect(hidden.locator('.wd-table__header')).toHaveCount(0)
  await expect(hidden.locator('.wd-table-column').first().locator('.wd-table__cell').first()).toHaveText(t('guan-yu'))
})

test('排序事件驱动 Demo 反转数据，再次点击恢复顺序', async ({ page }) => {
  await openDemo(page, 'table', '.wd-table')
  const table = demoItem(page, t('gu-ding-lie'))
  const names = table.locator('.wd-table-column').first().locator('.wd-table__cell')
  const original = await names.allTextContents()
  expect(original.length).toBeGreaterThan(2)
  await table.locator('.wd-sort-button').first().click()
  await expect(names).toHaveText([...original].reverse())
  await table.locator('.wd-sort-button').first().click()
  await expect(names).toHaveText(original)
})

test('合并列与合并行具有真实尺寸，隐藏被合并的单元格', async ({ page }) => {
  await openDemo(page, 'table', '.wd-table')
  const columns = demoItem(page, t('he-bing-dan-yuan-ge')).locator('.wd-table-column')
  await expect(columns.nth(0).locator('.wd-table__cell')).toHaveCount(4)
  await expect(columns.nth(1).locator('.wd-table__cell')).toHaveCount(4)
  const first = await columns.first().locator('.wd-table__cell').nth(0).boundingBox()
  const normal = await columns.first().locator('.wd-table__cell').nth(1).boundingBox()
  const merged = await columns.first().locator('.wd-table__cell').nth(2).boundingBox()
  expect(first!.width / normal!.width).toBeCloseTo(2, 1)
  expect(merged!.height / normal!.height).toBeCloseTo(2, 1)
})

test('一万行虚拟表格滚动更新行索引且 DOM 保持有限', async ({ page }) => {
  await openDemo(page, 'table', '.wd-table')
  const table = demoItem(page, t('xu-ni-gun-dong')).locator('.wd-table')
  await table.scrollIntoViewIfNeeded()
  const indices = table.locator('.wd-table-column').first().locator('.wd-table__cell')
  await expect(indices.first()).toHaveText('1')
  expect(await indices.count()).toBeLessThan(30)
  await table.hover()
  await page.mouse.wheel(0, 5000)
  await expect.poll(async () => Number(await indices.first().textContent())).toBeGreaterThan(50)
  expect(await indices.count()).toBeLessThan(30)
  await page.mouse.wheel(0, -10000)
  await expect(indices.first()).toHaveText('1')
})

test('右侧固定列与左右同时固定在横滚时保持贴边并切换阴影', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await openDemo(page, 'table', '.wd-table')
  const table = demoItem(page, t('table-fixed-right')).locator('.wd-table')
  await table.scrollIntoViewIfNeeded()

  const scroller = table.locator('.wd-table__scroll')
  const headerCells = table.locator('.wd-table__cell--header')
  await expect(headerCells).toHaveCount(6)
  await expect(headerCells.nth(0)).toHaveClass(/is-fixed-left/)
  await expect(headerCells.nth(4)).toHaveClass(/is-fixed-right/)
  await expect(headerCells.nth(5)).toHaveClass(/is-fixed-right/)

  // 确认表格真实存在横向溢出，且右侧固定列紧贴容器右侧
  const scrollInfo = await scroller.evaluate((el) => {
    const candidates = [el as HTMLElement, ...(Array.from(el.querySelectorAll('.uni-scroll-view')) as HTMLElement[])]
    const target = candidates.find((node) => node.scrollWidth > node.clientWidth) || candidates[candidates.length - 1]
    return { scrollWidth: target.scrollWidth, clientWidth: target.clientWidth }
  })
  expect(scrollInfo.scrollWidth).toBeGreaterThan(scrollInfo.clientWidth)

  const scrollerBox = await scroller.boundingBox()
  const rightHeaderBefore = await headerCells.nth(5).boundingBox()
  const leftHeaderBefore = await headerCells.nth(0).boundingBox()
  expect(Math.abs(rightHeaderBefore!.x + rightHeaderBefore!.width - (scrollerBox!.x + scrollerBox!.width))).toBeLessThanOrEqual(2)
  expect(Math.abs(leftHeaderBefore!.x - scrollerBox!.x)).toBeLessThanOrEqual(2)
  await expect(headerCells.nth(4)).toHaveClass(/is-shadow-right/)

  // 横向滚动到中间后，左右固定列依然贴在各自边缘，左右阴影同时可见
  await scroller.evaluate((el) => {
    const candidates = [el as HTMLElement, ...(Array.from(el.querySelectorAll('.uni-scroll-view')) as HTMLElement[])]
    const target = candidates.find((node) => node.scrollWidth > node.clientWidth) || candidates[candidates.length - 1]
    target.scrollLeft = Math.floor((target.scrollWidth - target.clientWidth) / 2)
    target.dispatchEvent(new Event('scroll'))
  })
  await expect(headerCells.nth(0)).toHaveClass(/is-shadow/)
  await expect(headerCells.nth(4)).toHaveClass(/is-shadow-right/)
  const leftHeaderMid = await headerCells.nth(0).boundingBox()
  const rightHeaderMid = await headerCells.nth(5).boundingBox()
  expect(leftHeaderMid!.x).toBeCloseTo(leftHeaderBefore!.x, 0)
  expect(rightHeaderMid!.x).toBeCloseTo(rightHeaderBefore!.x, 0)

  // 滚到最右边界后，右侧固定列阴影消失
  await scroller.evaluate((el) => {
    const candidates = [el as HTMLElement, ...(Array.from(el.querySelectorAll('.uni-scroll-view')) as HTMLElement[])]
    const target = candidates.find((node) => node.scrollWidth > node.clientWidth) || candidates[candidates.length - 1]
    target.scrollLeft = target.scrollWidth - target.clientWidth
    target.dispatchEvent(new Event('scroll'))
  })
  await expect(headerCells.nth(4)).not.toHaveClass(/is-shadow-right/)
})

test('空数据默认展示提示文案，支持关闭空态与自定义 empty 插槽', async ({ page }) => {
  await openDemo(page, 'table', '.wd-table')
  const emptyDemo = demoItem(page, t('table-empty-state'))
  await emptyDemo.scrollIntoViewIfNeeded()

  await expect(emptyDemo.locator('.wd-table__header')).toHaveCount(1)
  await expect(emptyDemo.locator('.wd-table__empty')).toHaveCount(1)
  await expect(emptyDemo.locator('.wd-table__empty-text')).toHaveText(/暂无数据|No data/)

  // 切换关闭空状态
  await emptyDemo.locator('.wd-button').click()
  await expect(emptyDemo.locator('.wd-table__empty')).toHaveCount(0)

  // 自定义 empty 插槽
  const customEmptyDemo = demoItem(page, t('table-empty-custom'))
  await customEmptyDemo.scrollIntoViewIfNeeded()
  await expect(customEmptyDemo.locator('.page-table__custom-empty-text')).toHaveText(t('table-empty-slot-text'))
})

test('受限空态在小高度与超高插槽下保持首尾内容可完整滚动访问且短内容居中', async ({ page }) => {
  await openDemo(page, 'table', '.wd-table')
  const emptyTable = demoItem(page, t('table-empty-state')).locator('.wd-table')
  await emptyTable.scrollIntoViewIfNeeded()

  // 1. 默认无 height 下短空态保持垂直/水平居中
  const defaultGeometry = await emptyTable.evaluate((root) => {
    const empty = root.querySelector('.wd-table__empty') as HTMLElement
    const text = root.querySelector('.wd-table__empty-text') as HTMLElement
    const er = empty.getBoundingClientRect()
    const tr = text.getBoundingClientRect()
    return {
      offsetY: Math.abs((tr.top + tr.bottom) / 2 - (er.top + er.bottom) / 2),
      offsetX: Math.abs((tr.left + tr.right) / 2 - (er.left + er.right) / 2)
    }
  })
  expect(defaultGeometry.offsetY).toBeLessThanOrEqual(2)
  expect(defaultGeometry.offsetX).toBeLessThanOrEqual(2)

  // 2. 小高度（80px，剩余高度小于空态 64px 上下 padding）下滚动视口正常收缩且文案可通过滚动完整可见
  const smallGeometry = await emptyTable.evaluate((root) => {
    const r = root as HTMLElement
    const scroll = root.querySelector('.wd-table__scroll') as HTMLElement
    const empty = root.querySelector('.wd-table__empty') as HTMLElement
    const text = root.querySelector('.wd-table__empty-text') as HTMLElement
    r.style.display = 'flex'
    r.style.flexDirection = 'column'
    r.style.maxHeight = '80px'
    r.style.boxSizing = 'border-box'
    scroll.classList.add('is-empty-header')
    empty.classList.add('is-constrained')

    const rootRect = r.getBoundingClientRect()
    const emptyRect = empty.getBoundingClientRect()
    const clipTop = Math.max(rootRect.top, emptyRect.top)
    const clipBottom = Math.min(rootRect.bottom, emptyRect.bottom)
    const maxScroll = Math.max(0, empty.scrollHeight - empty.clientHeight)
    let everFullyVisible = false
    for (let s = 0; s <= maxScroll; s += 2) {
      empty.scrollTop = s
      const tr = text.getBoundingClientRect()
      if (tr.top >= clipTop - 0.5 && tr.bottom <= clipBottom + 0.5) {
        everFullyVisible = true
        break
      }
    }
    return {
      rootHeight: rootRect.height,
      overflowsRootBottom: emptyRect.bottom - rootRect.bottom,
      maxScroll,
      everFullyVisible
    }
  })
  expect(smallGeometry.rootHeight).toBeLessThanOrEqual(80.5)
  expect(smallGeometry.overflowsRootBottom).toBeLessThanOrEqual(0.5)
  expect(smallGeometry.maxScroll).toBeGreaterThan(0)
  expect(smallGeometry.everFullyVisible).toBe(true)

  // 3. height=200px + 300px 超高自定义插槽：顶部零负向溢出（scrollTop=0 首标记完整可见），滚到底部末标记完整可见
  const tallGeometry = await emptyTable.evaluate((root) => {
    const r = root as HTMLElement
    const empty = root.querySelector('.wd-table__empty') as HTMLElement
    const inner = root.querySelector('.wd-table__empty-inner') as HTMLElement
    r.style.maxHeight = '200px'
    inner.innerHTML =
      '<div class="e2e-tall-empty" style="width:100%;height:300px;display:flex;flex-direction:column;justify-content:space-between;">' +
      '<div class="e2e-empty-top" style="height:20px;line-height:20px;">TOP</div>' +
      '<div class="e2e-empty-bottom" style="height:20px;line-height:20px;">BOTTOM</div>' +
      '</div>'

    const rootRect = r.getBoundingClientRect()
    const emptyRect = empty.getBoundingClientRect()
    const clipTop = Math.max(rootRect.top, emptyRect.top)
    const clipBottom = Math.min(rootRect.bottom, emptyRect.bottom)
    const topEl = inner.querySelector('.e2e-empty-top') as HTMLElement
    const bottomEl = inner.querySelector('.e2e-empty-bottom') as HTMLElement

    empty.scrollTop = 0
    const topAtStart = topEl.getBoundingClientRect()
    const maxScroll = Math.max(0, empty.scrollHeight - empty.clientHeight)
    empty.scrollTop = maxScroll
    const bottomAtEnd = bottomEl.getBoundingClientRect()

    return {
      rootHeight: rootRect.height,
      maxScroll,
      topVisibleAtStart: topAtStart.top >= clipTop - 0.5 && topAtStart.bottom <= clipBottom + 0.5,
      bottomVisibleAtEnd: bottomAtEnd.top >= clipTop - 0.5 && bottomAtEnd.bottom <= clipBottom + 0.5
    }
  })
  expect(tallGeometry.rootHeight).toBeLessThanOrEqual(200.5)
  expect(tallGeometry.maxScroll).toBeGreaterThan(0)
  expect(tallGeometry.topVisibleAtStart).toBe(true)
  expect(tallGeometry.bottomVisibleAtEnd).toBe(true)
})
