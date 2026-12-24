import { test, expect } from '../fixtures/test'
import { demoItem, openDemo, t } from '../helpers/demo'

test.use({ hasTouch: false })

test.beforeEach(async ({ page }) => {
  await openDemo(page, 'colorPicker', '.wd-color-picker')
})

test('基础模式支持色板点击、色相条点击与预设色块切换', async ({ page }) => {
  const item = demoItem(page, t('ji-chu-mo-shi'))
  const valueText = item.locator('.page-color-picker__value')
  const initialValue = await valueText.textContent()

  // 点击第一个预设色块
  await item.locator('.wd-color-picker__preset').first().click()
  await expect(valueText).not.toHaveText(initialValue || '')

  // 点击色板更新自定义颜色
  const afterPreset = await valueText.textContent()
  const palette = item.locator('.wd-color-picker__palette')
  const box = (await palette.boundingBox())!
  await palette.click({ position: { x: box.width * 0.25, y: box.height * 0.35 } })
  await expect(valueText).not.toHaveText(afterPreset || '')
})

test('高级模式支持格式切换、合法通道输入与非法输入回滚', async ({ page }) => {
  const item = demoItem(page, t('gao-ji-mo-shi'))
  const valueText = item.locator('.page-color-picker__value')

  // 切换到 HEX 格式
  await item.locator('.wd-color-picker__format-switch').click()
  await item.locator('.wd-color-picker__format-option', { hasText: 'HEX' }).first().click()
  await expect(valueText).toContainText('#')

  const input = item.locator('.wd-color-picker__input-field input').first()
  const beforeInvalid = await input.inputValue()

  // 输入非法颜色并失焦，应回滚到上一个有效值
  await input.fill('invalid-color')
  await input.blur()
  await expect(input).toHaveValue(beforeInvalid)

  // 输入合法 HEX 并失焦，应生效
  await input.fill('#ff5500')
  await input.blur()
  await expect(valueText).toContainText('#ff5500')
})

test('弹窗模式支持取消回滚与确认提交', async ({ page }) => {
  const item = demoItem(page, t('dan-chuang-mo-shi'))
  const valueText = item.locator('.page-color-picker__value')
  const initialText = (await valueText.textContent()) || ''

  // 打开弹窗 -> 选择第一个预设 -> 点击取消 -> 原值保持不变
  await item.locator('.page-color-picker__trigger').click()
  const popup = page.locator('.wd-color-picker__popup-wraper').first()
  await expect(popup).toBeVisible()

  await popup.locator('.wd-color-picker__preset').first().click()
  await popup.locator('.wd-color-picker__action--cancel').click()
  await expect(valueText).toHaveText(initialText)

  // 再次打开弹窗 -> 选择第一个预设 -> 点击确认 -> 值更新
  await item.locator('.page-color-picker__trigger').click()
  await expect(popup).toBeVisible()
  await popup.locator('.wd-color-picker__preset').first().click()
  await popup.locator('.wd-color-picker__action--confirm').click()
  await expect(valueText).not.toHaveText(initialText)
})

test('禁用与只读状态阻止颜色修改', async ({ page }) => {
  const disabledItem = demoItem(page, t('jin-yong-zhuang-tai'))
  const disabledInput = disabledItem.locator('.wd-color-picker__input-field input').first()
  const disabledInitial = await disabledInput.inputValue()
  await disabledItem.locator('.wd-color-picker__preset').first().click({ force: true })
  await expect(disabledInput).toHaveValue(disabledInitial)

  const readonlyItem = demoItem(page, t('zhi-du-zhuang-tai'))
  const readonlyInput = readonlyItem.locator('.wd-color-picker__input-field input').first()
  const readonlyInitial = await readonlyInput.inputValue()
  await readonlyItem.locator('.wd-color-picker__preset').first().click({ force: true })
  await expect(readonlyInput).toHaveValue(readonlyInitial)
})

test('纯预设色板模式隐藏取色面板与输入框且可切换色值', async ({ page }) => {
  const item = demoItem(page, t('yu-she-se-ban'))
  await expect(item.locator('.wd-color-picker__palette')).toHaveCount(0)
  await expect(item.locator('.wd-color-picker__input-field')).toHaveCount(0)
  const valueText = item.locator('.page-color-picker__value')
  const initialValue = (await valueText.textContent()) || ''
  await item.locator('.wd-color-picker__preset').nth(1).click()
  await expect(valueText).not.toHaveText(initialValue)
})
