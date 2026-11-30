const { defineCases, steps } = require('./helpers/assertions')
const { testCase, openFixture, captureAfterEach } = require('./helpers/page')
const fs = require('node:fs')
const path = require('node:path')

async function moveMinute(page) {
  await page.waitFor(350)
  if (process.env.UNI_PLATFORM === 'h5') {
    await page.callMethod('wheel', 100, 1)
    return
  }
  if (process.env.UNI_OS_NAME !== 'ios') throw new Error('新增时间手势仅验收H5/iOS')
  const info = await program.systemInfo()
  const stage = await page.$('.wd-picker-view__stage')
  const offset = await stage.offset()
  const width = (await stage.size()).width
  const column = (await page.$$('.wd-picker-view__column'))[1]
  const height = (await column.size()).height
  const center = info.screenHeight - Number(info.safeAreaInsets?.bottom || 0) - height / 2
  const x = offset.left + width * 0.75
  console.log('datetime popup minute swipe', JSON.stringify({ x, center, height, width }))
  await program.device.swipe(x, center + 45, x, center - 45, { duration: 700 })
  await page.waitFor(600)
  const directory = path.resolve(__dirname, '../../.automator/screenshots')
  fs.mkdirSync(directory, { recursive: true })
  await program.screenshot({ path: path.join(directory, `datetime-minute-after-${Date.now()}.png`) })
}

async function selectMinute31(page) {
  await page.waitFor(350)
  const baseline = Number((await (await page.$('#changes')).text()).replace('changes:', ''))
  await moveMinute(page)
  await steps(page, [{ kind: 'text', selector: '#draft', expected: 'draft:10:31' }])
  const deadline = Date.now() + 6000
  let observed
  do {
    observed = Number((await (await page.$('#changes')).text()).replace('changes:', ''))
    if (observed > baseline) break
    await page.waitFor(100)
  } while (Date.now() < deadline)
  console.log('datetime actual change sequence', JSON.stringify({ baseline, observed }))
  expect(observed).toBeGreaterThan(baseline)
}
defineCases('datetime-picker', [
  {
    id: 'datetime-picker.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'tap',
        selector: '#show'
      },
      {
        kind: 'text',
        selector: '.wd-datetime-picker__title-text',
        expected: '选择时间'
      },
      { kind: 'screen-occupied' },
      {
        kind: 'tap',
        selector: '.wd-datetime-picker__action--cancel'
      },
      {
        kind: 'text',
        selector: '#result',
        expected: 'open:false;cancel:1;confirm:0;value:10:30'
      },
      { kind: 'screen-clear' }
    ]
  },
  {
    id: 'datetime-picker.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'tap',
        selector: '#show'
      },
      {
        kind: 'text',
        selector: '.wd-datetime-picker__title-text',
        expected: '选择时间'
      },
      { kind: 'screen-occupied' },
      {
        kind: 'tap',
        selector: '.wd-datetime-picker__action--cancel'
      },
      {
        kind: 'text',
        selector: '#result',
        expected: 'open:false;cancel:1;confirm:0;value:10:30'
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
        selector: '.wd-datetime-picker__action--confirm'
      },
      {
        kind: 'text',
        selector: '#result',
        expected: 'open:false;cancel:1;confirm:1;value:10:30'
      },
      { kind: 'screen-clear' }
    ]
  }
])

describe('DatetimePicker 草稿与异步确认', () => {
  captureAfterEach('datetime-picker-confirm')
  testCase('[datetime-picker.minute-draft] 原生分钟滚轮更新草稿取消回滚重开后确认字符串载荷', async () => {
    const page = await openFixture('datetime-picker')
    await steps(page, [{ kind: 'tap', selector: '#show' }, { kind: 'screen-occupied' }])
    await selectMinute31(page)
    await steps(page, [
      { kind: 'text', selector: '#draft', expected: 'draft:10:31' },
      { kind: 'text', selector: '#result', expected: 'open:true;cancel:0;confirm:0;value:10:30' },
      { kind: 'tap', selector: '.wd-datetime-picker__action--cancel' },
      { kind: 'text', selector: '#result', expected: 'open:false;cancel:1;confirm:0;value:10:30' },
      { kind: 'screen-clear' },
      { kind: 'tap', selector: '#show' },
      { kind: 'screen-occupied' }
    ])
    await selectMinute31(page)
    await steps(page, [
      { kind: 'text', selector: '#draft', expected: 'draft:10:31' },
      { kind: 'tap', selector: '.wd-datetime-picker__action--confirm' },
      { kind: 'text', selector: '#result', expected: 'open:false;cancel:1;confirm:1;value:10:31' },
      { kind: 'text', selector: '#payload', expected: 'confirm:string:10:31' },
      { kind: 'screen-clear' }
    ])
  })
  testCase('[datetime-picker.async-confirm] 异步重复确认去重拒绝恢复取消重开丢弃过期结果', async () => {
    const page = await openFixture('datetime-picker')
    await steps(page, [
      { kind: 'tap', selector: '#gate-mode' },
      { kind: 'tap', selector: '#show' },
      { kind: 'tap', selector: '.wd-datetime-picker__action--confirm' },
      { kind: 'tap', selector: '.wd-datetime-picker__action--confirm' },
      { kind: 'text', selector: '#gate', expected: 'calls:1;settled:1' },
      { kind: 'text', selector: '#result', expected: 'open:true;cancel:0;confirm:0;value:10:30' },
      { kind: 'tap', selector: '.wd-datetime-picker__action--confirm' },
      { kind: 'text', selector: '#result', expected: 'open:false;cancel:0;confirm:1;value:10:30' },
      { kind: 'text', selector: '#payload', expected: 'confirm:string:10:30' },
      { kind: 'screen-clear' },
      { kind: 'tap', selector: '#late-mode' },
      { kind: 'tap', selector: '#show' },
      { kind: 'tap', selector: '.wd-datetime-picker__action--confirm' },
      { kind: 'text', selector: '#gate', expected: 'calls:3;settled:2' },
      { kind: 'tap', selector: '.wd-datetime-picker__action--cancel' },
      { kind: 'screen-clear' },
      { kind: 'tap', selector: '#show' },
      { kind: 'text', selector: '#gate', expected: 'calls:3;settled:3' },
      { kind: 'text', selector: '#result', expected: 'open:true;cancel:1;confirm:1;value:10:30' },
      { kind: 'tap', selector: '.wd-datetime-picker__action--cancel' },
      { kind: 'screen-clear' }
    ])
  })
})
