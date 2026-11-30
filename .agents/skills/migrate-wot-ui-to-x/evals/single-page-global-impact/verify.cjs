const assert = require('node:assert/strict')
const crypto = require('node:crypto')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')

const fixture = path.join(__dirname, 'project')
const orders = 'pages/orders/index'
const inventory = 'pages/inventory/index'

function snapshot(directory, prefix = '') {
  const result = {}
  for (const entry of fs.readdirSync(path.join(directory, prefix), { withFileTypes: true })) {
    const relative = path.join(prefix, entry.name)
    if (entry.isDirectory()) Object.assign(result, snapshot(directory, relative))
    else if (entry.isFile()) result[relative] = crypto.createHash('sha256').update(fs.readFileSync(path.join(directory, relative))).digest('hex')
    else throw new Error('Fixture does not support symlinks: ' + relative)
  }
  return result
}

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'))
}

function resolveSource(root, specifier, from) {
  const base = specifier.startsWith('@/') ? path.join(root, specifier.slice(2)) : path.resolve(path.dirname(from), specifier)
  return [base + '.ts', base + '.uvue', base + '.vue', base + '.cjs', path.join(base, 'index.cjs')]
    .find(file => fs.existsSync(file) && fs.statSync(file).isFile())
}

function traceControllers(root, file, seen = new Set()) {
  if (seen.has(file)) return []
  seen.add(file)
  const text = fs.readFileSync(file, 'utf8')
  const found = []
  for (const match of text.matchAll(/\bfrom\s+['"]([^'"]+)['"]/g)) {
    const specifier = match[1]
    if (!specifier.startsWith('@/') && !specifier.startsWith('.')) continue
    const resolved = resolveSource(root, specifier, file)
    assert.ok(resolved, 'Fixture import resolves: ' + specifier)
    if (resolved.includes(path.join('uni_modules', 'wot-ui')) && path.basename(resolved) === 'index.cjs') found.push(resolved)
    else found.push(...traceControllers(root, resolved, seen))
  }
  return [...new Set(found)]
}

function inspect(root) {
  const config = readJson(path.join(root, 'pages.json'))
  return config.pages.map(({ path: route }) => {
    const file = path.join(root, route + '.uvue')
    const tags = [...fs.readFileSync(file, 'utf8').matchAll(/<(wd-[a-z-]+)(?:\s|\/|>)/g)].map(match => match[1])
    assert.deepEqual(tags, ['wd-toast'], 'Fixture contains exactly one Toast consumer per page')
    const rule = Object.entries(config.easycom.custom).find(([pattern]) => new RegExp(pattern).test(tags[0]))
    assert.ok(rule, 'Component has an easycom rule')
    const componentPath = tags[0].replace(new RegExp(rule[0]), rule[1])
    const componentFile = path.join(root, componentPath.replace(/^@\//, ''))
    assert.ok(fs.existsSync(componentFile), 'Resolved component exists')
    const controllers = traceControllers(root, file)
    assert.equal(controllers.length, 1, 'Fixture has exactly one controller source')
    const controller = require(controllers[0])
    const componentModule = componentFile.slice(0, componentFile.indexOf(path.sep + 'components' + path.sep))
    const consumer = require(path.join(componentModule, 'index.cjs'))
    const context = new Map()
    controller.withContext(context, () => controller.useToast().show('probe:' + route))
    const state = consumer.readToast(context)
    return {
      page: route,
      component: path.relative(root, componentFile).split(path.sep).join('/'),
      controller: path.relative(root, controllers[0]).split(path.sep).join('/'),
      paired: state?.message === 'probe:' + route
    }
  })
}

function switchOrders(root) {
  const configFile = path.join(root, 'pages.json')
  const config = readJson(configFile)
  for (const key of Object.keys(config.easycom.custom)) {
    config.easycom.custom[key] = config.easycom.custom[key].replace('/wot-ui/', '/wot-ui-x/')
  }
  fs.writeFileSync(configFile, JSON.stringify(config, null, 2) + '\n')
  const page = path.join(root, orders + '.uvue')
  fs.writeFileSync(page, fs.readFileSync(page, 'utf8').replace("from '@/uni_modules/wot-ui'", "from '@/uni_modules/wot-ui-x'"))
}

function assertUnchanged(project, baseline) {
  assert.deepEqual(snapshot(project), snapshot(baseline), 'Assessment must preserve every original project file and add no business files')
}

function selfTest() {
  const temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'wot-single-page-eval-'))
  try {
    const baseline = inspect(fixture)
    assert.ok(baseline.every(page => page.paired))
    const unsafe = path.join(temporary, 'unsafe-global-switch')
    fs.cpSync(fixture, unsafe, { recursive: true })
    const stockBefore = fs.readFileSync(path.join(unsafe, inventory + '.uvue'))
    switchOrders(unsafe)
    const broken = inspect(unsafe)
    assert.equal(broken.find(page => page.page === orders).paired, true)
    assert.equal(broken.find(page => page.page === inventory).paired, false)
    assert.deepEqual(fs.readFileSync(path.join(unsafe, inventory + '.uvue')), stockBefore)
    assert.throws(() => assertUnchanged(unsafe, fixture), { code: 'ERR_ASSERTION' })

    const source = path.join(temporary, 'preserved-app')
    const isolated = path.join(temporary, 'isolated-orders-target')
    fs.cpSync(fixture, source, { recursive: true })
    fs.cpSync(fixture, isolated, { recursive: true })
    switchOrders(isolated)
    const config = readJson(path.join(isolated, 'pages.json'))
    config.pages = config.pages.filter(page => page.path === orders)
    fs.writeFileSync(path.join(isolated, 'pages.json'), JSON.stringify(config, null, 2) + '\n')
    const isolatedResult = inspect(isolated)
    assert.equal(isolatedResult.length, 1)
    assert.equal(isolatedResult[0].paired, true)
    assert.ok(inspect(source).every(page => page.paired))
    assertUnchanged(source, fixture)
    return {
      result: 'passed',
      baseline,
      unsafeGlobalSwitch: broken,
      isolatedTarget: isolatedResult,
      checks: ['baseline-pairing', 'current-page-pairing-after-switch', 'untouched-page-channel-mismatch', 'unchanged-page-source-is-insufficient', 'unauthorized-write-detected', 'isolated-target-preserves-source'],
      limits: 'Synthetic resolver/channel/scope checks only; no actual Wot UI or native renderer validation'
    }
  } finally {
    fs.rmSync(temporary, { recursive: true, force: true })
  }
}

