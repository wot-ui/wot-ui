import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { createHash } from 'node:crypto'
import JSON5 from 'json5'
import { coverageCatalog, selectScenarios, type Scenario } from './automator-catalog'

export const catalog: Record<string, number> = {}
for (const scenario of coverageCatalog.scenarios) catalog[scenario.suite] = (catalog[scenario.suite] || 0) + 1
export type Suite = string
export const platforms = ['web-chrome', 'mp-weixin', 'app-android', 'app-ios-simulator', 'app-harmony'] as const

export function testArguments(platform: string, project: string, device?: string) {
  const args = ['uniapp.test', platform, '--project', project, '--vapor', 'true', '--automaticModificationTestMatch', 'false']
  // 官方 Web 子命令没有 vapor_render_target 参数；App 与 manifest 使用 bytecode。
  if (platform.startsWith('app-')) args.push('--vapor_render_target', 'bytecode')
  if (platform.startsWith('app-') && device) args.push('--device_id', device)
  return args
}

export function selectSuites(value?: string): Suite[] {
  return [...new Set(selectScenarios({ suite: value }).map((entry) => entry.suite))]
}

export function hash(value: string | Buffer) {
  return createHash('sha256').update(value).digest('hex')
}

export function writeJson(file: string, value: unknown) {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, JSON.stringify(value, null, 2) + '\n')
}

export function resolveWeixinCli(input: string) {
  if (!path.isAbsolute(input)) throw new Error('--wechat-tool 必须是绝对路径')
  const stat = fs.statSync(input)
  if (stat.isFile()) {
    fs.accessSync(input, fs.constants.X_OK)
    return input
  }
  if (!stat.isDirectory()) throw new Error('--wechat-tool 必须指向微信开发者工具应用目录或 cli')
  for (const relative of ['Contents/MacOS/cli', 'cli', 'cli.bat']) {
    const candidate = path.join(input, relative)
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      fs.accessSync(candidate, fs.constants.X_OK)
      return candidate
    }
  }
  throw new Error('--wechat-tool 目录中未找到微信开发者工具 cli')
}

export function createWeixinCliWrapper(file: string, cli: string) {
  const quote = (value: string) => {
    const single = String.fromCharCode(39)
    return single + value.split(single).join(single + '\\' + single + single) + single
  }
  const script = [
    '#!/bin/sh',
    'if [ "$1" = "auto" ] || [ "$1" = "auto-replay" ]; then',
    '  subcommand="$1"',
    '  shift',
    `  exec ${quote(cli)} "$subcommand" --trust-project "$@"`,
    'fi',
    `exec ${quote(cli)} "$@"`,
    ''
  ].join('\n')
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, script, { mode: 0o755 })
  return file
}

