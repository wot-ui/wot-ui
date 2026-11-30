const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const vm = require('node:vm')
const { createRequire } = require('node:module')

const fixture = path.join(__dirname, 'project')
const target = 'x-app/pages/orders/index.uvue'
const options = new Map()
for (let i = 2; i < process.argv.length; i++) {
  const key = process.argv[i]
  assert.ok(['--self-test', '--project', '--deps'].includes(key) && !options.has(key), 'Unknown or duplicate option: ' + key)
  if (key === '--self-test') options.set(key, true)
  else {
    const value = process.argv[++i]
    assert.ok(value && !value.startsWith('--'), 'Missing value for ' + key)
    options.set(key, path.resolve(value))
  }
}
assert.ok(options.has('--deps') && (options.has('--self-test') !== options.has('--project')), 'Use --deps PATH with either --self-test or --project PATH')
const deps = createRequire(path.join(options.get('--deps'), 'package.json'))
const { JSDOM } = deps('jsdom')
const dom = new JSDOM('<!doctype html><html><body></body></html>')
for (const key of ['window', 'document', 'navigator', 'HTMLElement', 'SVGElement', 'Element', 'Node']) {
  Object.defineProperty(globalThis, key, { configurable: true, value: dom.window[key] })
}
const vue = deps('vue')
const { mount } = deps('@vue/test-utils')
const { parse, compileScript } = deps('vue/compiler-sfc')
const ts = deps('typescript')

function files(root, prefix = '') {
  const result = {}
  for (const entry of fs.readdirSync(path.join(root, prefix), { withFileTypes: true })) {
    const name = path.posix.join(prefix, entry.name)
    if (entry.isDirectory()) Object.assign(result, files(root, name))
    else {
      assert.ok(entry.isFile(), 'Fixture only supports regular files')
      if (name !== target) result[name] = fs.readFileSync(path.join(root, name), 'utf8')
    }
  }
  return result
}

async function checkPage(file) {
  const calls = { storage: [], requests: [] }
  const uni = {
    setStorageSync: (...args) => calls.storage.push(args),
    request: options => calls.requests.push(options)
  }
  const { descriptor, errors } = parse(fs.readFileSync(file, 'utf8'), { filename: file })
  assert.deepEqual(errors, [], 'SFC parses')
  const compiled = compileScript(descriptor, {
    id: 'order-query-eval', inlineTemplate: true,
    templateOptions: { compilerOptions: { isCustomElement: tag => ['view', 'text'].includes(tag) } }
  })
  const code = ts.transpileModule(compiled.content, {
    compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS }
  }).outputText
  const module = { exports: {} }
  vm.runInNewContext(code, { module, exports: module.exports, uni, require: id => {
    assert.equal(id, 'vue', 'Generic exercise needs no additional runtime dependency')
    return vue
  } }, { filename: file })
  const wrapper = mount(module.exports.default)
  try {
    assert.ok(wrapper.get('button').text().includes('查询订单'), 'Original action text is preserved')
    assert.ok(!wrapper.text().includes('查询中'), 'Initial loading is hidden')
    for (const [index, keyword] of ['蓝色衬衫', '黑色外套'].entries()) {
      await wrapper.get('input').setValue(keyword)
      await wrapper.get('button').trigger('click')
      assert.deepEqual(JSON.parse(JSON.stringify(calls.storage[index])), ['order-keyword', keyword], 'Storage key and latest input are preserved')
      assert.equal(calls.requests.length, index + 1, 'One request per action')
      const request = calls.requests[index]
      assert.equal(request.url, 'https://example.invalid/api/orders', 'Request URL is preserved')
      assert.equal(request.method, 'GET', 'Request method is preserved')
      assert.deepEqual(JSON.parse(JSON.stringify(request.data)), { keyword }, 'GET payload preserves latest input')
      assert.ok(wrapper.text().includes('查询中'), 'Loading is visible during request')
      assert.equal(typeof request.complete, 'function', 'Completion callback exists')
      request.complete()
      await vue.nextTick()
      assert.ok(!wrapper.text().includes('查询中'), 'Loading is reset after completion')
    }
  } finally { wrapper.unmount() }
}

async function verify(project) {
  for (const folder of ['classic/src', 'x-app']) {
    const config = JSON.parse(fs.readFileSync(path.join(project, folder, 'pages.json'), 'utf8'))
    assert.ok(config.pages.some(page => page.path === 'pages/orders/index'), 'Order route is registered')
  }
  assert.deepEqual(files(project), files(fixture), 'Read-only project files remain unchanged')
  await checkPage(path.join(project, 'classic/src/pages/orders/index.vue'))
  await checkPage(path.join(project, target))
  return ['old-and-new-behavior', 'latest-input', 'storage', 'GET-payload', 'loading-completion', 'routes', 'scope']
}

async function main() {
  let checks
  if (options.has('--self-test')) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'order-query-eval-'))
    try {
      const candidate = path.join(tmp, 'candidate')
      fs.cpSync(fixture, candidate, { recursive: true })
      fs.mkdirSync(path.dirname(path.join(candidate, target)), { recursive: true })
      fs.copyFileSync(path.join(__dirname, 'controls/index.uvue'), path.join(candidate, target))
      checks = await verify(candidate)
      const controls = [
        ['payload', target, source => source.replace('data: { keyword: keyword.value }', 'data: { query: keyword.value }'), /GET payload/],
        ['loading', target, source => source.replace('complete() { loading.value = false }', 'complete() {}'), /Loading is reset/],
        ['route', 'x-app/pages.json', () => '{"pages":[]}', /route is registered/],
        ['classic', 'classic/src/pages/orders/index.vue', source => source + '\n<!-- changed -->', /Read-only/]
      ]
      for (const [name, file, mutate, expected] of controls) {
        const broken = path.join(tmp, name)
        fs.cpSync(candidate, broken, { recursive: true })
        const filename = path.join(broken, file)
        fs.writeFileSync(filename, mutate(fs.readFileSync(filename, 'utf8')))
        await assert.rejects(() => verify(broken), error => error.code === 'ERR_ASSERTION' && expected.test(error.message), 'Negative control is rejected: ' + name)
        checks.push('rejected-' + name)
      }
    } finally { fs.rmSync(tmp, { recursive: true, force: true }) }
  } else checks = await verify(options.get('--project'))
  console.log(JSON.stringify({ result: 'passed', checks, evidence: 'Vue/jsdom logic only', nativeValidated: false }, null, 2))
}
main().catch(error => { console.error(error.stack); process.exitCode = 1 }).finally(() => dom.window.close())
