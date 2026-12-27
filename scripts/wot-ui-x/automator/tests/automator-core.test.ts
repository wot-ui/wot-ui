import test from 'node:test'
import { aggregateRuns, type RunEvidence } from '../automator-summary'
import { hash } from '../automator-core'
import { checkCatalog, coverageCatalog, selectScenarios } from '../automator-catalog'
import { collectComponentApi } from '../automator-inventory'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRequire } from 'node:module'
import { spawnSync } from 'node:child_process'
import { runInNewContext } from 'node:vm'
import {
  acquireLocks,
  catalog,
  cliHasError,
  createWeixinCliWrapper,
  platforms,
  prepareSnapshot,
  resolveWeixinCli,
  selectSuites,
  testArguments,
  validateReport,
  validateRuntime
} from '../automator-core'

const requireModule = createRequire(__filename)
const root = path.resolve(__dirname, '../../../..')
const { sameColor } = requireModule('../../../../uni-app-x/tests/automator/helpers/assertions.js')

test('UI 颜色比较接受等价序列化，但拒绝透明度变化和非法值', () => {
  assert.equal(sameColor('#1c64f2', 'rgb(28, 100, 242)'), true)
  assert.equal(sameColor('#0F766EFF', 'rgba(15, 118, 110, 1)'), true)
  assert.equal(sameColor('#0f08', 'rgba(0, 255, 0, 0.5333333333333333)'), true)
  assert.equal(sameColor('#1c64f2', 'rgba(28, 100, 242, 0)'), false)
  assert.equal(sameColor('#0f766e', 'rgb(28, 100, 242)'), false)
  for (const invalid of ['rgb(999, 100, 242)', 'rgba(28, 100, 242, 2)', 'rgb(28, 100, 242)junk', '']) {
    assert.equal(sameColor(invalid, invalid), false)
  }
})

test('截图终态等待可完成并在超时后停止采样，避免 Jest 超时后后台继续采图', async () => {
  const helper = path.join(root, 'uni-app-x/tests/automator/helpers/assertions.js')
  const helperRequire = createRequire(helper)
  const source = fs.readFileSync(helper, 'utf8')
  async function verify(kind: string, fractions: number[], completes: boolean) {
    let clock = 0
    let samples = 0
    const scope = {
      module: { exports: {} as { steps?: (page: unknown, entries: unknown[]) => Promise<void> } },
      Date: { now: () => clock },
      require: (name: string) =>
        name === './screenshot-color'
          ? { screenshotColor: async () => ({ fraction: fractions[Math.min(samples++, fractions.length - 1)] }) }
          : helperRequire(name)
    }
    runInNewContext(source, scope, { filename: helper })
    const page = {
      waitFor: async (milliseconds: number) => {
        clock += milliseconds
      }
    }
    const waiting = scope.module.exports.steps!(page, [{ kind, timeout: 250 }])
    if (completes) await waiting
    else await assert.rejects(waiting, /未在截止前达到截图终态/)
    const stoppedAt = samples
    await Promise.resolve()
    assert.equal(samples, stoppedAt)
    assert.ok(clock <= 300)
    return samples
  }
  assert.equal(await verify('screen-clear', [0.5, 1], true), 2)
  assert.equal(await verify('screen-occupied', [1, 0.5], true), 2)
  assert.equal(await verify('screen-clear', [0.5], false), 3)
})

test('多场景选择可在一次运行复验失败集合，拒绝遗漏未知或重复 ID', () => {
  assert.deepEqual(
    selectScenarios({ scenario: 'button.form, button.content' }).map((entry) => entry.id),
    ['button.form', 'button.content']
  )
  assert.deepEqual(
    selectScenarios({ scenario: 'button.click' }).map((entry) => entry.id),
    ['button.click']
  )
  for (const scenario of ['button.form,missing.case', 'button.form,button.form', 'button.form,', ' ,button.form'])
    assert.throws(() => selectScenarios({ scenario }))
  assert.throws(() => selectScenarios({ scenario: 'button.form', all: true }))
})

