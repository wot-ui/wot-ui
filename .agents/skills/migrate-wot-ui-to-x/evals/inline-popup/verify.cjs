const assert = require('node:assert/strict')
const crypto = require('node:crypto')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const vm = require('node:vm')
const { createRequire } = require('node:module')

const fixture = path.join(__dirname, 'project')
const page = 'pages/orders/index.uvue'
const allowed = new Set([page, 'pages.json'])
const options = new Map()
for (let i = 2; i < process.argv.length; i++) {
  const key = process.argv[i]
  assert.ok(['--self-test', '--project', '--deps', '--target-module'].includes(key) && !options.has(key), 'Unknown or duplicate option: ' + key)
  if (key === '--self-test') options.set(key, true)
  else {
    const value = process.argv[++i]
    assert.ok(value && !value.startsWith('--'), 'Missing value for ' + key)
    options.set(key, path.resolve(value))
  }
}
assert.ok(options.has('--deps') && options.has('--target-module') && (options.has('--self-test') !== options.has('--project')), 'Use --deps PATH --target-module PATH with either --self-test or --project PATH')
const moduleRoot = options.get('--target-module')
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
const sourceHashes = {}
function readSource(file) {
  const source = fs.readFileSync(file, 'utf8')
  sourceHashes[path.relative(moduleRoot, file)] = crypto.createHash('sha256').update(source).digest('hex')
  return source
}
function resolveTs(base) {
  const file = [base, base + '.ts', path.join(base, 'index.ts')].find(name => fs.existsSync(name) && fs.statSync(name).isFile())
  assert.ok(file, 'Target TypeScript source resolves: ' + base)
  return file
}
function transpile(source, filename) {
  return ts.transpileModule(source, { fileName: filename, compilerOptions: {
    target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS
  } }).outputText
}
function readonlyFiles(root, prefix = '') {
  const result = {}
  for (const entry of fs.readdirSync(path.join(root, prefix), { withFileTypes: true })) {
    const name = path.posix.join(prefix, entry.name)
    if (entry.isDirectory()) Object.assign(result, readonlyFiles(root, name))
    else {
      assert.ok(entry.isFile(), 'Fixture only supports regular files')
      if (!allowed.has(name)) result[name] = fs.readFileSync(path.join(root, name), 'utf8')
    }
  }
  return result
}

