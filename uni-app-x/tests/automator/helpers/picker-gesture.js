async function movePickerWheel(page, columnIndex, reverse) {
  if (process.env.UNI_OS_NAME !== 'ios') {
    await page.callMethod('wheel', reverse ? -100 : 100, columnIndex)
    return
  }
  let left = 0
  let top = 0
  const selectors = ['.fixture']
  if (await page.$('.wd-datetime-picker-view')) selectors.push('.wd-datetime-picker-view')
  selectors.push('.wd-picker-view', '.wd-picker-view__stage', '.wd-picker-view__main')
  for (const selector of selectors) {
    const node = await page.$(selector)
    if (!node) throw new Error(`缺少滚轮定位节点 ${selector}`)
    const offset = await node.offset()
    left += offset.left
    top += offset.top
  }
  const column = (await page.$$('.wd-picker-view__column'))[columnIndex]
  if (!column) throw new Error(`缺少滚轮列 ${columnIndex}`)
  const offset = await column.offset()
  left += offset.left
  top += offset.top
  const size = await column.size()
  const info = await program.systemInfo()
  const viewport = await page.size()
  const x = left + size.width / 2
  const center = top + size.height / 2 + info.screenHeight - viewport.height
  const startY = center + (reverse ? -45 : 45)
  const endY = center + (reverse ? 45 : -45)
  console.log('picker device wheel', JSON.stringify({ columnIndex, x, startY, endY, size }))
  await program.device.swipe(x, startY, x, endY, { duration: 700 })
}

module.exports = { movePickerWheel }