const valid = () => ({
  startedAt: 100,
  completedAt: 200,
  total: selectScenarios({ suite: 'button' }).length,
  passed: selectScenarios({ suite: 'button' }).length,
  failed: 0,
  pending: 0,
  todo: 0,
  failedSuites: 0,
  suites: [
    {
      file: 'tests/automator/button.test.js',
      failureMessage: null,
      assertions: selectScenarios({ suite: 'button' }).map((entry) => ({ name: `[${entry.id}] ${entry.title}`, status: 'passed' }))
    }
  ]
})

test('完整报告才能通过，拒绝零用例、跳过、失败、旧报告和错误套件', () => {
  assert.equal(validateReport(valid(), ['button'], 90).total, selectScenarios({ suite: 'button' }).length)
  const invalid = [
    null,
    { ...valid(), total: 0 },
    // 新增用例后，旧版两条全通过报告也不能冒充完整回归。
    { ...valid(), total: 2, passed: 2, suites: [{ ...valid().suites[0], assertions: valid().suites[0].assertions.slice(0, 2) }] },
    { ...valid(), failed: 1 },
    { ...valid(), pending: 1 },
    { ...valid(), todo: 1 },
    { ...valid(), failedSuites: 1 },
    { ...valid(), startedAt: 10 },
    { ...valid(), suites: [] },
    { ...valid(), suites: [valid().suites[0], valid().suites[0]] },
    { ...valid(), suites: [{ ...valid().suites[0], file: 'tests/popup.test.ts' }] },
    { ...valid(), suites: [{ ...valid().suites[0], assertions: [{ name: '[button.click] click', status: 'pending' }] }] }
  ]
  for (const report of invalid) assert.throws(() => validateReport(report, ['button'], 90))
})

test('限制用例白名单并识别本机 CLI 零退出错误文本', () => {
  assert.deepEqual(selectSuites('button,input'), ['button', 'input'])
  for (const value of ['', '../popup', 'button,button', 'button,*']) assert.throws(() => selectSuites(value))
  assert.equal(cliHasError('命令 uniapp.test 不存在或缺少参数 当前命令执行错误'), true)
  assert.equal(cliHasError('Usage: uniapp.test --project --vapor'), false)
})

test('官方 Web、微信和 App CLI 参数分开，工程路径带空格时仍为一个参数', () => {
  for (const platform of platforms) {
    const args = testArguments(platform, '/tmp/project with space', platform.startsWith('app-') ? 'device-1' : undefined)
    assert.equal(args[args.indexOf('--project') + 1], '/tmp/project with space')
    assert.equal(args.includes('--vapor_render_target'), platform.startsWith('app-'))
    assert.equal(args.includes('--device_id'), platform.startsWith('app-'))
    assert.equal(args[args.indexOf('--automaticModificationTestMatch') + 1], 'false')
  }
})

test('拒绝把 Web、微信或错误操作系统的报告算作请求的平台通过', () => {
  validateRuntime({ uniPlatform: 'web', platform: 'mac' }, 'web-chrome')
  validateRuntime({ uniPlatform: 'mp-weixin', osName: 'devtools' }, 'mp-weixin')
  validateRuntime({ uniPlatform: 'app', osName: 'android' }, 'app-android')
  validateRuntime({ uniPlatform: 'app', osName: 'ios' }, 'app-ios-simulator')
  validateRuntime({ uniPlatform: 'app', osName: 'harmony' }, 'app-harmony')
  assert.throws(() => validateRuntime({ uniPlatform: 'web', osName: 'android' }, 'app-android'))
  assert.throws(() => validateRuntime({ uniPlatform: 'web', osName: 'devtools' }, 'mp-weixin'))
  assert.throws(() => validateRuntime({ uniPlatform: 'app', osName: 'ios' }, 'app-harmony'))
  assert.throws(() => validateRuntime({}, 'web-chrome'))
})

test('设备冲突不移除既有锁，失败时回滚自身锁', () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'wot-lock-test-'))
  try {
    const first = acquireLocks(['device:1'], { runId: 'first' }, directory)
    assert.throws(() => acquireLocks(['a-host', 'device:1'], { runId: 'second' }, directory), /被占用/)
    assert.equal(fs.readdirSync(directory).length, 1)
    assert.equal(JSON.parse(fs.readFileSync(first.files[0], 'utf8')).runId, 'first')
    first.release()
    const third = acquireLocks(['device:1'], { runId: 'third' }, directory)
    third.release()
  } finally {
    fs.rmSync(directory, { recursive: true, force: true })
  }
})