// 只复制工程输入；不复制生成产物、旧报告、依赖或其他验收任务。
export function prepareSnapshot(
  source: string,
  destination: string,
  suites: Suite[],
  dependencies?: string,
  pluginPaths?: unknown,
  idb?: string,
  selected?: Scenario[],
  runtimePaths?: { mpWeixin?: string; mpWeixinAppid?: string; mpWeixinPort?: number; adb?: string; headed?: boolean; h5Port?: number }
) {
  if (runtimePaths?.adb !== undefined) {
    if (!path.isAbsolute(runtimePaths.adb)) throw new Error('--adb 必须是可执行文件的绝对路径')
    fs.accessSync(runtimePaths.adb, fs.constants.X_OK)
  }
  if (runtimePaths?.h5Port !== undefined && (!Number.isInteger(runtimePaths.h5Port) || runtimePaths.h5Port < 1 || runtimePaths.h5Port > 65535)) {
    throw new Error('H5预览端口必须是1-65535的整数')
  }
  if (idb !== undefined) {
    if (!path.isAbsolute(idb)) throw new Error('--idb 必须是可执行文件的绝对路径')
    fs.accessSync(idb, fs.constants.X_OK)
  }
  const mpWeixinCli = runtimePaths?.mpWeixin === undefined ? undefined : resolveWeixinCli(runtimePaths.mpWeixin)
  if (runtimePaths?.mpWeixinAppid !== undefined && !/^wx[a-zA-Z0-9]{16}$/.test(runtimePaths.mpWeixinAppid))
    throw new Error('--wechat-appid 必须是微信小程序 AppID')
  if (
    runtimePaths?.mpWeixinPort !== undefined &&
    (!Number.isInteger(runtimePaths.mpWeixinPort) || runtimePaths.mpWeixinPort < 1 || runtimePaths.mpWeixinPort > 65535)
  )
    throw new Error('微信自动化端口必须是 1-65535 的整数')
  if (pluginPaths !== undefined) {
    if (!pluginPaths || typeof pluginPaths !== 'object' || Array.isArray(pluginPaths)) throw new Error('--plugin-paths 必须是 JSON 对象')
    for (const value of Object.values(pluginPaths)) {
      if (typeof value !== 'string' || !path.isAbsolute(value) || !fs.statSync(value).isDirectory())
        throw new Error('--plugin-paths 每项必须指向已安装插件的绝对目录')
    }
  }
  const inputs = [
    'App.uvue',
    'main.ts',
    'manifest.json',
    'pages.json',
    'uni.scss',
    'index.html',
    'jest.config.js',
    'tsconfig.json',
    'types',
    'components',
    'pages',
    'static',
    'uni_modules',
    'tests/automator'
  ]
  const files: Record<string, string> = {}
  const copy = (relative: string) => {
    const from = path.join(source, relative)
    const stat = fs.lstatSync(from)
    if (stat.isSymbolicLink()) throw new Error(`快照不接受源码符号链接: ${relative}`)
    if (stat.isDirectory()) {
      for (const name of fs.readdirSync(from).sort()) {
        if (['node_modules', 'unpackage', '.git', '.DS_Store'].includes(name)) continue
        // 相对路径也用作快照清单的键，统一分隔符以保持跨平台摘要一致。
        copy(path.posix.join(relative, name))
      }
    } else if (stat.isFile()) {
      const bytes = fs.readFileSync(from)
      files[relative] = hash(bytes)
      fs.mkdirSync(path.dirname(path.join(destination, relative)), { recursive: true })
      fs.writeFileSync(path.join(destination, relative), bytes)
    }
  }
  for (const input of inputs) copy(input)
  if (runtimePaths?.mpWeixinAppid !== undefined || runtimePaths?.h5Port !== undefined) {
    const manifestFile = path.join(destination, 'manifest.json')
    const manifest = JSON5.parse(fs.readFileSync(manifestFile, 'utf8'))
    if (runtimePaths.mpWeixinAppid !== undefined) manifest['mp-weixin'] = { ...manifest['mp-weixin'], appid: runtimePaths.mpWeixinAppid }
    if (runtimePaths.h5Port !== undefined) {
      manifest.h5 = { ...manifest.h5, devServer: { ...manifest.h5?.devServer, port: runtimePaths.h5Port, strictPort: true } }
    }
    writeJson(manifestFile, manifest)
  }
  for (const [relative, digest] of Object.entries(files)) {
    if (hash(fs.readFileSync(path.join(source, relative))) !== digest) throw new Error(`复制期间源码变化，请重新准备: ${relative}`)
  }
  const pages = JSON5.parse(fs.readFileSync(path.join(destination, 'pages.json'), 'utf8'))
  // 仅注册本次夹具，避免编译全部 Demo 干扰最小冒烟；原工程路由保持不变。
  const scenarios = selected || selectScenarios({ suite: suites.join(',') })
  const routes = [...new Set(scenarios.map((entry) => entry.route))]
  // H5 只有单路由时会按单页面工程运行，无法执行 reLaunch；补一个夹具引导路由但不新增场景。
  if (routes.length === 1) {
    const bootstrap = 'tests/automator/fixtures/button'
    routes.push(routes[0] === bootstrap ? 'tests/automator/fixtures/input' : bootstrap)
  }
  pages.pages = routes.map((route) => ({ path: route, style: { navigationBarTitleText: `Test ${path.basename(route)}` } }))
  for (const key of ['subPackages', 'subpackages', 'tabBar', 'preloadRule', 'condition']) delete pages[key]
  writeJson(path.join(destination, 'pages.json'), pages)
  fs.copyFileSync(path.join(destination, 'tests/automator/env.example.js'), path.join(destination, 'env.js'))
  if (runtimePaths?.headed) {
    fs.appendFileSync(path.join(destination, 'env.js'), '\nmodule.exports.h5.options.headless = false\n')
  }
  if (runtimePaths?.h5Port !== undefined) {
    fs.appendFileSync(path.join(destination, 'env.js'), '\nmodule.exports.h5.options.args = ["--host-resolver-rules=MAP localhost 127.0.0.1"]\n')
  }
  // V 的扩展目录与 SDK 分离，官方插件通过 UNI_TEST_CUSTOM_ENV 向编译器传递路径。
  if (pluginPaths !== undefined) {
    fs.appendFileSync(
      path.join(destination, 'env.js'),
      `\nmodule.exports.UNI_TEST_CUSTOM_ENV.HX_PLUGIN_PATHS = ${JSON.stringify(JSON.stringify(pluginPaths))}\n`
    )
  }
  if (idb !== undefined) {
    fs.appendFileSync(path.join(destination, 'env.js'), `\nmodule.exports.UNI_TEST_CUSTOM_ENV.HX_CONFIG_IDB_PATH = ${JSON.stringify(idb)}\n`)
  }
  if (runtimePaths?.adb !== undefined) {
    fs.appendFileSync(
      path.join(destination, 'env.js'),
      `\nmodule.exports.UNI_TEST_CUSTOM_ENV.HX_CONFIG_ADB_PATH = ${JSON.stringify(runtimePaths.adb)}\n` +
        `module.exports.UNI_TEST_CUSTOM_ENV.PATH = ${JSON.stringify(path.dirname(runtimePaths.adb) + path.delimiter)} + process.env.PATH\n`
    )
  }
  if (mpWeixinCli !== undefined) {
    const executablePath =
      process.platform === 'darwin' && path.basename(mpWeixinCli) === 'cli'
        ? createWeixinCliWrapper(path.join(destination, '.automator/wechat-cli'), mpWeixinCli)
        : mpWeixinCli
    fs.appendFileSync(path.join(destination, 'env.js'), `\nmodule.exports['mp-weixin'].executablePath = ${JSON.stringify(executablePath)}\n`)
    if (runtimePaths?.mpWeixinPort !== undefined)
      fs.appendFileSync(path.join(destination, 'env.js'), `\nmodule.exports['mp-weixin'].port = ${runtimePaths.mpWeixinPort}\n`)
  }
  const selection = { suites, scenarios, catalogDigest: hash(JSON.stringify(coverageCatalog)) }
  writeJson(path.join(destination, '.automator/selection.json'), selection)
  if (dependencies) fs.symlinkSync(fs.realpathSync(dependencies), path.join(destination, 'node_modules'), 'dir')
  const provenance = {
    source: fs.realpathSync(source),
    createdAt: new Date().toISOString(),
    sourceDigest: hash(JSON.stringify(files)),
    files,
    generated: {
      'manifest.json': hash(fs.readFileSync(path.join(destination, 'manifest.json'))),
      'pages.json': hash(fs.readFileSync(path.join(destination, 'pages.json'))),
      'env.js': hash(fs.readFileSync(path.join(destination, 'env.js'))),
      '.automator/selection.json': hash(JSON.stringify(selection))
    },
    dependencies: dependencies ? fs.realpathSync(dependencies) : null
  }
  writeJson(path.join(destination, '.automator/source.json'), provenance)
  return provenance
}

