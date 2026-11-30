const { defineCases, steps } = require('./helpers/assertions')
const { testCase, openFixture, captureAfterEach } = require('./helpers/page')
const fs = require('node:fs')
const path = require('node:path')
const http = require('node:http')
const crypto = require('node:crypto')
const { spawn } = require('node:child_process')

function receipts() {
  return new Promise((resolve, reject) => {
    const request = http.get('http://127.0.0.1:18763/receipts', (response) => {
      const chunks = []
      response.on('data', (chunk) => chunks.push(chunk))
      response.on('end', () => {
        try {
          resolve(JSON.parse(Buffer.concat(chunks).toString()))
        } catch (error) {
          reject(error)
        }
      })
    })
    request.on('error', reject)
    request.setTimeout(1500, () => request.destroy(new Error('Upload evidence request timed out')))
  })
}

async function waitReceipts(accepts) {
  const deadline = Date.now() + 6000
  let observed
  while (Date.now() < deadline) {
    observed = await receipts()
    if (accepts(observed)) {
      console.log('upload server receipts', JSON.stringify(observed))
      return observed
    }
    await new Promise((resolve) => setTimeout(resolve, 100))
  }
  throw new Error(`Upload server receipt mismatch: ${JSON.stringify(observed)}`)
}
defineCases('upload', [
  {
    id: 'upload.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'count',
        selector: '.wd-upload__picture',
        expected: 1
      },
      {
        kind: 'count',
        selector: '.wd-upload__close',
        expected: 0
      },
      {
        kind: 'count',
        selector: '.wd-upload__evoke',
        expected: 0
      }
    ]
  },
  {
    id: 'upload.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'count',
        selector: '.wd-upload__picture',
        expected: 1
      },
      {
        kind: 'count',
        selector: '.wd-upload__close',
        expected: 0
      },
      {
        kind: 'count',
        selector: '.wd-upload__evoke',
        expected: 0
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'count',
        selector: '.wd-upload__close',
        expected: 1
      },
      {
        kind: 'tap',
        selector: '.wd-upload__close'
      },
      {
        kind: 'text',
        selector: '#result',
        expected: 'files:0;removed:1'
      },
      {
        kind: 'count',
        selector: '.wd-upload__evoke',
        expected: 1
      }
    ]
  }
])