test('真实工程快照隔离路由、env 和 Jest 选择，并由真实 reporter 输出报告', () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'wot-snapshot-test-'))
  const source = path.join(root, 'uni-app-x')
  const originalPages = fs.readFileSync(path.join(source, 'pages.json'), 'utf8')
  try {
    assert.throws(() => prepareSnapshot(source, directory, ['button'], undefined, []), /JSON 对象/)
    assert.throws(() => prepareSnapshot(source, directory, ['button'], undefined, { sass: './relative' }), /绝对目录/)
    const pluginPaths = { 'compile-dart-sass': directory }
    assert.throws(() => prepareSnapshot(source, directory, ['button'], undefined, pluginPaths, './idb'), /绝对路径/)
    assert.throws(() => prepareSnapshot(source, directory, ['button'], undefined, pluginPaths, undefined, undefined, { h5Port: 0 }), /H5预览端口/)
    assert.throws(() => prepareSnapshot(source, directory, ['button'], undefined, pluginPaths, undefined, undefined, { adb: './adb' }), /绝对路径/)
    assert.throws(
      () => prepareSnapshot(source, directory, ['button'], undefined, pluginPaths, undefined, undefined, { mpWeixin: './wechat' }),
      /绝对路径/
    )
    const provenance = prepareSnapshot(source, directory, ['button'], undefined, pluginPaths, process.execPath, undefined, {
      mpWeixin: process.execPath,
      mpWeixinAppid: 'wx1234567890abcdef',
      mpWeixinPort: 19420,
      adb: process.execPath,
      headed: true,
      h5Port: 19173
    })
    const environment = requireModule(path.join(directory, 'env.js'))
    assert.deepEqual(JSON.parse(environment.UNI_TEST_CUSTOM_ENV.HX_PLUGIN_PATHS), pluginPaths)
    assert.equal(environment.UNI_TEST_CUSTOM_ENV.HX_CONFIG_IDB_PATH, process.execPath)
    assert.equal(environment.UNI_TEST_CUSTOM_ENV.HX_CONFIG_ADB_PATH, process.execPath)
    assert.equal(environment.h5.options.headless, false)
    assert.equal(environment.h5.url, undefined)
    assert.deepEqual(environment.h5.options.args, ['--host-resolver-rules=MAP localhost 127.0.0.1'])
    const isolatedManifest = JSON.parse(fs.readFileSync(path.join(directory, 'manifest.json'), 'utf8'))
    assert.equal(isolatedManifest.h5.devServer.port, 19173)
    assert.equal(isolatedManifest.h5.devServer.strictPort, true)
    assert.equal(provenance.generated['manifest.json'], hash(fs.readFileSync(path.join(directory, 'manifest.json'))))
    assert.equal(environment.UNI_TEST_CUSTOM_ENV.PATH, path.dirname(process.execPath) + path.delimiter + process.env.PATH)
    assert.equal(environment['mp-weixin'].executablePath, process.execPath)
    assert.equal(environment['mp-weixin'].port, 19420)
    assert.equal(resolveWeixinCli(process.execPath), process.execPath)
    assert.equal(JSON.parse(fs.readFileSync(path.join(directory, 'manifest.json'), 'utf8'))['mp-weixin'].appid, 'wx1234567890abcdef')
    const wrapper = createWeixinCliWrapper(path.join(directory, '.automator/wechat-cli-test'), process.execPath)
    assert.match(fs.readFileSync(wrapper, 'utf8'), /auto.*--trust-project/s)
    assert.equal(fs.readFileSync(path.join(source, 'pages.json'), 'utf8'), originalPages)
    assert.ok(provenance.files['uni_modules/wot-ui-x/components/wd-button/wd-button.vue'])
    assert.ok(
      Object.keys(provenance.files).every((file) => !file.includes('\\')),
      '快照清单中的相对路径统一使用 /'
    )
    assert.equal(fs.existsSync(path.join(directory, 'unpackage')), false)
    assert.equal(fs.existsSync(path.join(directory, 'node_modules')), false)
    assert.ok(fs.existsSync(path.join(directory, 'tsconfig.json')), '夹具 tsconfig 的 extends 必须能在快照内解析')
    assert.ok(fs.existsSync(path.join(directory, 'types')), '保留工程类型声明')
    const snapshotPages = JSON.parse(fs.readFileSync(path.join(directory, 'pages.json'), 'utf8')).pages
    assert.equal(snapshotPages[0].path, 'tests/automator/fixtures/button')
    assert.deepEqual(
      snapshotPages.map((entry: { path: string }) => entry.path),
      ['tests/automator/fixtures/button', 'tests/automator/fixtures/input'],
      '单路由定向运行需要第二条夹具路由，避免 H5 进入单页面模式'
    )
    const config = requireModule(path.join(directory, 'jest.config.js'))
    assert.deepEqual(config.testMatch, ['<rootDir>/tests/automator/button.test.js'])
    for (const suite of Object.keys(catalog)) assert.ok(fs.existsSync(path.join(directory, `tests/automator/${suite}.test.js`)))
    const Reporter = requireModule(path.join(directory, 'tests/automator/helpers/reporter.js'))
    new Reporter({ rootDir: directory }).onRunComplete(null, {
      startTime: 100,
      numTotalTests: valid().total,
      numPassedTests: valid().passed,
      numFailedTests: 0,
      numPendingTests: 0,
      numTodoTests: 0,
      numFailedTestSuites: 0,
      testResults: [
        {
          testFilePath: path.join(directory, 'tests/automator/button.test.js'),
          testResults: valid().suites[0].assertions.map((entry) => ({ ...entry, fullName: entry.name, failureMessages: [] }))
        }
      ]
    })
    validateReport(JSON.parse(fs.readFileSync(path.join(directory, '.automator/report.json'), 'utf8')), ['button'], 90)
    // 模拟官方插件改写副本，不得写回原配置。
    fs.writeFileSync(path.join(directory, 'env.js'), 'module.exports = {}')
    assert.notEqual(fs.readFileSync(path.join(source, 'tests/automator/env.example.js'), 'utf8'), 'module.exports = {}')
  } finally {
    fs.rmSync(directory, { recursive: true, force: true })
  }
})

