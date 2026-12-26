import { test, expect } from '../fixtures/test'
import { demoItem, openDemo, t } from '../helpers/demo'

test('金额格式化、脱敏和前后缀显示正确', async ({ page }) => {
  await openDemo(page, 'text', '.wd-text')
  await expect(demoItem(page, t('jin-e')).locator('.wd-text')).toHaveText('￥16,354.16')
  await expect(demoItem(page, t('tuo-min')).locator('.wd-text')).toHaveText(['张**三', '188****8888'])
  await expect(demoItem(page, t('qian-hou-cha-cao')).locator('.wd-text').first()).toHaveText('Prefix123****8901Suffix')
})
test('整行有剩余宽度时，文字实际位于左侧、中央和右侧', async ({ page }) => {
  await openDemo(page, 'text', '.wd-text')
  const rows = demoItem(page, 'align').locator('.wd-text')
  await expect(rows).toHaveText(['left', 'center', 'right'])
  const positions = await rows.evaluateAll((elements) =>
    elements.map((element) => {
      const box = element.getBoundingClientRect()
      const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT)
      let node = walker.nextNode()
      while (node && !node.textContent?.trim()) node = walker.nextNode()
      if (!node) throw new Error('未找到正文')
      const range = document.createRange()
      range.selectNodeContents(node)
      const text = range.getBoundingClientRect()
      return { left: text.left - box.left, right: box.right - text.right, width: text.width }
    })
  )
  for (const { left, right, width } of positions) {
    expect(width).toBeGreaterThan(0)
    expect(left + right).toBeGreaterThan(50)
  }
  expect(Math.abs(positions[0].left)).toBeLessThan(2)
  expect(Math.abs(positions[1].left - positions[1].right)).toBeLessThan(2)
  expect(Math.abs(positions[2].right)).toBeLessThan(2)
})

test('两行省略限制可见高度且保留完整文本', async ({ page }) => {
  await openDemo(page, 'text', '.wd-text')
  const text = demoItem(page, 'lines').locator('.wd-text')
  await expect(text).toHaveCSS('-webkit-line-clamp', '2')
  expect((await text.textContent())!.length).toBeGreaterThan(60)
  const dimensions = await text.evaluate((el) => ({
    height: el.getBoundingClientRect().height,
    lineHeight: parseFloat(getComputedStyle(el).lineHeight)
  }))
  expect(dimensions.height).toBeLessThanOrEqual(dimensions.lineHeight * 2 + 1)
})
