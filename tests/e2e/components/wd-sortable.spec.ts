import { test, expect } from '../fixtures/test'
import { openDemo } from '../helpers/demo'
import { dragBy } from '../helpers/gesture'

// 使用桌面指针流，验证 H5 真实鼠标/触摸代理路径。
test.use({ hasTouch: false })

test.beforeEach(async ({ page }) => {
  await openDemo(page, 'sortable', '.wd-sortable')
})

test('基础列表拖动排序更新顺序与事件，且普通点击不误触发排序', async ({ page }) => {
  const basicOrder = page.locator('[data-testid="basic-order"]')
  const basicEvent = page.locator('[data-testid="basic-event"]')
  const basicList = page.locator('.page-sortable__basic')
  const firstItem = basicList.locator('.wd-sortable__item').first()

  await expect(basicOrder).toContainText('task-1 → task-2 → task-3 → task-4')

  // 普通点击不触发排序，仅递增点击计数
  await firstItem.click()
  await expect(basicEvent).toContainText('点击计数：1')
  await expect(basicOrder).toContainText('task-1 → task-2 → task-3 → task-4')

  // 拖动第 1 项向下跨 2 槽（step = 52 + 8 = 60px，拖动 +125px）
  await dragBy(page, firstItem, 0, 125)
  await expect(basicOrder).toContainText('task-2 → task-3 → task-1 → task-4')
  await expect(basicEvent).toContainText('task-1: 0 → 2')
})

test('手柄模式仅允许按住手柄拖动，内容区保持点击与滚动不冲突', async ({ page }) => {
  const handleOrder = page.locator('[data-testid="handle-order"]')
  const handleClick = page.locator('[data-testid="handle-click"]')
  const handleList = page.locator('.page-sortable__handle-list')
  const firstContent = handleList.locator('.wd-sortable__content').first()
  const firstHandle = handleList.locator('.wd-sortable__handle').first()

  await expect(handleOrder).toContainText('h-1 → h-2 → h-3 → h-4')

  // 在内容区拖动不会触发排序
  await dragBy(page, firstContent, 0, 140)
  await expect(handleOrder).toContainText('h-1 → h-2 → h-3 → h-4')

  // 内容区点击正常生效
  await firstContent.click()
  await expect(handleClick).toContainText('内容区点击次数：1')

  // 按住手柄向下拖动 2 槽（step = 60 + 8 = 68px，拖动 +140px）
  await dragBy(page, firstHandle, 0, 140)
  await expect(handleOrder).toContainText('h-2 → h-3 → h-1 → h-4')

  // 手柄拖动完成后，紧接着点击内容区仍应正常触发 item-click（不被旧抑制状态吞掉）
  await handleList.locator('.wd-sortable__content').first().click()
  await expect(handleClick).toContainText('内容区点击次数：2')
})

test('长按模式在快速滑动时不触发拖拽，长按达标后正常排序', async ({ page }) => {
  const lpOrder = page.locator('[data-testid="longpress-order"]')
  const lpList = page.locator('.page-sortable__longpress-list')
  const firstItem = lpList.locator('.wd-sortable__item').first()

  await expect(lpOrder).toContainText('lp-1 → lp-2 → lp-3 → lp-4')

  // 快速拖动（未等待长按延迟）不触发排序
  await dragBy(page, firstItem, 0, 125)
  await expect(lpOrder).toContainText('lp-1 → lp-2 → lp-3 → lp-4')

  // 按住超过 260ms 后再拖动触发排序
  await firstItem.scrollIntoViewIfNeeded()
  const box = (await firstItem.boundingBox())!
  const cx = box.x + box.width / 2
  const cy = box.y + box.height / 2
  await page.mouse.move(cx, cy)
  await page.mouse.down()
  await page.waitForTimeout(320)
  await page.mouse.move(cx, cy + 125, { steps: 16 })
  await page.mouse.up()

  await expect(lpOrder).toContainText('lp-2 → lp-3 → lp-1 → lp-4')
})

test('禁用态禁止拖动，解除禁用后支持排序且外部插入可安全更新列表', async ({ page }) => {
  const controlOrder = page.locator('[data-testid="control-order"]')
  const controlList = page.locator('.page-sortable__control-list')
  const firstItem = controlList.locator('.wd-sortable__item').first()

  await expect(controlOrder).toContainText('c-1 → c-2 → c-3')

  // 初始禁用态不带阻止滚动的 is-draggable 类，且拖动无效
  await expect(firstItem).not.toHaveClass(/is-draggable/)
  await dragBy(page, firstItem, 0, 125)
  await expect(controlOrder).toContainText('c-1 → c-2 → c-3')

  // 关闭禁用开关后可正常排序
  await page.locator('.page-sortable__switch-row .wd-switch').click()
  await expect(firstItem).toHaveClass(/is-draggable/)
  await dragBy(page, firstItem, 0, 125)
  await expect(controlOrder).toContainText('c-2 → c-3 → c-1')

  // 点击外部插入按钮安全更新列表
  await page.getByText('外部插入项').click()
  await expect(controlOrder).toContainText('c-4 → c-2 → c-3 → c-1')
})

test('基础列表支持无障碍角色与键盘方向键排序', async ({ page }) => {
  const basicOrder = page.locator('[data-testid="basic-order"]')
  const basicList = page.locator('.page-sortable__basic')
  const firstItem = basicList.locator('.wd-sortable__item').first()

  await expect(basicList).toHaveAttribute('role', 'list')
  await expect(firstItem).toHaveAttribute('role', 'listitem')
  await firstItem.focus()
  await page.keyboard.press('ArrowDown')
  await expect(basicOrder).toContainText('task-2 → task-1 → task-3 → task-4')
})