async function verify(project) {
  assert.deepEqual(readonlyFiles(project), readonlyFiles(fixture), 'Read-only fixture files remain unchanged')
  const calls = { requests: [], lifecycle: {}, warnings: [] }
  const cache = new Map()
  function loadTs(file) {
    file = resolveTs(file)
    if (cache.has(file)) return cache.get(file).exports
    const module = { exports: {} }
    cache.set(file, module)
    vm.runInNewContext(transpile(readSource(file), file), {
      module, exports: module.exports, setTimeout, clearTimeout,
      console: { ...console, warn: (...args) => calls.warnings.push(args.join(' ')) },
      require: id => {
        if (id === 'vue') return vue
        assert.ok(id.startsWith('.'), 'Unsupported target dependency in this adapter: ' + id)
        return loadTs(path.resolve(path.dirname(file), id))
      }
    }, { filename: file })
    return module.exports
  }
  // Resolve the public exports from this target package, rather than inventing a root API.
  const entry = resolveTs(path.join(moduleRoot, 'index'))
  const ast = ts.createSourceFile(entry, readSource(entry), ts.ScriptTarget.Latest, true)
  function publicApi(name) {
    for (const node of ast.statements) {
      if (!ts.isExportDeclaration(node) || node.isTypeOnly || !node.moduleSpecifier || !node.exportClause || !ts.isNamedExports(node.exportClause)) continue
      const symbol = node.exportClause.elements.find(item => !item.isTypeOnly && item.name.text === name)
      if (symbol) return loadTs(path.resolve(moduleRoot, node.moduleSpecifier.text))[symbol.propertyName?.text || name]
    }
    throw new Error('Target package does not expose required API: ' + name)
  }
  const providePageScrollLock = publicApi('providePageScrollLock')
  const useToast = publicApi('useToast')
  const scroll = loadTs(path.join(moduleRoot, 'composables/use-page-scroll-lock'))
  const toast = loadTs(path.join(moduleRoot, 'components/wd-toast/index'))
  const Provider = vue.defineComponent({ props: ['theme', 'themeVars'], setup: (_, { slots }) => () => vue.h('div', slots.default?.()) })
  const Scroll = vue.defineComponent({
    props: { direction: { default: 'vertical' }, scrollY: { default: undefined } },
    setup: (props, { slots }) => () => vue.h('div', { 'data-scroll-enabled': props.direction !== 'none' && props.scrollY !== false ? 'yes' : 'no' }, slots.default?.())
  })
  const Input = vue.defineComponent({
    props: loadTs(path.join(moduleRoot, 'components/wd-input/types')).inputProps,
    inheritAttrs: false, emits: ['update:modelValue'],
    setup: (props, { emit }) => () => vue.h('input', { value: props.modelValue, onInput: e => emit('update:modelValue', e.target.value) })
  })
  const FormItem = vue.defineComponent({
    props: loadTs(path.join(moduleRoot, 'components/wd-form-item/types')).formItemProps,
    setup: (props, { slots }) => () => vue.h('label', [vue.h('span', props.title), slots.default?.()])
  })
  const Button = vue.defineComponent({
    props: ['text'], emits: ['click'],
    setup: (props, { emit }) => () => vue.h('button', { onClick: event => emit('click', event) }, props.text)
  })
  const Popup = vue.defineComponent({
    props: { modelValue: Boolean, lockScroll: { type: Boolean, default: true }, rootPortal: Boolean }, emits: ['update:modelValue'],
    setup(props, { slots }) {
      scroll.usePageScrollLock(() => props.modelValue && props.lockScroll)
      return () => props.modelValue ? vue.h('aside', slots.default?.()) : null
    }
  })
  const Toast = vue.defineComponent({ setup() {
    const controller = toast.injectToastChannel()?.get('')
    assert.ok(controller, 'Toast consumer is paired with the actual target controller')
    return () => vue.h('output', controller.state.value.show ? controller.state.value.request?.options.msg : '')
  } })
  const components = { 'wd-config-provider': Provider, 'scroll-view': Scroll, 'wd-input': Input, 'wd-form-item': FormItem, 'wd-button': Button, 'wd-popup': Popup, 'wd-toast': Toast }
  const config = JSON.parse(fs.readFileSync(path.join(project, 'pages.json'), 'utf8'))
  assert.deepEqual(config.pages.map(item => item.path), ['pages/orders/index'], 'Original order route is preserved')
  const file = path.join(project, page)
  const { descriptor, errors } = parse(fs.readFileSync(file, 'utf8'), { filename: file })
  assert.deepEqual(errors, [], 'SFC parses')
  const compiled = compileScript(descriptor, { id: 'inline-popup-eval', inlineTemplate: true,
    templateOptions: { compilerOptions: { isCustomElement: tag => ['view', 'text'].includes(tag) } } })
  const imports = [...compiled.content.matchAll(/import\s+\w+\s+from\s+['"]([^'"]+\.vue)['"]/g)].map(match => match[1])
  for (const tag of new Set([...descriptor.template.content.matchAll(/<(wd-[a-z-]+)/g)].map(match => match[1]))) {
    assert.ok(components[tag], 'Known component in this fixture: ' + tag)
    const explicit = imports.find(id => id.endsWith('/' + tag + '.vue'))
    const rules = Object.entries(config.easycom?.custom || {}).filter(([pattern]) => new RegExp(pattern).test(tag))
    assert.ok(explicit || rules.length === 1, 'Component has one easycom provider: ' + tag)
    const specifier = explicit || tag.replace(new RegExp(rules[0][0]), rules[0][1])
    assert.ok(specifier.startsWith('@/uni_modules/wot-ui-x/'), 'Component resolves target source: ' + tag)
    assert.ok(fs.existsSync(path.join(moduleRoot, specifier.slice('@/uni_modules/wot-ui-x/'.length))), 'Target component file exists: ' + tag)
  }
  const lifecycle = Object.fromEntries(['onHide', 'onShow', 'onUnload'].map(name => [name, callback => (calls.lifecycle[name] ??= []).push(callback)]))
  const module = { exports: {} }
  vm.runInNewContext(transpile(compiled.content, file), { module, exports: module.exports,
    uni: { request: options => calls.requests.push(options) },
    require: id => {
      if (id === 'vue') return vue
      if (id === '@dcloudio/uni-app') return lifecycle
      assert.ok(/^@\/uni_modules\/wot-ui-x(?:\/|$)/.test(id), 'Page runtime import uses the target package: ' + id)
      if (id.endsWith('.vue')) return { default: components[path.basename(id, '.vue')] }
      if (id === '@/uni_modules/wot-ui-x') return { providePageScrollLock, useToast }
      return loadTs(path.join(moduleRoot, id.slice('@/uni_modules/wot-ui-x/'.length)))
    }
  }, { filename: file })
  const wrapper = mount(module.exports.default, { global: { components } })
  const enabled = () => wrapper.get('[data-scroll-enabled]').attributes('data-scroll-enabled')
  const fire = async name => { for (const callback of calls.lifecycle[name] || []) callback(); await vue.nextTick() }
  try {
    assert.equal(enabled(), 'yes', 'Initial scroll is enabled')
    assert.equal(wrapper.findComponent(Provider).props('theme'), 'light', 'Initial theme is preserved')
    assert.equal(wrapper.findComponent(Provider).props('themeVars')?.buttonPrimaryBg, '#0f766e', 'Brand color reaches the public theme input')
    assert.equal(wrapper.findComponent(Provider).props('themeVars')?.inputInnerFontSize, '18px', 'Input font size reaches the public inner-text token')
    assert.ok(wrapper.text().includes('收货人'), 'Recipient title is rendered before validation feedback')
    const toggle = wrapper.findAll('button').find(button => button.text() === '切换主题')
    assert.ok(toggle, 'Original theme control is preserved')
    await toggle.trigger('click')
    assert.equal(wrapper.findComponent(Provider).props('theme'), 'dark', 'Theme toggle reaches Provider')
    await toggle.trigger('click')
    assert.equal(wrapper.findComponent(Provider).props('theme'), 'light', 'Theme can be restored')
    await wrapper.findComponent(Button).trigger('click')
    assert.equal(calls.requests.length, 0, 'Required-field validation prevents request')
    assert.equal(wrapper.get('output').text(), '请输入收货人', 'Actual Toast channel receives validation feedback')
    await wrapper.get('input').setValue('测试收货人')
    await wrapper.findComponent(Button).trigger('click')
    assert.equal(calls.requests.length, 1, 'Valid submission sends one request')
    const request = calls.requests[0]
    assert.equal(request.url, '/api/orders', 'Request URL is preserved')
    assert.equal(request.method, 'POST', 'Request method is preserved')
    assert.deepEqual(JSON.parse(JSON.stringify(request.data)), { recipient: '测试收货人' }, 'POST payload is preserved')
    request.success()
    await vue.nextTick()
    assert.ok(wrapper.get('aside').text().includes('订单已创建'), 'Success feedback is preserved')
    assert.equal(wrapper.findComponent(Popup).props('rootPortal'), false, 'Popup remains inline')
    assert.equal(enabled(), 'no', 'Open popup disables the bound scroll container')
    await fire('onHide')
    assert.equal(enabled(), 'yes', 'Page hide releases the scroll effect')
    await fire('onShow')
    assert.equal(enabled(), 'no', 'Page show restores the active popup lock')
    wrapper.findComponent(Popup).vm.$emit('update:modelValue', false)
    await vue.nextTick()
    assert.equal(enabled(), 'yes', 'Closing popup releases the scroll lock')
    request.success()
    await vue.nextTick()
    await fire('onUnload')
    assert.equal(enabled(), 'yes', 'Page unload disposes the scroll lock')
    await fire('onShow')
    assert.equal(enabled(), 'yes', 'Disposed page cannot reactivate a lock')
    assert.deepEqual(calls.warnings, [], 'Target logic emits no missing-provider warning')
  } finally { wrapper.unmount() }
  const rebuilt = mount(module.exports.default, { global: { components } })
  try { assert.equal(rebuilt.get('[data-scroll-enabled]').attributes('data-scroll-enabled'), 'yes', 'Recreated page has no residual lock') }
  finally { rebuilt.unmount() }
  return ['validation-and-real-toast-channel', 'POST-payload', 'public-theme-and-style-inputs', 'inline-popup', 'bound-scroll-lock', 'hide-show-unload', 'page-recreation', 'source-resolution-and-scope']
}