describe('Upload 真实网络重试与中断', () => {
  let server
  beforeAll(async () => {
    const directory = path.resolve(__dirname, '../../.automator/upload-network')
    fs.mkdirSync(directory, { recursive: true })
    const log = fs.openSync(path.join(directory, 'server.log'), 'w')
    server = spawn(process.execPath, [path.join(__dirname, 'helpers/upload-network-server.js'), directory], { stdio: ['ignore', 'pipe', 'pipe'] })
    server.once('exit', () => fs.closeSync(log))
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Upload evidence server not ready')), 6000)
      server.on('error', (error) => {
        clearTimeout(timer)
        reject(error)
      })
      server.on('exit', (code) => {
        clearTimeout(timer)
        reject(new Error(`Upload evidence server exited ${code}`))
      })
      server.stdout.on('data', (bytes) => {
        fs.writeSync(log, bytes)
        if (bytes.toString().includes('"ready":true')) {
          clearTimeout(timer)
          resolve()
        }
      })
      server.stderr.on('data', (bytes) => fs.writeSync(log, bytes))
    })
  })
  afterAll(async () => {
    if (!server || server.exitCode !== null) return
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Upload evidence server did not close')), 3000)
      server.once('exit', () => {
        clearTimeout(timer)
        resolve()
      })
      server.kill('SIGTERM')
    })
  })
  captureAfterEach('upload-network')

  testCase('[upload.network-retry] 禁用阻止提交HTTP500失败后点击遮罩重试真实文件并拦截删除', async () => {
    const page = await openFixture('upload')
    await steps(page, [
      { kind: 'tap', selector: '#retry-mode' },
      { kind: 'text', selector: '#transfer-ready', expected: 'ready:retry' },
      { kind: 'text', selector: '#native-file-state', expected: 'pending' },
      { kind: 'tap', selector: '#change' },
      { kind: 'tap', selector: '#submit' },
      { kind: 'settle', ms: 200 }
    ])
    expect((await receipts()).filter((entry) => entry.caseId === 'retry')).toHaveLength(0)
    await steps(page, [
      { kind: 'text', selector: '#native-file-state', expected: 'pending' },
      { kind: 'tap', selector: '#change' },
      { kind: 'tap', selector: '#submit' },
      { kind: 'text', selector: '#native-file-state', expected: 'fail' },
      { kind: 'text', selector: '#transfer-events', expected: 'success:0;fail:1;removed:0' },
      { kind: 'tap', selector: '.wd-upload__mask' },
      { kind: 'text', selector: '#native-file-state', expected: 'success' },
      { kind: 'text', selector: '#transfer-events', expected: 'success:1;fail:1;removed:0' }
    ])
    expect(Number(await (await page.$('#transfer-progress')).text())).toBeGreaterThan(0)
    const evidence = (await waitReceipts((entries) => entries.filter((entry) => entry.caseId === 'retry').length === 2)).filter(
      (entry) => entry.caseId === 'retry'
    )
    const expectedHash = crypto
      .createHash('sha256')
      .update(fs.readFileSync(path.resolve(__dirname, '../../pages/qr-code/black-mao-square.png')))
      .digest('hex')
    expect(evidence.map((entry) => entry.status)).toEqual([500, 200])
    expect(evidence.every((entry) => entry.sha256 === expectedHash && entry.size === 160044)).toBe(true)
    await steps(page, [
      { kind: 'tap', selector: '#removal' },
      { kind: 'tap', selector: '.wd-upload__close' },
      { kind: 'settle', ms: 100 },
      { kind: 'text', selector: '#transfer-events', expected: 'success:1;fail:1;removed:0' },
      { kind: 'count', selector: '.wd-upload__picture', expected: 1 },
      { kind: 'tap', selector: '#removal' },
      { kind: 'tap', selector: '.wd-upload__close' },
      { kind: 'text', selector: '#transfer-events', expected: 'success:1;fail:1;removed:1' },
      { kind: 'count', selector: '.wd-upload__picture', expected: 0 }
    ])
  })

  testCase('[upload.network-abort] 实际请求到达服务后abort回pending旧响应不回写且可重新提交', async () => {
    const page = await openFixture('upload')
    await steps(page, [
      { kind: 'tap', selector: '#abort-mode' },
      { kind: 'text', selector: '#transfer-ready', expected: 'ready:abort' },
      { kind: 'tap', selector: '#submit' },
      { kind: 'tap', selector: '#submit' },
      { kind: 'text', selector: '#native-file-state', expected: 'loading' }
    ])
    await waitReceipts((entries) => entries.some((entry) => entry.caseId === 'abort' && entry.held))
    await steps(page, [
      { kind: 'tap', selector: '#abort' },
      { kind: 'text', selector: '#native-file-state', expected: 'pending' },
      { kind: 'tap', selector: '#release' },
      { kind: 'text', selector: '#release-state', expected: 'released' },
      { kind: 'settle', ms: 200 },
      { kind: 'text', selector: '#transfer-events', expected: 'success:0;fail:0;removed:0' },
      { kind: 'text', selector: '#native-file-state', expected: 'pending' },
      { kind: 'tap', selector: '#resume' },
      { kind: 'tap', selector: '#submit' },
      { kind: 'text', selector: '#native-file-state', expected: 'success' },
      { kind: 'text', selector: '#transfer-events', expected: 'success:1;fail:0;removed:0' }
    ])
    const evidence = (await waitReceipts((entries) => entries.filter((entry) => entry.caseId === 'abort').length === 2)).filter(
      (entry) => entry.caseId === 'abort'
    )
    expect(evidence.map((entry) => entry.route)).toEqual(['/hold', '/upload'])
    expect(evidence[0].released).toBe(true)
    expect(evidence[0].responseClosed).toBe(true)
    expect(evidence[0].sha256).toBe(evidence[1].sha256)
    expect(evidence[1].size).toBe(160044)
  })
})
