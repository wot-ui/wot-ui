import { test, expect } from '../fixtures/test'
import { openDemo, t } from '../helpers/demo'

// 组件按键的公开交互是 touchstart/touchend，桌面项目也显式启用触摸模拟。
test.use({ hasTouch: true })
test.beforeEach(async ({ page }) => {
  await openDemo(page, 'keyboard', '.page-keyboard .wd-cell')
})

test('数字输入、长度限制、删除和关闭回显', async ({ page }) => {
  const cell = page.locator('.page-keyboard .wd-cell').filter({ hasText: t('shuang-xiang-bang-ding') })
  await cell.click()
  const keyboard = page.locator('.wd-keyboard:visible')
  await expect(keyboard.locator('.wd-keyboard__cancel')).toHaveCount(0)
  for (const key of '1234567') await keyboard.locator('.wd-key').getByText(key, { exact: true }).tap()
  await expect(cell.locator('.wd-cell__value')).toHaveText('123456')
  await keyboard.locator('.wd-key--delete').tap()
  await expect(cell.locator('.wd-cell__value')).toHaveText('12345')
  await keyboard.locator('.wd-keyboard__close').click()
  await expect(keyboard).toHaveCount(0)
  await expect(cell.locator('.wd-cell__value')).toHaveText('12345')
})

test('随机数字键完整且每个数字仅出现一次', async ({ page }) => {
  await page.locator('.page-keyboard .wd-cell').getByText(t('sui-ji-shu-zi-jian-pan'), { exact: true }).click()
  const keyboard = page.locator('.wd-keyboard:visible')
  const digits = keyboard.locator('.wd-key').filter({ hasText: /^\d$/ })
  await expect(digits).toHaveCount(10)
  expect((await digits.allTextContents()).map((value) => value.trim()).sort()).toEqual('0123456789'.split(''))
  await digits.filter({ hasText: /^7$/ }).tap()
  await expect(page.locator('.wd-toast:visible').first()).toContainText('7')
})

test('车牌首位选择省份后自动切换英文键盘', async ({ page }) => {
  const cell = page.locator('.page-keyboard .wd-cell').filter({ hasText: t('che-pai-hao-jian-pan-fei-shou-kong') })
  await cell.click()
  const keyboard = page.locator('.wd-keyboard:visible')
  await keyboard.locator('.wd-key').getByText('京', { exact: true }).tap()
  await expect(cell.locator('.wd-cell__value')).toHaveText('京')
  await keyboard.locator('.wd-key').getByText('A', { exact: true }).tap()
  await expect(cell.locator('.wd-cell__value')).toHaveText('京A')
})

test('未设置取消文案时，自定义标题和右侧完成仍是标题栏的直接子项', async ({ page }) => {
  await page.getByText(t('slot-zi-ding-yi-biao-ti'), { exact: true }).click()
  const keyboard = page.locator('.wd-keyboard:visible')
  const header = keyboard.locator('.wd-keyboard__header')
  await expect(header.locator(':scope > *')).toHaveCount(2)
  await expect(header.locator(':scope > .page-keyboard__custom-title')).toHaveText(t('zi-ding-yi-biao-ti'))
  const close = header.locator(':scope > .wd-keyboard__close')
  await expect(close).toHaveCSS('position', 'absolute')
  await close.click()
  await expect(keyboard).toHaveCount(0)
})

