const { defineCases } = require('./helpers/assertions')
const { testCase, openFixture, waitText, captureAfterEach } = require('./helpers/page')
const { steps } = require('./helpers/assertions')
const fs = require('node:fs')
const path = require('node:path')
const { execFileSync } = require('node:child_process')
defineCases('video-preview', [
  {
    id: 'video-preview.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'tap',
        selector: '#show'
      },
      { kind: 'text', selector: '#opened', expected: 'opened:true' },
      { kind: 'laidOut', selector: '.wd-video-preview__close', expected: true },
      {
        kind: 'tap',
        selector: '.wd-video-preview__close'
      },
      {
        kind: 'text',
        selector: '#result',
        expected: 'closed:1'
      }
    ]
  },
  {
    id: 'video-preview.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'tap',
        selector: '#show'
      },
      { kind: 'text', selector: '#opened', expected: 'opened:true' },
      { kind: 'laidOut', selector: '.wd-video-preview__close', expected: true },
      {
        kind: 'tap',
        selector: '.wd-video-preview__close'
      },
      {
        kind: 'text',
        selector: '#result',
        expected: 'closed:1'
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'tap',
        selector: '#show'
      },
      { kind: 'text', selector: '#opened', expected: 'opened:true' },
      { kind: 'laidOut', selector: '.wd-video-preview__close', expected: true },
      {
        kind: 'tap',
        selector: '.wd-video-preview__close'
      },
      {
        kind: 'text',
        selector: '#result',
        expected: 'closed:2'
      }
    ]
  },
  {
    id: 'video-preview.error',
    title: '设备播放不可达资源后上报真实播放器错误',
    steps: [
      { kind: 'tap', selector: '#invalid' },
      { kind: 'count', selector: '.wd-video-preview__player', expected: 1 },
      { kind: 'deviceTapCenter' },
      { kind: 'text', selector: '#errors', expected: 'errors:1', timeout: 15000 }
    ]
  },
  {
    id: 'video-preview.request-close',
    title: '关闭监听器与独立请求回调各触发一次',
    steps: [
      {
        kind: 'tap',
        selector: '#request'
      },
      { kind: 'text', selector: '#opened', expected: 'opened:true' },
      { kind: 'laidOut', selector: '.wd-video-preview__close', expected: true },
      {
        kind: 'tap',
        selector: '.wd-video-preview__close'
      },
      {
        kind: 'text',
        selector: '#result',
        expected: 'closed:1'
      },
      {
        kind: 'text',
        selector: '#callbacks',
        expected: 'callbacks:1'
      },
      {
        kind: 'tap',
        selector: '#show'
      },
      { kind: 'text', selector: '#opened', expected: 'opened:true' },
      { kind: 'laidOut', selector: '.wd-video-preview__close', expected: true },
      {
        kind: 'tap',
        selector: '.wd-video-preview__close'
      },
      {
        kind: 'text',
        selector: '#result',
        expected: 'closed:2'
      },
      {
        kind: 'text',
        selector: '#callbacks',
        expected: 'callbacks:1'
      }
    ]
  },
  {
    id: 'video-preview.same-close',
    title: '共用函数的监听器和请求回调仅触发一次',
    steps: [
      {
        kind: 'tap',
        selector: '#same'
      },
      { kind: 'text', selector: '#opened', expected: 'opened:true' },
      { kind: 'laidOut', selector: '.wd-video-preview__close', expected: true },
      {
        kind: 'tap',
        selector: '.wd-video-preview__close'
      },
      {
        kind: 'text',
        selector: '#result',
        expected: 'closed:1'
      },
      {
        kind: 'text',
        selector: '#callbacks',
        expected: 'callbacks:0'
      },
      {
        kind: 'tap',
        selector: '#show'
      },
      { kind: 'text', selector: '#opened', expected: 'opened:true' },
      { kind: 'laidOut', selector: '.wd-video-preview__close', expected: true },
      {
        kind: 'tap',
        selector: '.wd-video-preview__close'
      },
      {
        kind: 'text',
        selector: '#result',
        expected: 'closed:2'
      },
      {
        kind: 'text',
        selector: '#callbacks',
        expected: 'callbacks:0'
      }
    ]
  }
])

describe('VideoPreview 本地成功播放', () => {
  captureAfterEach('video-playback')
  testCase('[video-preview.playback] 固定本地视频实际播放并依次显示红绿蓝帧', async () => {
    const page = await openFixture('video-preview')
    await steps(page, [
      { kind: 'tap', selector: '#valid' },
      { kind: 'text', selector: '#opened', expected: 'opened:true' },
      { kind: 'laidOut', selector: '.wd-video-preview__player', expected: true }
    ])
    const info = await program.systemInfo()
    if (['web', 'h5'].includes(String(info.uniPlatform).toLowerCase())) {
      await page.callMethod('activateVideoControl')
    } else await steps(page, [{ kind: 'deviceTapCenter' }])
    const directory = path.resolve(__dirname, '../../.automator/screenshots')
    fs.mkdirSync(directory, { recursive: true })
    for (const name of ['red', 'green', 'blue']) {
      const deadline = Date.now() + 8000
      let matched = false
      while (Date.now() < deadline) {
        const file = path.join(directory, `video-frame-${name}-${Date.now()}.png`)
        await program.screenshot({ path: file })
        const result = JSON.parse(
          execFileSync('python3', [path.join(__dirname, 'helpers/video-frame.py')], { input: fs.readFileSync(file), timeout: 5000 }).toString()
        )
        console.log('video frame', JSON.stringify({ file: path.basename(file), expected: name, ...result }))
        if (result.counts[name] > 500) {
          matched = true
          break
        }
        await page.waitFor(100)
      }
      expect(matched).toBe(true)
    }
    await steps(page, [
      { kind: 'text', selector: '#errors', expected: 'errors:0' },
      { kind: 'tap', selector: '.wd-video-preview__close' }
    ])
    await waitText(page, '#result', 'closed:1')
  })
})