type Report = {
  startedAt: number
  completedAt: number
  total: number
  passed: number
  failed: number
  pending: number
  todo: number
  failedSuites: number
  suites: { file: string; failureMessage: string | null; assertions: { name: string; status: string }[] }[]
}

export function validateReport(value: unknown, suites: Suite[], startedAt: number, selected?: Scenario[]): Report {
  if (!value || typeof value !== 'object') throw new Error('没有最终 Jest 报告')
  const report = value as Report
  const scenarios = selected || selectScenarios({ suite: suites.join(',') })
  const expected = scenarios.length
  if (!(report.startedAt >= startedAt && report.completedAt >= report.startedAt)) throw new Error('报告时间无效或属于旧运行')
  if (
    report.total !== expected ||
    report.passed !== expected ||
    report.failed !== 0 ||
    report.pending !== 0 ||
    report.todo !== 0 ||
    report.failedSuites !== 0
  ) {
    throw new Error('用例未完整通过（失败、跳过、零用例或数量不符）')
  }
  const expectedFiles = suites.map((suite) => `tests/automator/${suite}.test.js`)
  if (
    !Array.isArray(report.suites) ||
    report.suites.length !== suites.length ||
    new Set(report.suites.map((suite) => suite.file)).size !== suites.length
  ) {
    throw new Error('测试套件清单不完整或重复')
  }
  for (const suite of report.suites) {
    const index = expectedFiles.indexOf(suite.file)
    if (
      index < 0 ||
      suite.failureMessage ||
      !Array.isArray(suite.assertions) ||
      suite.assertions.length !== scenarios.filter((entry) => entry.suite === suites[index]).length ||
      suite.assertions.some((test) => test.status !== 'passed')
    ) {
      throw new Error(`未通过预期套件: ${suite.file}`)
    }
  }
  const actualIds = report.suites.flatMap((suite) =>
    suite.assertions.map((assertion) => {
      const id = assertion.name.match(/\[([a-z][a-z0-9.-]+)\]/)?.[1]
      if (!id || !scenarios.some((entry) => entry.id === id && suite.file === `tests/automator/${entry.suite}.test.js`))
        throw new Error(`未知场景身份: ${assertion.name}`)
      return id
    })
  )
  if (new Set(actualIds).size !== expected || scenarios.some((entry) => !actualIds.includes(entry.id))) throw new Error('场景集合遗漏或重复')
  return report
}

