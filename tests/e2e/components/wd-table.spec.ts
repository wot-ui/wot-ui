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

test('受限空态在真实 height 绑定下支持滚轮访问首尾内容且短内容居中', async ({ page }) => {
  await openDemo(page, 'table', '.wd-table')

  // 1. 默认无 height 下不施加受限类/max-height，短空态保持垂直/水平居中
  const defaultEmptyTable = demoItem(page, t('table-empty-state')).locator('.wd-table')
  await defaultEmptyTable.scrollIntoViewIfNeeded()
  const defaultGeometry = await defaultEmptyTable.evaluate((root) => {
    const r = root as HTMLElement
    const empty = root.querySelector('.wd-table__empty') as HTMLElement
    const text = root.querySelector('.wd-table__empty-text') as HTMLElement
    const er = empty.getBoundingClientRect()
    const tr = text.getBoundingClientRect()
    return {
      maxHeight: r.style.maxHeight,
      constrained: empty.classList.contains('is-constrained'),
      offsetY: Math.abs((tr.top + tr.bottom) / 2 - (er.top + er.bottom) / 2),
      offsetX: Math.abs((tr.left + tr.right) / 2 - (er.left + er.right) / 2)
    }
  })
  expect(defaultGeometry.maxHeight).toBe('')
  expect(defaultGeometry.constrained).toBe(false)
  expect(defaultGeometry.offsetY).toBeLessThanOrEqual(2)
  expect(defaultGeometry.offsetX).toBeLessThanOrEqual(2)

  // 2. 真实 height="200px" 短空态：组件自动输出约束样式与类名，且短内容保持居中
  const constrainedDemo = demoItem(page, t('table-empty-constrained'))
  await constrainedDemo.scrollIntoViewIfNeeded()
  const constrainedTable = constrainedDemo.locator('.wd-table')
  await expect(constrainedTable.locator('.wd-table__scroll')).toHaveClass(/is-empty-header/)
  await expect(constrainedTable.locator('.wd-table__empty')).toHaveClass(/is-constrained/)

  const shortConstrained = await constrainedTable.evaluate((root) => {
    const r = root as HTMLElement
    const empty = root.querySelector('.wd-table__empty') as HTMLElement
    const text = root.querySelector('.wd-table__empty-text') as HTMLElement
    const er = empty.getBoundingClientRect()
    const tr = text.getBoundingClientRect()
    return {
      maxHeight: r.style.maxHeight,
      overflowY: getComputedStyle(empty).overflowY,
      offsetY: Math.abs((tr.top + tr.bottom) / 2 - (er.top + er.bottom) / 2),
      offsetX: Math.abs((tr.left + tr.right) / 2 - (er.left + er.right) / 2)
    }
  })
  expect(shortConstrained.maxHeight).toBe('200px')
  expect(['auto', 'scroll']).toContain(shortConstrained.overflowY)
  expect(shortConstrained.offsetY).toBeLessThanOrEqual(2)
  expect(shortConstrained.offsetX).toBeLessThanOrEqual(2)

  // 3. 真实 height="80px" 小高度：视口收缩至剩余高度内，经真实鼠标滚轮滚动可完整看到默认空态文案
  await constrainedDemo.getByText(t('table-empty-mode-small'), { exact: true }).click()
  await expect(constrainedTable.locator('.wd-table__scroll')).toHaveClass(/is-empty-header/)
  await expect(constrainedTable.locator('.wd-table__empty')).toHaveClass(/is-constrained/)
  await constrainedTable.scrollIntoViewIfNeeded()

  const smallInitial = await constrainedTable.evaluate((root) => {
    const r = root as HTMLElement
    const empty = root.querySelector('.wd-table__empty') as HTMLElement
    const rr = r.getBoundingClientRect()
    const er = empty.getBoundingClientRect()
    return {
      maxHeight: r.style.maxHeight,
      overflowY: getComputedStyle(empty).overflowY,
      rootHeight: rr.height,
      overflowsRootBottom: er.bottom - rr.bottom,
      maxScroll: empty.scrollHeight - empty.clientHeight
    }
  })
  expect(smallInitial.maxHeight).toBe('80px')
  expect(['auto', 'scroll']).toContain(smallInitial.overflowY)
  expect(smallInitial.rootHeight).toBeLessThanOrEqual(80.5)
  expect(smallInitial.overflowsRootBottom).toBeLessThanOrEqual(0.5)
  expect(smallInitial.maxScroll).toBeGreaterThan(0)

  const smallEmpty = constrainedTable.locator('.wd-table__empty')
  await smallEmpty.hover()
  let smallTextReached = false
  let smallScrollTop = 0
  for (let i = 0; i < 12; i += 1) {
    await page.mouse.wheel(0, 8)
    const state = await constrainedTable.evaluate((root) => {
      const r = root as HTMLElement
      const empty = root.querySelector('.wd-table__empty') as HTMLElement
      const text = root.querySelector('.wd-table__empty-text') as HTMLElement
      const rr = r.getBoundingClientRect()
      const er = empty.getBoundingClientRect()
      const tr = text.getBoundingClientRect()
      const clipTop = Math.max(rr.top, er.top)
      const clipBottom = Math.min(rr.bottom, er.bottom)
      return {
        scrollTop: empty.scrollTop,
        visible: tr.top >= clipTop - 0.5 && tr.bottom <= clipBottom + 0.5
      }
    })
    smallScrollTop = state.scrollTop
    if (state.visible && state.scrollTop > 0) {
      smallTextReached = true
      break
    }
  }
  expect(smallScrollTop).toBeGreaterThan(0)
  expect(smallTextReached).toBe(true)

  // 4. 真实 height="200px" + 300px 超高 #empty 插槽：初始零负向溢出首标记完整可见，真实滚轮可滚到底并回到顶部
  await constrainedDemo.getByText(t('table-empty-mode-tall'), { exact: true }).click()
  await expect(constrainedTable.locator('.wd-table__scroll')).toHaveClass(/is-empty-header/)
  await expect(constrainedTable.locator('.wd-table__empty')).toHaveClass(/is-constrained/)
  await expect(constrainedTable.locator('.wd-table__empty > .wd-table__empty-inner .page-table__tall-empty')).toHaveCount(1)
  await constrainedTable.scrollIntoViewIfNeeded()

  const readTallVisibility = () =>
    constrainedTable.evaluate((root) => {
      const r = root as HTMLElement
      const empty = root.querySelector('.wd-table__empty') as HTMLElement
      const topEl = root.querySelector('[data-testid="tall-empty-top"]') as HTMLElement
      const bottomEl = root.querySelector('[data-testid="tall-empty-bottom"]') as HTMLElement
      const rr = r.getBoundingClientRect()
      const er = empty.getBoundingClientRect()
      const clipTop = Math.max(rr.top, er.top)
      const clipBottom = Math.min(rr.bottom, er.bottom)
      const topRect = topEl.getBoundingClientRect()
      const bottomRect = bottomEl.getBoundingClientRect()
      return {
        maxHeight: r.style.maxHeight,
        overflowY: getComputedStyle(empty).overflowY,
        rootHeight: rr.height,
        scrollTop: empty.scrollTop,
        maxScroll: empty.scrollHeight - empty.clientHeight,
        topVisible: topRect.top >= clipTop - 0.5 && topRect.bottom <= clipBottom + 0.5,
        bottomVisible: bottomRect.top >= clipTop - 0.5 && bottomRect.bottom <= clipBottom + 0.5
      }
    })

  const tallStart = await readTallVisibility()
  expect(tallStart.maxHeight).toBe('200px')
  expect(['auto', 'scroll']).toContain(tallStart.overflowY)
  expect(tallStart.rootHeight).toBeLessThanOrEqual(200.5)
  expect(tallStart.maxScroll).toBeGreaterThan(0)
  expect(tallStart.scrollTop).toBe(0)
  expect(tallStart.topVisible).toBe(true)

  const tallEmpty = constrainedTable.locator('.wd-table__empty')
  await tallEmpty.hover()
  await page.mouse.wheel(0, 500)
  await expect
    .poll(async () => {
      const s = await readTallVisibility()
      return s.scrollTop > 0 && s.bottomVisible
    })
    .toBe(true)

  await tallEmpty.hover()
  await page.mouse.wheel(0, -500)
  await expect
    .poll(async () => {
      const s = await readTallVisibility()
      return s.topVisible
    })
    .toBe(true)
})
