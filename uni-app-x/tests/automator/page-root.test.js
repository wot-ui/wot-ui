const { steps } = require('./helpers/assertions')
const { testCase, openFixture, tapButton, captureAfterEach } = require('./helpers/page')
const { screenshotColor } = require('./helpers/screenshot-color')

async function expectPortalColor(page, color, visible) {
  const info = await program.systemInfo()
  const ratio = Number(info.pixelRatio || info.devicePixelRatio || 1)
  const deadline = Date.now() + 6000
  let count = 0
  while (Date.now() < deadline) {
    count = (await screenshotColor('portal-physical-color', color)).count
    if (visible ? count > 4500 * ratio * ratio : count === 0) return
    await page.waitFor(100)
  }
  throw new Error(`外移颜色物理像素不匹配，visible=${visible}，count=${count}，ratio=${ratio}`)
}

describe('RootPortal 页面根外移和显隐恢复', () => {
  captureAfterEach('portal-integration')
  testCase('[page-root.clip-theme-events] 外移越过小父层裁剪并保留逻辑主题和实际点击', async () => {
    const page = await openFixture('page-root')
    await steps(page, [
      { kind: 'text', selector: '#status', expected: 'ready' },
      { kind: 'tap', selector: '#show-content' },
      { kind: 'text', selector: '#ready-count', expected: 'ready:1' },
      { kind: 'laidOut', selector: '#portal-counter', expected: true }
    ])
    await expectPortalColor(page, [229, 72, 77], true)
    await tapButton(page, '#portal-counter')
    await steps(page, [{ kind: 'text', selector: '#clicks', expected: 'clicks:1' }])
    await tapButton(page, '#portal-theme')
    await expectPortalColor(page, [124, 58, 237], true)
    await steps(page, [
      { kind: 'tap', selector: '#hide-content' },
      { kind: 'count', selector: '#portal-counter', expected: 0 }
    ])
    await expectPortalColor(page, [124, 58, 237], false)
    await steps(page, [{ kind: 'text', selector: '#status', expected: 'ready' }])
  })
  testCase('[page-root.hide-restore-content] 页面隐藏与恢复后浮层仍可操作', async () => {
    const page = await openFixture('page-root')
    await steps(page, [
      { kind: 'text', selector: '#status', expected: 'ready' },
      { kind: 'tap', selector: '#show-content' },
      { kind: 'text', selector: '#ready-count', expected: 'ready:1' }
    ])
    await expectPortalColor(page, [229, 72, 77], true)
    await steps(page, [
      { kind: 'tap', selector: '#change' },
      { kind: 'text', selector: '#status', expected: 'hidden' },
      { kind: 'count', selector: '#portal-counter', expected: 0 }
    ])
    await expectPortalColor(page, [229, 72, 77], false)
    await steps(page, [
      { kind: 'tap', selector: '#change' },
      { kind: 'text', selector: '#status', expected: 'ready' },
      { kind: 'text', selector: '#ready-count', expected: 'ready:2' }
    ])
    await expectPortalColor(page, [229, 72, 77], true)
    await tapButton(page, '#portal-counter')
    await steps(page, [{ kind: 'text', selector: '#clicks', expected: 'clicks:1' }])
  })
})
