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