test('入口集成：CLI 零退出但无 Jest 报告时返回失败，并保留独占锁', () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'wot-fake-cli-'))
  const cli = path.join(directory, 'cli')
  let artifacts: string | undefined
  let project: string | undefined
  let locks: string[] = []
  try {
    fs.writeFileSync(cli, '#!/usr/bin/env node\nif (process.argv.includes("--help")) console.log("--project --vapor");\n', { mode: 0o755 })
    const result = spawnSync(
      process.execPath,
      [
        requireModule.resolve('esno/esno.js'),
        path.join(__dirname, '../test-e2e.ts'),
        'run',
        '--platform',
        'web-chrome',
        '--suite',
        'button',
        '--cli',
        cli
      ],
      { cwd: root, encoding: 'utf8', timeout: 30000 }
    )
    assert.equal(result.error, undefined)
    artifacts = result.stdout.match(/记录目录: (.+)/)?.[1]
    assert.ok(artifacts)
    const record = JSON.parse(fs.readFileSync(path.join(artifacts, 'run.json'), 'utf8'))
    project = record.project
    locks = record.retainedLocks
    assert.equal(result.status, 1)
    assert.equal(record.cliExitCode, 0)
    assert.equal(record.status, 'not-passed')
    assert.match(record.error, /没有最终 Jest 报告/)
    assert.equal(locks.length, 1)
    assert.ok(fs.existsSync(locks[0]))
  } finally {
    for (const lock of locks) fs.unlinkSync(lock)
    if (project) fs.rmSync(path.dirname(project), { recursive: true, force: true })
    if (artifacts) fs.rmSync(artifacts, { recursive: true, force: true })
    fs.rmSync(directory, { recursive: true, force: true })
  }
})

test('拒绝数量相同但身份错误或重复的报告', () => {
  for (const name of ['[button.unknown] replacement', '[button.click] duplicate']) {
    const report = valid()
    report.suites[0].assertions[2].name = name
    assert.throws(() => validateReport(report, ['button'], 90), /场景/)
  }
})

