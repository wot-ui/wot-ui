import { test, expect } from '../fixtures/test'
import { openDemo } from '../helpers/demo'

test.use({ isMobile: false, hasTouch: false })

test('10000 项虚拟列表渲染节点有界，且顶部/中段/底部精确定位', async ({ page }) => {
  await openDemo(page, 'virtualList', '.page-virtual-list .wd-virtual-list')

  const list = page.locator('[data-testid="basic-virtual-list"]')
  await list.scrollIntoViewIfNeeded()

  const items = list.locator('.wd-virtual-list__item')
  const initialCount = await items.count()
  expect(initialCount).toBeGreaterThan(0)
  expect(initialCount).toBeLessThan(25)
  await expect(list.locator('[data-row-id="basic-1"]')).toBeVisible()

  // 跳至第 500 项
  await page.locator('[data-testid="btn-index-500"]').click()
  await expect(list.locator('[data-row-id="basic-500"]')).toBeVisible()
  expect(await items.count()).toBeLessThan(25)

  // 跳至第 5000 项（居中）
  await page.locator('[data-testid="btn-index-5000"]').click()
  await expect(list.locator('[data-row-id="basic-5000"]')).toBeVisible()
  expect(await items.count()).toBeLessThan(25)

  // 跳至底部第 10000 项
  await page.locator('[data-testid="btn-bottom"]').click()
  await expect(list.locator('[data-row-id="basic-10000"]')).toBeVisible()
  expect(await items.count()).toBeLessThan(25)

  // 反复快速滚动后回到顶部（uni-h5 scroll-view 真正滚动的是内层 .uni-scroll-view）
  const scrollContainer = list.locator('.uni-scroll-view .uni-scroll-view').first()
  for (const offset of [64000, 320000, 128000, 639680, 0]) {
    await scrollContainer.evaluate((el, top) => {
      el.scrollTop = top
      el.dispatchEvent(new Event('scroll'))
    }, offset)
  }
  await page.locator('[data-testid="btn-top"]').click()
  await expect(list.locator('[data-row-id="basic-1"]')).toBeVisible()
  expect(await items.count()).toBeLessThan(25)
})

test('动态追加、头部插入、重排、缩短不产生空白，清空展示空状态', async ({ page }) => {
  await openDemo(page, 'virtualList', '.page-virtual-list .wd-virtual-list')

  const list = page.locator('[data-testid="mutable-virtual-list"]')
  await list.scrollIntoViewIfNeeded()

  // 滚动到底部附近（uni-h5 scroll-view 真正滚动的是内层 .uni-scroll-view）
  const scrollContainer = list.locator('.uni-scroll-view .uni-scroll-view').first()
  await scrollContainer.evaluate((el) => {
    el.scrollTop = 4000
    el.dispatchEvent(new Event('scroll'))
  })

  // 缩短至 5 项，验证自动夹紧到顶部且 5 项全部可见（无空白）
  await page.locator('[data-testid="btn-shrink"]').click()
  await expect(list.locator('.wd-virtual-list__item')).toHaveCount(5)
  await expect(list.locator('[data-row-id="m-1"]')).toBeVisible()
  await expect(page.locator('[data-testid="mutation-stats"]')).toContainText('当前 5 项')

  // 头部插入与反转重排
  await page.locator('[data-testid="btn-prepend"]').click()
  await expect(page.locator('[data-testid="mutation-stats"]')).toContainText('当前 6 项')
  await page.locator('[data-testid="btn-reverse"]').click()
  await expect(list.locator('.wd-virtual-list__item')).toHaveCount(6)

  // 追加 50 项
  await page.locator('[data-testid="btn-append"]').click()
  await expect(page.locator('[data-testid="mutation-stats"]')).toContainText('当前 56 项')

  // 清空展示空状态插槽，再重置恢复
  await page.locator('[data-testid="btn-clear"]').click()
  await expect(page.locator('[data-testid="mutable-empty"]')).toBeVisible()

  await page.locator('[data-testid="btn-reset"]').click()
  await expect(page.locator('[data-testid="mutation-stats"]')).toContainText('当前 100 项')
  await expect(list.locator('[data-row-id="m-1"]')).toBeVisible()
})

