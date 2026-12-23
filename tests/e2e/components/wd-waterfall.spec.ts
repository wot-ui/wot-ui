import { test, expect } from '../fixtures/test'
import { demoItem, openDemo, t } from '../helpers/demo'

test('基本两列瀑布流几何对齐且点击卡片触发事件', async ({ page }) => {
  await openDemo(page, 'waterfall', '.page-waterfall .wd-waterfall')
  const section = demoItem(page, t('jiBenYongFa'))
  const columns = section.locator('.wd-waterfall__column')
  await expect(columns).toHaveCount(2)
  await expect(section.locator('.wd-waterfall__item')).toHaveCount(6)

  const columnRects = await columns.evaluateAll((nodes) =>
    nodes.map((node) => {
      const r = node.getBoundingClientRect()
      return { left: r.left, right: r.right, width: r.width }
    })
  )
  expect(columnRects[0].width).toBeGreaterThan(100)
  expect(Math.abs(columnRects[0].width - columnRects[1].width)).toBeLessThanOrEqual(2)
  expect(columnRects[1].left).toBeGreaterThanOrEqual(columnRects[0].right + 8)

  await section.locator('.wd-waterfall__item').first().click()
  await expect(page.locator('.wd-toast')).toContainText('点击第 1 项')
})

test('真实列高测量模式（wait-load）完成全部异步图文落位', async ({ page }) => {
  await openDemo(page, 'waterfall', '.page-waterfall .wd-waterfall')
  const section = demoItem(page, t('waterfall-height-measure'))
  await expect(section.locator('.wd-waterfall__column')).toHaveCount(2)
  await expect(section.locator('.wd-waterfall__item')).toHaveCount(4)
})

test('响应式断点列数随容器宽度自动切换', async ({ page }) => {
  await openDemo(page, 'waterfall', '.page-waterfall .wd-waterfall')
  const section = demoItem(page, t('waterfall-responsive-column'))
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(section.locator('.wd-waterfall__column')).toHaveCount(2)

  await page.setViewportSize({ width: 720, height: 844 })
  await expect(section.locator('.wd-waterfall__column')).toHaveCount(3)

  await page.setViewportSize({ width: 1080, height: 844 })
  await expect(section.locator('.wd-waterfall__column')).toHaveCount(4)
})

test('自定义列数可动态切换 2 列与 3 列', async ({ page }) => {
  await openDemo(page, 'waterfall', '.page-waterfall .wd-waterfall')
  const section = demoItem(page, t('zi-ding-yi-lie-shu'))
  await expect(section.locator('.wd-waterfall__column')).toHaveCount(3)

  await section.getByText('2 列', { exact: true }).click()
  await expect(section.locator('.wd-waterfall__column')).toHaveCount(2)

  await section.getByText('3 列', { exact: true }).click()
  await expect(section.locator('.wd-waterfall__column')).toHaveCount(3)
})

test('通栏跨列广告位横跨全宽且支持点击事件', async ({ page }) => {
  await openDemo(page, 'waterfall', '.page-waterfall .wd-waterfall')
  const section = demoItem(page, t('waterfall-span-banner'))
  await expect(section.locator('.wd-waterfall__section')).toHaveCount(3)

  const banner = section.locator('.wd-waterfall__span')
  await expect(banner).toHaveCount(1)
  const [containerWidth, bannerWidth] = await section.locator('.wd-waterfall').evaluate((root) => {
    const span = root.querySelector('.wd-waterfall__span')!
    return [root.getBoundingClientRect().width, span.getBoundingClientRect().width]
  })
  expect(Math.abs(containerWidth - bannerWidth)).toBeLessThanOrEqual(2)

  await banner.click()
  await expect(page.locator('.wd-toast')).toContainText('点击通栏')
})

test('按列具名插槽渲染左右两列内容', async ({ page }) => {
  await openDemo(page, 'waterfall', '.page-waterfall .wd-waterfall')
  const section = demoItem(page, t('waterfall-column-slot'))
  const columns = section.locator('.wd-waterfall__column')
  await expect(columns).toHaveCount(2)
  await expect(columns.nth(0)).toContainText('左列')
  await expect(columns.nth(1)).toContainText('右列')
})

test('动态追加、移除首项、重置与重新排版交互正常', async ({ page }) => {
  await openDemo(page, 'waterfall', '.page-waterfall .wd-waterfall')
  const section = demoItem(page, t('waterfall-dynamic-ops'))
  const items = section.locator('.wd-waterfall__item')
  await expect(items).toHaveCount(4)

  await section.getByText('追加数据', { exact: true }).click()
  await expect(items).toHaveCount(6)

  await section.getByText('移除首项', { exact: true }).click()
  await expect(items).toHaveCount(5)

  await section.getByText('重置数据', { exact: true }).click()
  await expect(items).toHaveCount(4)

  await section.getByText('重新排版', { exact: true }).click()
  await expect(items).toHaveCount(4)
})
