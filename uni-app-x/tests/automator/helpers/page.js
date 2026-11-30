const fs = require('node:fs')
const path = require('node:path')
const outputRoot = path.resolve(__dirname, '../../../.automator')
const selectorMethods = new WeakMap()

function installDeepSelectors(scope) {
  if (selectorMethods.has(scope)) return scope
  selectorMethods.set(scope, { one: scope.$.bind(scope), all: scope.$$.bind(scope) })
  scope.$ = async (selector) => deepFindOne(scope, selector)
  scope.$$ = async (selector) => {
    const elements = await deepFindAll(scope, selector)
    elements.forEach(installDeepSelectors)
    return elements
  }
  return scope
}

async function deepFindOne(scope, selector, depth = 0) {
  installDeepSelectors(scope)
  try {
    const element = await selectorMethods.get(scope).one(selector)
    if (element) return installDeepSelectors(element)
  } catch {
    /* 组件作用域不匹配时继续遍历宿主 */
  }
  if (process.env.UNI_PLATFORM !== 'mp-weixin' || depth >= 8) return null
  let hosts = []
  try {
    hosts = await selectorMethods.get(scope).all('[u-i]')
  } catch {
    return null
  }
  for (const host of hosts) {
    const element = await deepFindOne(host, selector, depth + 1)
    if (element) return element
  }
  return null
}

async function deepFindAll(scope, selector, depth = 0) {
  installDeepSelectors(scope)
  const elements = []
  try {
    elements.push(...(await selectorMethods.get(scope).all(selector)))
  } catch {
    /* 组件作用域不匹配时继续遍历宿主 */
  }
  if (process.env.UNI_PLATFORM !== 'mp-weixin' || depth >= 8) return elements
  let hosts = []
  try {
    hosts = await selectorMethods.get(scope).all('[u-i]')
  } catch {
    return elements
  }
  for (const host of hosts) elements.push(...(await deepFindAll(host, selector, depth + 1)))
  return [...new Set(elements)]
}

async function waitForRuntime() {
  if (process.env.UNI_PLATFORM !== 'h5') return
  const deadline = Date.now() + 15000
  while (Date.now() < deadline) {
    try {
      const page = await program.currentPage()
      if (await page.$('#test-ready')) return
    } catch {
      /* 页面或路由尚未就绪 */
    }
    await new Promise((resolve) => setTimeout(resolve, 50))
  }
  throw new Error('H5 运行时未在 15 秒内完成页面与路由初始化')
}

async function openFixture(name) {
  await waitForRuntime()
  const page = await program.reLaunch(`/tests/automator/fixtures/${name}`)
  let active = page
  const expectedPath = `tests/automator/fixtures/${name}`
  for (let attempt = 1; attempt <= 20; attempt++) {
    const stack = await program.pageStack()
    active = stack[stack.length - 1] || (await program.currentPage())
    if (String(active.path || '').replace(/^\/+/, '') === expectedPath) {
      await new Promise((resolve) => setTimeout(resolve, process.env.UNI_PLATFORM === 'mp-weixin' ? 2000 : 250))
      fs.mkdirSync(outputRoot, { recursive: true })
      const info = await program.systemInfo()
      fs.writeFileSync(path.join(outputRoot, `runtime-${name}.json`), JSON.stringify(info, null, 2))
      return installDeepSelectors(active)
    }
    await new Promise((resolve) => setTimeout(resolve, 250))
  }
  throw new Error(`页面 ${name} 未进入夹具路由`)
}

async function textOf(page, selector) {
  const element = await page.$(selector)
  if (!element) throw new Error(`缺少可见反馈节点 ${selector}`)
  return element.text()
}

async function waitText(page, selector, text) {
  let actual
  try {
    await page.waitFor(async () => {
      actual = await textOf(page, selector)
      return actual === text
    })
  } catch (error) {
    throw new Error(`等待 ${selector} 失败，预期 ${JSON.stringify(text)}，最后读到 ${JSON.stringify(actual)}；${String(error)}`)
  }
  expect(await textOf(page, selector)).toBe(text)
}

// Vapor 查询渲染节点；其他平台可能保留自定义组件边界。
async function button(page, wrapper) {
  const container = await page.$(wrapper)
  if (!container) throw new Error(`缺少按钮容器 ${wrapper}`)
  const host = await page.$(`${wrapper} [u-i]`)
  if (host) {
    const scopedNative = (await host.$('.wd-button__native')) || (await host.$('button'))
    if (scopedNative) return scopedNative
    return host
  }
  const direct = await page.$(`${wrapper}-button`)
  if (direct) return direct
  const native = await container.$('.wd-button__native')
  if (native) return native
  const component = await container.$('wd-button')
  if (component) return component.$('.wd-button__native')
  return container
}

async function tapButton(page, wrapper) {
  const target = await button(page, wrapper)
  await target.tap()
}

function captureAfterEach(name) {
  afterEach(async () => {
    const directory = path.join(outputRoot, 'screenshots')
    fs.mkdirSync(directory, { recursive: true })
    const file = `${name}-${Date.now()}.png`
    const testName = expect.getState().currentTestName
    try {
      // 页面截图与 device.screenshot 能力不同；失败留日志，不掩盖原始断言。
      await program.screenshot({ path: path.join(directory, file) })
      fs.appendFileSync(path.join(directory, 'index.jsonl'), `${JSON.stringify({ testName, file })}\n`)
    } catch (error) {
      fs.appendFileSync(path.join(directory, 'errors.log'), `${testName}: ${String(error)}\n`)
    }
  })
}

// 按不可变选择集注册测试；未选择的场景不注册为 Jest skip。
function isSelectedCase(id) {
  const file = path.join(outputRoot, 'selection.json')
  const selection = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : null
  return !selection || selection.scenarios.some((entry) => entry.id === id)
}

function testCase(title, run) {
  const id = title.match(/\[([a-z][a-z0-9.-]+)\]/)?.[1]
  if (!id) throw new Error(`用例缺少稳定 ID: ${title}`)
  if (isSelectedCase(id)) test(title, run)
}

module.exports = { testCase, isSelectedCase, openFixture, textOf, waitText, button, tapButton, captureAfterEach }
