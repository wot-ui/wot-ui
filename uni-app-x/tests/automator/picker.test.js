const { defineCases, steps } = require('./helpers/assertions')
const { testCase, openFixture, captureAfterEach } = require('./helpers/page')
const fs = require('node:fs')
const path = require('node:path')

async function movePopupWheel(page) {
  await page.waitFor(350)
  if (process.env.UNI_PLATFORM === 'h5') {
    await page.callMethod('wheel', -100)
    return
  }
  if (process.env.UNI_OS_NAME !== 'ios') throw new Error('本新增手势仅验收H5/iOS')
  const info = await program.systemInfo()
  const directory = path.resolve(__dirname, '../../.automator/screenshots')
  fs.mkdirSync(directory, { recursive: true })
  await program.screenshot({ path: path.join(directory, `picker-before-swipe-${Date.now()}.png`) })
  const positions = {}
  for (const selector of [
    '.fixture',
    '.wd-popup-wrapper',
    '.wd-picker__wraper',
    '.wd-picker-view',
    '.wd-picker-view__stage',
    '.wd-picker-view__main',
    '.wd-picker-view__column'
  ]) {
    const node = await page.$(selector)
    if (node) positions[selector] = { offset: await node.offset(), size: await node.size() }
  }
  console.log('picker popup ancestor geometry', JSON.stringify({ positions, viewport: await page.size() }))
  const size = await (await page.$('.wd-picker-view__column')).size()
  const bottom = Number(info.safeAreaInsets?.bottom || 0)
  const center = info.screenHeight - bottom - size.height / 2
  const x = info.screenWidth / 2
  console.log('picker popup wheel', JSON.stringify({ x, center, size, bottom }))
  await program.device.swipe(x, center - 45, x, center + 45, { duration: 700 })
  await page.waitFor(600)
  await program.screenshot({ path: path.join(directory, `picker-after-swipe-${Date.now()}.png`) })
}
defineCases('picker', [
  {
    id: 'picker.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'tap',
        selector: '#show'
      },
      {
        kind: 'text',
        selector: '.wd-picker__title-text',
        expected: '选择项目'
      },
      { kind: 'screen-occupied' },
      {
        kind: 'tap',
        selector: '.wd-picker__action--cancel'
      },
      {
        kind: 'text',
        selector: '#result',
        expected: 'open:false;cancel:1;confirm:0;value:2'
      },
      { kind: 'screen-clear' }
    ]
  },
  {
    id: 'picker.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'tap',
        selector: '#show'
      },
      {
        kind: 'text',
        selector: '.wd-picker__title-text',
        expected: '选择项目'
      },
      { kind: 'screen-occupied' },
      {
        kind: 'tap',
        selector: '.wd-picker__action--cancel'
      },
      {
        kind: 'text',
        selector: '#result',
        expected: 'open:false;cancel:1;confirm:0;value:2'
      },
      { kind: 'screen-clear' },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'tap',
        selector: '#show'
      },
      {
        kind: 'tap',
        selector: '.wd-picker__action--confirm'
      },
      {
        kind: 'text',
        selector: '#result',
        expected: 'open:false;cancel:1;confirm:1;value:2'
      },
      { kind: 'screen-clear' }
    ]
  }
])

describe('Picker 草稿及异步确认', () => {
  captureAfterEach('picker-confirm')
  testCase('[picker.wheel-cancel-confirm] 实际滚轮改草稿取消不提交重开后确认新值及选中项载荷', async () => {
    const page = await openFixture('picker')
    await steps(page, [{ kind: 'tap', selector: '#show' }, { kind: 'screen-occupied' }])
    await movePopupWheel(page)
    await page.waitFor(600)
    await steps(page, [
      { kind: 'tap', selector: '.wd-picker__action--cancel' },
      { kind: 'text', selector: '#result', expected: 'open:false;cancel:1;confirm:0;value:2' },
      { kind: 'screen-clear' },
      { kind: 'tap', selector: '#show' },
      { kind: 'screen-occupied' }
    ])
    await movePopupWheel(page)
    await page.waitFor(600)
    await steps(page, [
      { kind: 'tap', selector: '.wd-picker__action--confirm' },
      { kind: 'text', selector: '#result', expected: 'open:false;cancel:1;confirm:1;value:1' },
      { kind: 'text', selector: '#payload', expected: '1;甲' },
      { kind: 'screen-clear' }
    ])
  })
  testCase('[picker.async-confirm] 异步拒绝不关闭可再次允许取消重开丢弃迟到成功', async () => {
    const page = await openFixture('picker')
    await steps(page, [
      { kind: 'tap', selector: '#gate-mode' },
      { kind: 'tap', selector: '#show' },
      { kind: 'tap', selector: '.wd-picker__action--confirm' },
      { kind: 'text', selector: '#gate', expected: 'calls:1;settled:1' },
      { kind: 'text', selector: '#result', expected: 'open:true;cancel:0;confirm:0;value:2' },
      { kind: 'tap', selector: '.wd-picker__action--confirm' },
      { kind: 'text', selector: '#result', expected: 'open:false;cancel:0;confirm:1;value:2' },
      { kind: 'text', selector: '#payload', expected: '2;乙' },
      { kind: 'screen-clear' },
      { kind: 'tap', selector: '#late-mode' },
      { kind: 'tap', selector: '#show' },
      { kind: 'tap', selector: '.wd-picker__action--confirm' },
      { kind: 'text', selector: '#gate', expected: 'calls:3;settled:2' },
      { kind: 'tap', selector: '.wd-picker__action--cancel' },
      { kind: 'screen-clear' },
      { kind: 'tap', selector: '#show' },
      { kind: 'text', selector: '#gate', expected: 'calls:3;settled:3' },
      { kind: 'text', selector: '#result', expected: 'open:true;cancel:1;confirm:1;value:2' },
      { kind: 'tap', selector: '.wd-picker__action--cancel' },
      { kind: 'screen-clear' }
    ])
  })
})
