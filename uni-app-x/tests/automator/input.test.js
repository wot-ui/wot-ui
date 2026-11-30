const { testCase, openFixture, waitText, captureAfterEach } = require('./helpers/page')
const { steps } = require('./helpers/assertions')

async function typeKeyboard(text) {
  if (process.env.UNI_PLATFORM === 'h5') await program.keyboardInput({ text })
  else if (process.env.UNI_OS_NAME === 'ios') await program.device.keyboard.input(text)
  else throw new Error('本场景当前仅实现H5/iOS键盘验收')
}

describe('Input 目标页面冒烟', () => {
  captureAfterEach('input')
  testCase('[input.keyboard] 输入更新 v-model，点击清空后恢复空值', async () => {
    const page = await openFixture('input')
    const input = (await page.$('.wd-input')) || (await page.$('wd-input'))
    expect(input).not.toBeNull()
    const native = await input.$('.wd-input__inner')
    expect(native).not.toBeNull()
    const entered = '123wot'
    if (process.env.UNI_PLATFORM === 'h5') {
      // H5 使用官方 App.keyboardInput，由 Playwright 向当前焦点发送真实键盘输入。
      await native.tap()
      await program.keyboardInput({ text: entered })
    } else if (['harmony', 'harmonyos'].includes(process.env.UNI_OS_NAME)) {
      // 鸿蒙 element.input 未结束；官方设备键盘必须同时传入屏幕逻辑坐标。
      // 本版 Harmony Vapor 的子节点 offset 实测相对组件根节点；补上根节点及原生导航栏偏移。
      // SDK 自行换算 DPR，不重复乘像素比。
      const info = await program.systemInfo()
      const rootOffset = await input.offset()
      const offset = await native.offset()
      const size = await native.size()
      const viewport = await page.size()
      const x = rootOffset.left + offset.left + size.width / 2
      const y = info.screenHeight - viewport.height + rootOffset.top + offset.top + size.height / 2
      expect(size.width).toBeGreaterThan(0)
      expect(size.height).toBeGreaterThan(0)
      expect(x).toBeGreaterThan(0)
      expect(x).toBeLessThan(info.screenWidth)
      expect(y).toBeGreaterThan(0)
      expect(y).toBeLessThan(info.screenHeight)
      console.log('Harmony input coordinates', JSON.stringify({ rootOffset, offset, size, viewport, x, y }))
      await program.device.keyboard.input(entered, { x, y })
    } else if (process.env.UNI_OS_NAME === 'android') {
      await waitText(page, '#input-focus', 'focused:true')
      await program.adbCommand(`input text ${entered}`)
    } else if (process.env.UNI_OS_NAME === 'ios') {
      // Vapor 的 element.input 在 iOS 不更新值、Android 超时，改用官方设备键盘输入。
      // 等待真实 focus 事件，避免把局部 offset 当作设备屏幕坐标。
      await waitText(page, '#input-focus', 'focused:true')
      console.log('iOS input: injecting keyboard text', entered)
      await program.device.keyboard.input(entered)
      console.log('iOS input: keyboard returned', await native.value())
    } else {
      await native.input(entered)
    }
    await waitText(page, '#input-state', `value:${entered};clears:0`)
    await page.waitFor(async () => (await input.$('.wd-input__clear')) !== null)
    await (await input.$('.wd-input__clear')).tap()
    await waitText(page, '#input-state', 'value:;clears:1')
    await page.waitFor(async () => (await (await input.$('.wd-input__inner')).value()) === '')
    expect(await (await input.$('.wd-input__inner')).value()).toBe('')
  })

  testCase('[input.external] 父级赋值同步到输入元素，清空后仍能再次赋值', async () => {
    const page = await openFixture('input')
    const input = (await page.$('.wd-input')) || (await page.$('wd-input'))
    expect(input).not.toBeNull()
    await (await page.$('#set-input')).tap()
    await waitText(page, '#input-state', 'value:Parent-456;clears:0')
    await page.waitFor(async () => (await (await input.$('.wd-input__inner')).value()) === 'Parent-456')
    expect(await (await input.$('.wd-input__inner')).value()).toBe('Parent-456')
    await page.waitFor(async () => (await input.$('.wd-input__clear')) !== null)
    await (await input.$('.wd-input__clear')).tap()
    await waitText(page, '#input-state', 'value:;clears:1')
    await page.waitFor(async () => (await (await input.$('.wd-input__inner')).value()) === '')
    expect(await (await input.$('.wd-input__inner')).value()).toBe('')
    await (await page.$('#set-input')).tap()
    await page.waitFor(async () => (await (await input.$('.wd-input__inner')).value()) === 'Parent-456')
    await waitText(page, '#input-state', 'value:Parent-456;clears:1')
  })

  testCase('[input.protected-keyboard] 禁用和只读不能夺取键盘输入恢复编辑后可正常输入', async () => {
    for (const mode of ['disabled', 'readonly']) {
      const page = await openFixture('input')
      await steps(page, [
        { kind: 'tap', selector: `#${mode}-mode` },
        { kind: 'text', selector: '#input-state', expected: 'value:Locked;clears:0' },
        { kind: 'count', selector: '.wd-input__clear', expected: 0 },
        { kind: 'tap', selector: '#sink-focus' },
        { kind: 'tap', selector: '.wd-input__inner', index: 1 },
        { kind: 'text', selector: '#sink-state', expected: 'sink:;focused:true' },
        { kind: 'tap', selector: '.wd-input__inner', index: 0 }
      ])
      await typeKeyboard('246')
      await steps(page, [
        { kind: 'text', selector: '#input-state', expected: 'value:Locked;clears:0' },
        { kind: 'text', selector: '#sink-state', expected: 'sink:246;focused:true' },
        { kind: 'tap', selector: '#editable' },
        { kind: 'tap', selector: '.wd-input__clear' },
        { kind: 'tap', selector: '#primary-focus' },
        { kind: 'tap', selector: '.wd-input__inner', index: 0 },
        { kind: 'text', selector: '#input-focus', expected: 'focused:true' }
      ])
      await typeKeyboard('789')
      await steps(page, [
        { kind: 'text', selector: '#input-state', expected: 'value:789;clears:1' },
        { kind: 'text', selector: '#sink-state', expected: 'sink:246;focused:false' }
      ])
    }
  })

  testCase('[input.length-boundary] 真实键盘超长输入截到maxlength清空后可继续输入', async () => {
    const page = await openFixture('input')
    await steps(page, [
      { kind: 'tap', selector: '#length-mode' },
      { kind: 'tap', selector: '.wd-input__inner' },
      { kind: 'text', selector: '#input-focus', expected: 'focused:true' }
    ])
    await typeKeyboard('1234567')
    await steps(page, [
      { kind: 'value', selector: '.wd-input__inner', expected: '12345' },
      { kind: 'text', selector: '#input-state', expected: 'value:12345;clears:0' },
      { kind: 'text', selector: '.wd-input__count', expected: '5/5' },
      { kind: 'tap', selector: '.wd-input__clear' },
      { kind: 'value', selector: '.wd-input__inner', expected: '' },
      { kind: 'tap', selector: '.wd-input__inner' }
    ])
    await typeKeyboard('890')
    await steps(page, [
      { kind: 'text', selector: '#input-state', expected: 'value:890;clears:1' },
      { kind: 'text', selector: '.wd-input__count', expected: '3/5' }
    ])
  })
})