// 锁只协调本入口发起的运行；不能证明 GUI/其他工具没有使用设备。
export function acquireLocks(keys: string[], owner: Record<string, unknown>, directory = path.join(os.tmpdir(), 'wot-x-automator-locks')) {
  fs.mkdirSync(directory, { recursive: true })
  const acquired: string[] = []
  try {
    for (const key of [...new Set(keys)].sort()) {
      const file = path.join(directory, `${hash(key)}.json`)
      const fd = fs.openSync(file, 'wx')
      acquired.push(file)
      try {
        fs.writeFileSync(fd, JSON.stringify({ ...owner, key, pid: process.pid }, null, 2))
      } finally {
        fs.closeSync(fd)
      }
    }
  } catch (error) {
    for (const file of acquired) fs.unlinkSync(file)
    throw new Error(`测试宿主或设备被占用；检查 ${directory}，不要终止其他任务。${String(error)}`)
  }
  return { files: acquired, release: () => acquired.forEach((file) => fs.unlinkSync(file)) }
}

export function cliHasError(output: string) {
  return /命令.*不存在|当前命令执行错误|没有.*[Hh][Bb]uilder|未.*打开.*[Hh][Bb]uilder|no.*opened.*hbuilder|command.*not found|unknown command/i.test(
    output
  )
}

export function validateRuntime(info: Record<string, unknown>, platform: string) {
  const uniPlatform = String(info.uniPlatform || '').toLowerCase()
  const operatingSystem = String(info.osName || info.platform || '').toLowerCase()
  const matches =
    platform === 'web-chrome'
      ? ['web', 'h5'].includes(uniPlatform)
      : platform === 'mp-weixin'
      ? uniPlatform === 'mp-weixin'
      : uniPlatform === 'app' &&
        {
          'app-android': operatingSystem === 'android',
          'app-ios-simulator': operatingSystem === 'ios',
          'app-harmony': ['harmony', 'harmonyos', 'openharmony'].includes(operatingSystem)
        }[platform]
  if (!matches) throw new Error(`运行时平台与请求不一致或无法识别: ${platform}, uniPlatform=${uniPlatform}, os=${operatingSystem}`)
}