test('取消入口默认隐藏、样式与完成一致、主题变量覆盖且布局不重叠；点击只收起并保留输入', async ({ page }) => {
  const cell = page.locator('.page-keyboard .wd-cell').filter({ hasText: t('dai-qu-xiao-an-niu-de-jian-pan') })
  await cell.click()
  const keyboard = page.locator('.wd-keyboard:visible')
  const cancel = keyboard.locator('.wd-keyboard__cancel')
  const close = keyboard.locator('.wd-keyboard__close')
  await expect(cancel).toHaveText(t('qu-xiao'))
  await expect(close).toHaveText(t('wan-cheng'))
  for (const key of '12') await keyboard.locator('.wd-key').getByText(key, { exact: true }).tap()
  await expect(cell.locator('.wd-cell__value')).toHaveText('12')

  const visual = await page.evaluate(() => {
    const keyboard = Array.from(document.querySelectorAll<HTMLElement>('.wd-keyboard')).find((item) => item.getBoundingClientRect().height > 0)!
    const rect = (selector: string) => {
      const value = keyboard.querySelector<HTMLElement>(selector)!.getBoundingClientRect()
      return { left: value.left, right: value.right, top: value.top, bottom: value.bottom, width: value.width }
    }
    const style = (selector: string) => {
      const computed = getComputedStyle(keyboard.querySelector<HTMLElement>(selector)!)
      return { color: computed.color, fontSize: computed.fontSize, padding: computed.padding }
    }
    return {
      keyboard: rect('.wd-keyboard__header'),
      cancel: rect('.wd-keyboard__cancel'),
      title: rect('.wd-keyboard__title'),
      close: rect('.wd-keyboard__close'),
      cancelStyle: style('.wd-keyboard__cancel'),
      closeStyle: style('.wd-keyboard__close')
    }
  })
  expect(visual.cancelStyle).toEqual(visual.closeStyle)
  expect(visual.cancel.left).toBeGreaterThanOrEqual(visual.keyboard.left)
  expect(visual.cancel.right).toBeLessThanOrEqual(visual.title.left + 0.5)
  expect(visual.title.right).toBeLessThanOrEqual(visual.close.left + 0.5)
  expect(visual.close.right).toBeLessThanOrEqual(visual.keyboard.right)
  expect(Math.abs((visual.title.left + visual.title.right) / 2 - (visual.keyboard.left + visual.keyboard.right) / 2)).toBeLessThan(1.5)

  const overridden = await page.evaluate(() => {
    const keyboard = Array.from(document.querySelectorAll<HTMLElement>('.wd-keyboard')).find((item) => item.getBoundingClientRect().height > 0)!
    document.documentElement.style.setProperty('--wot-keyboard-close-color', 'rgb(12, 34, 56)')
    document.documentElement.style.setProperty('--wot-keyboard-close-font-size', '23px')
    document.documentElement.style.setProperty('--wot-keyboard-close-padding', '2px 6px')
    const read = (selector: string) => {
      const computed = getComputedStyle(keyboard.querySelector<HTMLElement>(selector)!)
      return { color: computed.color, fontSize: computed.fontSize, padding: computed.padding }
    }
    return { cancel: read('.wd-keyboard__cancel'), close: read('.wd-keyboard__close') }
  })
  expect(overridden.cancel).toEqual({ color: 'rgb(12, 34, 56)', fontSize: '23px', padding: '2px 6px' })
  expect(overridden.close).toEqual(overridden.cancel)

  const stress = await page.evaluate(() => {
    const keyboard = Array.from(document.querySelectorAll<HTMLElement>('.wd-keyboard')).find((item) => item.getBoundingClientRect().height > 0)!
    const title = keyboard.querySelector<HTMLElement>('.wd-keyboard__title')!
    const cancel = keyboard.querySelector<HTMLElement>('.wd-keyboard__cancel')!
    const close = keyboard.querySelector<HTMLElement>('.wd-keyboard__close')!
    title.textContent = '这是一个非常非常长的虚拟键盘标题用于验证两侧操作按钮'
    cancel.textContent = 'Cancel input'
    const header = keyboard.querySelector<HTMLElement>('.wd-keyboard__header')!.getBoundingClientRect()
    const titleRect = title.getBoundingClientRect()
    const cancelRect = cancel.getBoundingClientRect()
    const closeRect = close.getBoundingClientRect()
    return {
      header: { left: header.left, right: header.right },
      title: { left: titleRect.left, right: titleRect.right, width: titleRect.width },
      cancel: { left: cancelRect.left, right: cancelRect.right },
      close: { left: closeRect.left, right: closeRect.right }
    }
  })
  expect(stress.cancel.left).toBeGreaterThanOrEqual(stress.header.left)
  expect(stress.cancel.right).toBeLessThanOrEqual(stress.title.left + 0.5)
  expect(stress.title.width).toBeGreaterThan(0)
  expect(stress.title.right).toBeLessThanOrEqual(stress.close.left + 0.5)
  expect(stress.close.right).toBeLessThanOrEqual(stress.header.right)

  await cancel.click()
  await expect(keyboard).toHaveCount(0)
  await expect(cell.locator('.wd-cell__value')).toHaveText('12')
})

test('取消入口可聚焦并用 Enter、Space 收起，保留输入且不滚动页面', async ({ page }) => {
  const cell = page.locator('.page-keyboard .wd-cell').filter({ hasText: t('dai-qu-xiao-an-niu-de-jian-pan') })
  await cell.click()
  let keyboard = page.locator('.wd-keyboard:visible')
  for (const key of '9') await keyboard.locator('.wd-key').getByText(key, { exact: true }).tap()
  await expect(cell.locator('.wd-cell__value')).toHaveText('9')

  let cancel = keyboard.locator('.wd-keyboard__cancel')
  await cancel.focus()
  await expect(cancel).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(keyboard).toHaveCount(0)
  await expect(cell.locator('.wd-cell__value')).toHaveText('9')

  await cell.click()
  keyboard = page.locator('.wd-keyboard:visible')
  await expect(keyboard).toHaveCount(1)
  cancel = keyboard.locator('.wd-keyboard__cancel')
  await cancel.focus()
  await expect(cancel).toBeFocused()
  const scrollBefore = await page.evaluate(() => window.scrollY)
  await page.keyboard.press('Space')
  await expect(keyboard).toHaveCount(0)
  expect(await page.evaluate(() => window.scrollY)).toBe(scrollBefore)
  await expect(cell.locator('.wd-cell__value')).toHaveText('9')
  await expect(page.locator('.wd-keyboard__close:visible')).toHaveCount(0)
})
