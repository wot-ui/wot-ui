const { defineCases, steps } = require('./helpers/assertions')
const { testCase, openFixture, tapButton, captureAfterEach } = require('./helpers/page')
const { screenshotColor } = require('./helpers/screenshot-color')
const usesNativePageRoot = ['mp-weixin', 'mp-alipay'].includes(process.env.UNI_PLATFORM)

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
defineCases('portal-host', [
  {
    id: 'portal-host.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'count',
        selector: '.wd-portal-host',
        expected: 1
      },
      {
        kind: 'text',
        selector: '#status',
        expected: 'ready'
      }
    ]
  },
  {
    id: 'portal-host.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'count',
        selector: '.wd-portal-host',
        expected: 1
      },
      {
        kind: 'text',
        selector: '#status',
        expected: 'ready'
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'count',
        selector: '.wd-portal-host',
        expected: 0
      },
      {
        kind: 'text',
        selector: '#status',
        expected: usesNativePageRoot ? 'ready' : 'missing'
      }
    ]
  }
])

describe('RootPortal 真实外移和宿主重建', () => {
  captureAfterEach('portal-integration')
  testCase('[portal-host.clip-theme-events] 外移越过小父层裁剪并保留逻辑主题和实际点击', async () => {
    const page = await openFixture('portal-host')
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
  testCase('[portal-host.remove-restore-content] 按平台验证宿主移除和恢复后浮层仍可操作', async () => {
    const page = await openFixture('portal-host')
    await steps(page, [
      { kind: 'text', selector: '#status', expected: 'ready' },
      { kind: 'tap', selector: '#show-content' },
      { kind: 'text', selector: '#ready-count', expected: 'ready:1' }
    ])
    await expectPortalColor(page, [229, 72, 77], true)
    if (usesNativePageRoot) {
      await steps(page, [
        { kind: 'tap', selector: '#change' },
        { kind: 'text', selector: '#status', expected: 'ready' },
        { kind: 'count', selector: '#portal-counter', expected: 1 }
      ])
      await expectPortalColor(page, [229, 72, 77], true)
      await steps(page, [
        { kind: 'tap', selector: '#change' },
        { kind: 'text', selector: '#ready-count', expected: 'ready:1' }
      ])
      await tapButton(page, '#portal-counter')
      await steps(page, [{ kind: 'text', selector: '#clicks', expected: 'clicks:1' }])
      return
    }
    await steps(page, [
      { kind: 'tap', selector: '#change' },
      { kind: 'text', selector: '#status', expected: 'missing' },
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