test('稳定 key 滚出视口再回滚不串状态，外部 Popup 正常打开无裁剪', async ({ page }) => {
  await openDemo(page, 'virtualList', '.page-virtual-list .wd-virtual-list')

  const list = page.locator('[data-testid="state-virtual-list"]')
  await list.scrollIntoViewIfNeeded()

  const qty1 = page.locator('[data-testid="qty-item-1"]')
  const qty2 = page.locator('[data-testid="qty-item-2"]')
  await expect(qty1).toHaveText('1')
  await expect(qty2).toHaveText('2')

  // item-1 数量 +2 变为 3
  await page.locator('[data-testid="inc-item-1"]').click()
  await page.locator('[data-testid="inc-item-1"]').click()
  await expect(qty1).toHaveText('3')

  // 跳至第 81 项使 item-1 滚出视口卸载
  await page.locator('[data-testid="btn-state-jump-80"]').click()
  await expect(list.locator('[data-row-id="item-81"]')).toBeVisible()
  await expect(list.locator('[data-row-id="item-1"]')).toHaveCount(0)

  // 回到顶部，item-1 保留为 3，item-2 仍为 2 不串状态
  await page.locator('[data-testid="btn-state-jump-top"]').click()
  await expect(qty1).toHaveText('3')
  await expect(qty2).toHaveText('2')

  // 点击详情打开外部 Popup，验证完整可见与关闭
  await page.locator('[data-testid="detail-item-1"]').click()
  const popup = page.locator('[data-testid="detail-popup"]')
  await expect(popup).toContainText('业务 Key：item-1 · 当前数量：3')
  await page.locator('[data-testid="btn-close-popup"]').click()
})

test('容器高度 Resize 与 Buffer 动态调整生效', async ({ page }) => {
  await openDemo(page, 'virtualList', '.page-virtual-list .wd-virtual-list')

  const stats = page.locator('[data-testid="resize-stats"]')
  const list = page.locator('[data-testid="resize-virtual-list"]')
  await list.scrollIntoViewIfNeeded()

  const beforeCount = await list.locator('.wd-virtual-list__item').count()
  await page.locator('[data-testid="btn-toggle-height"]').click()
  await expect(stats).toContainText('高度 360px')
  await expect.poll(async () => await list.locator('.wd-virtual-list__item').count()).toBeGreaterThan(beforeCount)

  // buffer 从 5 切到 12 再切到 0
  await page.locator('[data-testid="btn-toggle-buffer"]').click()
  await expect(stats).toContainText('buffer=12')
  const countWithLargeBuffer = await list.locator('.wd-virtual-list__item').count()

  await page.locator('[data-testid="btn-toggle-buffer"]').click()
  await expect(stats).toContainText('buffer=0')
  await expect.poll(async () => await list.locator('.wd-virtual-list__item').count()).toBeLessThan(countWithLargeBuffer)

  // 切回显式 height=200px 且 buffer=0 后，用样式覆盖实际视口高度至 400px，应按实测 400px 渲染 8 行而非显式 200px 的 4 行
  await page.locator('[data-testid="btn-toggle-height"]').click()
  await expect(stats).toContainText('高度 200px')
  await expect(list.locator('.wd-virtual-list__item')).toHaveCount(4)

  await list.evaluate((el) => {
    ;(el as HTMLElement).style.height = '400px'
  })
  await expect(list.locator('.wd-virtual-list__item')).toHaveCount(8)
})

test('手动滚离后重复跳转同一索引仍能精确复位', async ({ page }) => {
  await openDemo(page, 'virtualList', '.page-virtual-list .wd-virtual-list')

  const list = page.locator('[data-testid="basic-virtual-list"]')
  await list.scrollIntoViewIfNeeded()

  // 首次跳至第 500 项
  await page.locator('[data-testid="btn-index-500"]').click()
  await expect(list.locator('[data-row-id="basic-500"]')).toBeVisible()

  // 手动滚回顶部附近（uni-h5 scroll-view 真正滚动的是内层 .uni-scroll-view）
  const scrollContainer = list.locator('.uni-scroll-view .uni-scroll-view').first()
  await scrollContainer.evaluate((el) => {
    el.scrollTop = 0
    el.dispatchEvent(new Event('scroll'))
  })
  await expect(list.locator('[data-row-id="basic-1"]')).toBeVisible()

  // 再次点击同一“第 500 项”按钮，必须重新精确定位至第 500 项
  await page.locator('[data-testid="btn-index-500"]').click()
  await expect(list.locator('[data-row-id="basic-500"]')).toBeVisible()
})
