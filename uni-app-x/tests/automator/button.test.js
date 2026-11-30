const { testCase, openFixture, textOf, waitText, tapButton, captureAfterEach } = require('./helpers/page')
const { steps } = require('./helpers/assertions')
const nativeApp = ['app', 'app-plus'].includes(process.env.UNI_PLATFORM)
const { screenshotColor } = require('./helpers/screenshot-color')

describe('Button 目标页面冒烟', () => {
  let page
  beforeEach(async () => {
    page = await openFixture('button')
  })
  captureAfterEach('button')

  testCase('[button.click] 正常点击更新反馈', async () => {
    await tapButton(page, '#normal')
    await waitText(page, '#click-count', 'clicks:1')
    expect(await textOf(page, '#payload')).toBe('payload:object')
  })

  testCase('[button.blocked] 禁用与加载按钮不触发点击', async () => {
    await tapButton(page, '#disabled')
    await tapButton(page, '#loading')
    // 末尾正常点击作为事件队列屏障，避免操作尚未完成就判断计数为零。
    await tapButton(page, '#normal')
    await waitText(page, '#click-count', 'clicks:1')
    expect(await textOf(page, '#blocked-count')).toBe('blocked:0')
  })

  testCase('[button.reenable] 解除禁用和加载后，原按钮均恢复点击', async () => {
    await tapButton(page, '#disabled')
    await tapButton(page, '#loading')
    await (await page.$('#enable-buttons')).tap()
    await waitText(page, '#button-state', 'disabled:false;loading:false')
    expect(await textOf(page, '#blocked-count')).toBe('blocked:0')
    await tapButton(page, '#disabled')
    await waitText(page, '#blocked-count', 'blocked:1')
    await tapButton(page, '#loading')
    await waitText(page, '#blocked-count', 'blocked:2')
  })

  async function visual() {
    await (await page.$('#visual')).tap()
    await steps(page, [{ kind: 'laidOut', selector: '#visual-target', expected: true }])
    await waitText(page, '#visual-state', 'primary;base;medium;round:false;block:false;thin:false')
  }

  async function form() {
    await (await page.$('#form')).tap()
    await steps(page, [{ kind: 'laidOut', selector: '#form-target', expected: true }])
  }

  testCase('[button.types] 五种按钮类型更新真实背景和文字颜色', async () => {
    await visual()
    for (const [index, background] of ['#1c64fd', '#12b886', '#f57f00', '#f14646', '#f2f3f5'].entries()) {
      if (index) await (await page.$('#cycle-type')).tap()
      await steps(page, [
        { kind: 'style', selector: '.wd-button', property: 'background-color', expected: background },
        { kind: 'style', selector: '.wd-button__text', property: 'color', expected: index === 4 ? '#1d1f29' : '#ffffff' }
      ])
    }
  })

  testCase('[button.variants] 六种视觉变体更新边框背景与细线宽度', async () => {
    await visual()
    for (const [index, entry] of [
      ['#1c64fd', 0, 'solid'],
      ['#00000000', 1, 'solid'],
      ['#00000000', 1, 'dashed'],
      ['#f5f8ff', 0, 'solid'],
      ['#f5f8ff', 1, 'solid'],
      ['#00000000', 0, 'solid']
    ].entries()) {
      if (index) await (await page.$('#cycle-variant')).tap()
      await steps(page, [
        { kind: 'style', selector: '.wd-button', property: 'background-color', expected: entry[0] },
        { kind: 'style', selector: '.wd-button', property: 'border-top-width', expected: `${entry[1]}px` },
        { kind: 'style', selector: '.wd-button', property: 'border-top-style', expected: entry[2] }
      ])
    }
    await (await page.$('#cycle-variant')).tap()
    await (await page.$('#cycle-variant')).tap()
    await (await page.$('#hairline')).tap()
    await waitText(page, '#visual-state', 'primary;plain;medium;round:false;block:false;thin:true')
    const hairline = await page.$('.wd-button')
    if (!nativeApp) expect(String(await hairline.attribute('style'))).toMatch(/border-width\s*:\s*0\.5px/)
    const nativeWidth = await (await page.$('#native-hairline')).style('border-top-width')
    expect(Number.parseFloat(nativeWidth)).toBeGreaterThan(0)
    console.log(
      'button hairline',
      JSON.stringify({ state: await textOf(page, '#visual-state'), nativeWidth, buttonWidth: await hairline.style('border-top-width') })
    )
    await steps(page, [{ kind: 'style', selector: '.wd-button', property: 'border-top-width', expected: nativeWidth }])
  })

  testCase('[button.geometry] 四种尺寸圆角与块级宽度实际生效', async () => {
    await visual()
    for (const [index, height] of [40, 44, 28, 32].entries()) {
      if (index) await (await page.$('#cycle-size')).tap()
      await steps(page, [{ kind: 'size', selector: '.wd-button', property: 'height', expected: height, tolerance: 1 }])
    }
    await (await page.$('#round')).tap()
    await steps(page, [{ kind: 'style', selector: '.wd-button', property: 'border-top-left-radius', expected: '9999px' }])
    await (await page.$('#block')).tap()
    await steps(page, [{ kind: 'size', selector: '.wd-button', property: 'width', expected: 280, tolerance: 1 }])
    await (await page.$('#block')).tap()
    await waitText(page, '#visual-state', 'primary;base;small;round:true;block:false;thin:false')
    const root = await page.$('.wd-button')
    await page.waitFor(async () => (await root.size()).width < 280)
    expect((await root.size()).width).toBeLessThan(280)
  })

  testCase('[button.content] 插槽覆盖文字纯图标切换并保持原生点击命中', async () => {
    await visual()
    await steps(page, [
      { kind: 'text', selector: '.wd-button__text', expected: '属性文本' },
      { kind: 'text', selector: '.wd-icon__glyph', expected: '\uE728' },
      { kind: 'tap', selector: '#slot' },
      { kind: 'text', selector: '#slot-state', expected: 'slotted:true' }
    ])
    console.log(
      'button conditional slot',
      JSON.stringify({
        probe: (await page.$('#probe-slot')) ? await textOf(page, '#probe-slot') : null,
        button: (await page.$('#slot-text')) ? await textOf(page, '#slot-text') : null
      })
    )
    await steps(page, [{ kind: 'text', selector: '#slot-text', expected: '插槽优先' }])
    await tapButton(page, '#visual-target')
    await waitText(page, '#events', 'clicks:1;submits:0;resets:0')
    expect(await textOf(page, '#payload')).toBe('payload:object')
    await (await page.$('#slot')).tap()
    await (await page.$('#icon')).tap()
    await steps(page, [
      { kind: 'count', selector: '.wd-button__text', expected: 0 },
      { kind: 'text', selector: '.wd-icon__glyph', expected: '\uE726' }
    ])
    await tapButton(page, '#visual-target')
    await waitText(page, '#events', 'clicks:2;submits:0;resets:0')
  })

  testCase('[button.loading-config] 自定义加载尺寸颜色优先且阻止点击恢复后可用', async () => {
    await visual()
    await (await page.$('#load-config')).tap()
    await steps(page, [
      { kind: 'size', selector: '.wd-loading__spinner', property: 'width', expected: 26, tolerance: 1 },
      { kind: 'count', selector: '.wd-icon__glyph', expected: 0 }
    ])
    await page.waitFor(async () => (await screenshotColor('button-loading-purple', [162, 28, 175])).count > 3)
    await tapButton(page, '#visual-target')
    await (await page.$('#load-config')).tap()
    await page.waitFor(async () => (await screenshotColor('button-loading-green', [15, 118, 110])).count > 3)
    await tapButton(page, '#visual-target')
    await (await page.$('#load-config')).tap()
    await tapButton(page, '#visual-target')
    await waitText(page, '#events', 'clicks:1;submits:0;resets:0')
  })

  testCase('[button.custom-style] 外部类与显式样式在实际根节点生效', async () => {
    await visual()
    await steps(page, [{ kind: 'style', selector: '.wd-button', property: 'margin-left', expected: '7px' }])
    await (await page.$('#custom')).tap()
    await steps(page, [
      { kind: 'size', selector: '.wd-button', property: 'height', expected: 52, tolerance: 1 },
      { kind: 'style', selector: '.wd-button', property: 'background-color', expected: '#123456' },
      { kind: 'style', selector: '.wd-button', property: 'border-top-left-radius', expected: '9px' }
    ])
  })

  testCase('[button.form] 原生表单提交载荷与重置事件由按钮实际触发', async () => {
    await form()
    if (!nativeApp) await (await page.$('#form-input')).tap()
    await steps(page, [{ kind: 'text', selector: '#form-focus', expected: 'focused:true' }])
    if (process.env.UNI_OS_NAME === 'android') {
      const config = require(process.env.UNI_AUTOMATOR_CONFIG)
      const device = config['app-plus']['uni-app-x'].android.id
      await page.waitFor(async () => {
        const output = require('node:child_process').execFileSync(
          process.env.HX_CONFIG_ADB_PATH,
          ['-s', device, 'shell', 'dumpsys', 'input_method'],
          { encoding: 'utf8', timeout: 5000 }
        )
        return /mInputShown=true/.test(output)
      })
    }
    await steps(page, [{ kind: 'input', selector: '#form-input', text: 'changed' }])
    await page.waitFor(async () => String(await (await page.$('#form-input')).value()).includes('changed'))
    const entered = await (await page.$('#form-input')).value()
    expect(entered).toContain('changed')
    expect(entered).not.toBe('initial-value')
    await (await page.$('#test-ready')).tap()
    await tapButton(page, '#form-target')
    await waitText(page, '#events', 'clicks:1;submits:1;resets:0')
    await waitText(page, '#form-result', `value:${entered}`)
    await (await page.$('#reset-action')).tap()
    await waitText(page, '#form-state', 'reset:true;disabled:false;loading:false')
    await tapButton(page, '#form-target')
    await waitText(page, '#events', 'clicks:2;submits:1;resets:1')
    await (await page.$('#reset-action')).tap()
    await tapButton(page, '#form-target')
    await waitText(page, '#events', 'clicks:3;submits:2;resets:1')
    await waitText(page, '#form-result', 'value:initial-value')
  })

  testCase('[button.form-blocked] 禁用与加载阻止原生提交和重置解除后恢复', async () => {
    await form()
    await (await page.$('#block-form')).tap()
    await tapButton(page, '#form-target')
    await (await page.$('#block-form')).tap()
    await (await page.$('#load-form')).tap()
    await tapButton(page, '#form-target')
    await (await page.$('#reset-action')).tap()
    await tapButton(page, '#form-target')
    await (await page.$('#load-form')).tap()
    await (await page.$('#block-form')).tap()
    await tapButton(page, '#form-target')
    await (await page.$('#block-form')).tap()
    await tapButton(page, '#form-target')
    await waitText(page, '#events', 'clicks:1;submits:0;resets:1')
    await (await page.$('#reset-action')).tap()
    await tapButton(page, '#form-target')
    await waitText(page, '#events', 'clicks:2;submits:1;resets:1')
  })
})