async function main() {
  let checks
  if (options.has('--self-test')) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'inline-popup-eval-'))
    try {
      const candidate = path.join(tmp, 'candidate')
      fs.cpSync(fixture, candidate, { recursive: true })
      fs.copyFileSync(path.join(__dirname, 'controls/index.uvue'), path.join(candidate, page))
      const configFile = path.join(candidate, 'pages.json')
      fs.writeFileSync(configFile, fs.readFileSync(configFile, 'utf8').replaceAll('/wot-ui/', '/wot-ui-x/'))
      checks = await verify(candidate)
      const controls = [
        ['payload', page, text => text.replace('recipient: name.value', 'customer: name.value'), /POST payload/],
        ['lock-binding', page, text => text.replace(':direction="locked ? \'none\' : \'vertical\'"', 'direction="vertical"'), /Open popup disables/],
        ['lifecycle', page, text => text.replace('onHide(() => pageScroll.setActive(false))', ''), /Page hide releases/],
        ['root-only-font', page, text => text.replace(', inputInnerFontSize: \'18px\'', '').replace('<wd-input v-model="name" />', '<wd-input v-model="name" custom-style="font-size:18px;" />'), /public inner-text token/],
        ['inert-label', page, text => text.replace('<wd-form-item title="收货人">', '').replace('</wd-form-item>', '').replace('<wd-input v-model="name" />', '<wd-input v-model="name" label="收货人" />'), /Recipient title is rendered/],
        ['resolver', 'pages.json', text => text.replaceAll('/wot-ui-x/', '/wot-ui/'), /resolves target source/]
      ]
      for (const [name, relative, mutate, expected] of controls) {
        const broken = path.join(tmp, name)
        fs.cpSync(candidate, broken, { recursive: true })
        const file = path.join(broken, relative)
        fs.writeFileSync(file, mutate(fs.readFileSync(file, 'utf8')))
        await assert.rejects(() => verify(broken), error => error.code === 'ERR_ASSERTION' && expected.test(error.message), 'Negative control is rejected: ' + name)
        checks.push('rejected-' + name)
      }
    } finally { fs.rmSync(tmp, { recursive: true, force: true }) }
  } else checks = await verify(options.get('--project'))
  const metadata = JSON.parse(readSource(path.join(moduleRoot, 'package.json')))
  console.log(JSON.stringify({ result: 'passed', checks, target: { name: metadata.name, version: metadata.version, sourceHashes },
    evidence: 'Actual target scroll-lock/Toast logic with Vue/jsdom component adapters', nativeValidated: false }, null, 2))
}
main().catch(error => { console.error(error.stack); process.exitCode = 1 }).finally(() => dom.window.close())
