import { test, expect } from '../fixtures/test'
import { openDemo } from '../helpers/demo'

test.beforeEach(async ({ page }) => {
  await openDemo(page, 'treeSelect', '.page-tree-select .wd-tree-select')
})

test('基础单选支持切换分类并更新选中状态', async ({ page }) => {
  const firstDemo = page.locator('.page-tree-select .wd-tree-select').first()
  await expect(firstDemo.locator('.wd-tree-select__nav-item.is-active')).toContainText('研发中心')
  await expect(firstDemo.locator('.wd-tree-select__item.is-selected')).toContainText('前端架构组')

  await firstDemo.locator('.wd-tree-select__nav-item').filter({ hasText: '产品设计' }).click()
  await firstDemo.locator('.wd-tree-select__item').filter({ hasText: '交互设计组' }).click()
  await expect(firstDemo.locator('.wd-tree-select__item.is-selected')).toContainText('交互设计组')
  await expect(page.locator('.page-tree-select__status').first()).toContainText('产品设计 / 交互设计组')
})

test('跨分类多选支持上限拦截与计数徽标更新', async ({ page }) => {
  const multiDemo = page.locator('.page-tree-select .wd-tree-select').nth(1)
  await expect(multiDemo.locator('.wd-tree-select__nav-badge')).toHaveCount(2)

  // 当前在研发中心，再选一项达到上限 3
  await multiDemo.locator('.wd-tree-select__item').filter({ hasText: '后端平台组' }).click()
  await expect(page.locator('.page-tree-select__status').nth(1)).toContainText('已选（3/3）')

  // 继续选第 4 项被 max=3 拦截
  await multiDemo.locator('.wd-tree-select__item').filter({ hasText: '质量保障组' }).click()
  await expect(page.locator('.page-tree-select__status').nth(1)).toContainText('已选（3/3）')
})

test('禁用分类/选项不可交互且空分类展示空态文案', async ({ page }) => {
  const stateDemo = page.locator('.page-tree-select .wd-tree-select').nth(4)
  await stateDemo.locator('.wd-tree-select__item.is-disabled').click()
  await expect(stateDemo.locator('.wd-tree-select__item.is-selected')).toContainText('正常可选项')

  await stateDemo.locator('.wd-tree-select__nav-item.is-disabled').click()
  await expect(stateDemo.locator('.wd-tree-select__nav-item.is-active')).toContainText('可选分类')

  await stateDemo.locator('.wd-tree-select__nav-item').filter({ hasText: '空子项分类' }).click()
  await expect(stateDemo.locator('.wd-tree-select__empty-text')).toContainText('当前分类暂无可选项')
})

test('支持自定义选项插槽与嵌入弹层交互', async ({ page }) => {
  const slotDemo = page.locator('.page-tree-select .wd-tree-select').nth(6)
  await expect(slotDemo.locator('.page-tree-select__custom-option').first()).toContainText('前端工程组')
  await slotDemo.locator('.page-tree-select__custom-option').filter({ hasText: '基础架构组' }).click()
  await expect(slotDemo.locator('.page-tree-select__custom-title.is-selected')).toContainText('基础架构组')

  await page.getByText('打开分类选择弹层', { exact: true }).click()
  const popupTree = page.locator('.page-tree-select__popup .wd-tree-select')
  await expect(popupTree).toBeVisible()
  await popupTree.locator('.wd-tree-select__item').filter({ hasText: '类目 1 - 二级选项 2' }).click()
  await page.locator('.page-tree-select__popup').getByText('完成', { exact: true }).click()
  await expect(page.locator('.page-tree-select__status').last()).toContainText('弹层已选：已选 2 项')
})