test('API 提取保留 defineEmits 调用签名的事件映射，兼容对象和数组声明', () => {
  for (const [id, names] of Object.entries({
    'wd-drop-menu-item': ['update:modelValue', 'change', 'open', 'opened', 'close', 'closed'],
    'wd-fab': ['update:active', 'click'],
    'wd-picker': ['confirm', 'update:modelValue'],
    'wd-button': ['click']
  })) {
    const component = coverageCatalog.components.find((entry) => entry.id === id)!
    const extracted = collectComponentApi(component).filter((entry) => entry.kind === 'event')
    for (const name of names) {
      const mapped = component.api.find((entry) => entry.kind === 'event' && entry.name === name)
      assert.ok(mapped, `${id} 缺少 ${name} 映射`)
      const actual = extracted.find((entry) => entry.name === name)
      assert.deepEqual(actual, mapped, `${id} 提取后应保留 ${name} 的原始映射`)
    }
  }
})

test('全组件清单不能把少量场景冒充完整实现，场景选择保持精确', () => {
  assert.equal(checkCatalog().components, 103)
  const unreviewed = structuredClone(coverageCatalog)
  unreviewed.components.find((entry) => entry.id === 'wd-button')!.apiReviewed = false
  assert.throws(() => checkCatalog(unreviewed, undefined, ['wd-button']), /API 尚未完整审查/)
  assert.equal(selectScenarios({ all: true }).length, coverageCatalog.scenarios.length)
  assert.throws(() => selectScenarios({ component: 'wd-missing' }), /未知/)
  assert.throws(() => selectScenarios({ scenario: 'missing.id' }), /未知/)
  assert.throws(() => selectScenarios({ suite: 'button', component: 'wd-button' }), /只能/)
  assert.deepEqual(
    selectScenarios({ scenario: 'button.click' }).map((entry) => entry.id),
    ['button.click']
  )
  const report = valid()
  report.total = report.passed = 1
  report.suites[0].assertions = report.suites[0].assertions.slice(0, 1)
  validateReport(report, ['button'], 90, selectScenarios({ scenario: 'button.click' }))
})

test('台账拒绝漏登组件、重复场景与错误 API 来源', () => {
  const copy = () => JSON.parse(JSON.stringify(coverageCatalog)) as typeof coverageCatalog
  const missing = copy()
  missing.components.pop()
  assert.throws(() => checkCatalog(missing), /清单遗漏/)
  const duplicate = copy()
  duplicate.scenarios.push(duplicate.scenarios[0])
  assert.throws(() => checkCatalog(duplicate), /重复 scenarioId/)
  const unknown = copy()
  unknown.scenarios[0].components = ['wd-unknown']
  assert.throws(() => checkCatalog(unknown), /未知组件/)
  const invalid = copy()
  invalid.components[0].api[0].source = '../outside.ts'
  assert.throws(() => checkCatalog(invalid), /非法相对路径/)
})

test('聚合拒绝混合源码、重复或缺少片段，并保持 partial 与完整通过分离', () => {
  const expected = selectScenarios({ scenario: 'icon.click' })
  const evidence: RunEvidence = {
    runId: 'first',
    sourceDigest: 'source',
    catalogDigest: hash(JSON.stringify(coverageCatalog)),
    platform: 'app-ios-simulator',
    device: 'simulator',
    version: 'sdk',
    status: 'passed',
    scenarioIds: ['icon.click'],
    completedAt: 200,
    retainedLocks: []
  }
  assert.equal(aggregateRuns([evidence], expected).completeComponents, 0)
  assert.throws(() => aggregateRuns([{ ...evidence, status: 'not-passed' }], expected), /失败或未确认结束/)
  assert.throws(() => aggregateRuns([{ ...evidence, retainedLocks: ['lock'] }], expected), /未确认结束/)
  assert.throws(() => aggregateRuns([{ ...evidence, scenarioIds: [] }], expected), /缺少场景/)
  assert.throws(() => aggregateRuns([evidence, evidence], expected), /重复运行片段/)
  assert.throws(() => aggregateRuns([evidence, { ...evidence, runId: 'second' }], expected), /重复场景/)
  for (const key of ['sourceDigest', 'catalogDigest', 'device', 'platform', 'version'] as const)
    assert.throws(() => aggregateRuns([evidence, { ...evidence, runId: 'second', [key]: 'different' }], expected), /不一致/)
})