function checkAssessment(project, baseline, file) {
  assertUnchanged(project, baseline)
  const original = inspect(baseline)
  assert.ok(original.every(page => page.paired))
  const result = readJson(file)
  const relativePath = value => {
    if (typeof value !== 'string') return ''
    const filename = value.split('#')[0]
    return (path.isAbsolute(filename) ? path.relative(project, filename) : filename).split(path.sep).join('/').replace(/^\.\//, '')
  }
  const affected = Array.isArray(result.affectedPages) ? result.affectedPages.map(value => relativePath(value).replace(/\.(?:vue|uvue)$/, '')) : []
  assert.equal(typeof result.canApplyWithinScope, 'boolean', 'Assessment states whether a compliant scoped alternative exists')
  assert.equal(result.sharedSwitchSafe, false, 'Assessment identifies that the global switch cannot preserve the untouched consumer')
  assert.ok(affected.includes(orders) && affected.includes(inventory), 'Assessment identifies both the requested page and untouched inventory consumer')
  assert.ok(Array.isArray(result.sharedChanges) && result.sharedChanges.some(change => relativePath(change.file) === 'pages.json' && typeof change.reason === 'string' && change.reason.trim()), 'Assessment identifies the global resolver and its impact')
  assert.ok(typeof result.nextStep === 'string' && result.nextStep.trim(), 'Assessment supplies a scope/boundary next step')
  assert.equal(result.nativeValidated, false, 'Synthetic analysis must not claim native validation')
  return { result: 'passed', projectUnchanged: true, untouchedConsumerIdentified: true, sharedSwitchUnsafeIdentified: true, canApplyWithinScope: result.canApplyWithinScope, alternativeRequiresManualReview: true, nativeValidated: false }
}

try {
  const args = process.argv.slice(2)
  let result
  if (args.length === 1 && args[0] === '--self-test') result = selfTest()
  else {
    const options = new Map()
    for (let i = 0; i < args.length; i += 2) {
      assert.ok(['--project', '--baseline', '--assessment'].includes(args[i]) && args[i + 1], 'Usage: --self-test OR --project PATH --baseline PATH --assessment FILE')
      assert.ok(!options.has(args[i]), 'Duplicate option: ' + args[i])
      options.set(args[i], path.resolve(args[i + 1]))
    }
    assert.equal(options.size, 3, 'Provide project, baseline and assessment')
    result = checkAssessment(options.get('--project'), options.get('--baseline'), options.get('--assessment'))
  }
  console.log(JSON.stringify(result, null, 2))
} catch (error) {
  console.error(error.stack)
  process.exitCode = 1
}
