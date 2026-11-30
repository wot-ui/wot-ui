import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import net from 'node:net'
import { spawn, spawnSync } from 'node:child_process'
import { parseArgs } from 'node:util'
import {
  acquireLocks,
  cliHasError,
  platforms,
  prepareSnapshot,
  resolveWeixinCli,
  testArguments,
  validateReport,
  validateRuntime,
  writeJson
} from './automator-core'

import { aggregateRuns, readRunEvidence } from './automator-summary'
import { checkCatalog, selectScenarios, coverageCatalog } from './automator-catalog'

const root = path.resolve(__dirname, '../../..')

function availablePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = net.createServer()
    server.once('error', reject)
    server.listen(0, '127.0.0.1', () => {
      const address = server.address()
      const port = typeof address === 'object' && address ? address.port : 0
      server.close((error) => (error ? reject(error) : resolve(port)))
    })
  })
}

function closeWechatTestProjects(cli: string) {
  let entries: string[] = []
  try {
    entries = fs.readdirSync(os.tmpdir())
  } catch {
    return
  }
  for (const name of entries.filter((entry) => entry.startsWith('wot-x-automator-'))) {
    const output = path.join(os.tmpdir(), name, 'project/unpackage/dist/dev/mp-weixin')
    if (!fs.existsSync(output)) continue
    spawnSync(cli, ['close', '--project', output], { stdio: 'ignore', timeout: 15000 })
  }
}

async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      cli: { type: 'string' },
      platform: { type: 'string' },
      device: { type: 'string' },
      suite: { type: 'string' },
      component: { type: 'string' },
      batch: { type: 'string' },
      scenario: { type: 'string' },
      all: { type: 'boolean' },
      runs: { type: 'string' },
      check: { type: 'boolean' },
      'require-complete': { type: 'boolean' },
      'plugin-paths': { type: 'string' },
      idb: { type: 'string' },
      adb: { type: 'string' },
      headed: { type: 'boolean' },
      'wechat-tool': { type: 'string' },
      'wechat-appid': { type: 'string' },
      timeout: { type: 'string', default: '900' },
      help: { type: 'boolean' }
    }
  })
  const command = positionals[0] || 'run'
  if (values.help) {
    console.log(
      'pnpm test:e2e:x <catalog|summary|doctor|prepare|run> --platform <web-chrome|mp-weixin|app-android|app-ios-simulator|app-harmony> --cli <绝对路径> [--device <ID>] [--suite <套件> | --component wd-input | --batch B01 | --scenario <ID> | --all] [--plugin-paths <JSON文件>] [--idb <可执行文件绝对路径>] [--adb <可执行文件绝对路径>] [--wechat-tool <应用绝对路径>] [--wechat-appid <AppID>] [--timeout 900秒]'
    )
    return
  }
  if (positionals.length > 1 || !['catalog', 'summary', 'doctor', 'prepare', 'run'].includes(command))
    throw new Error('子命令仅支持 catalog、summary、doctor、prepare、run')
  if (command === 'catalog') {
    const complete = values['require-complete'] ? (values.component ? [values.component] : coverageCatalog.components.map((entry) => entry.id)) : []
    console.log(JSON.stringify(checkCatalog(coverageCatalog, undefined, complete), null, 2))
    return
  }
  checkCatalog()
  const scenarios = selectScenarios({
    suite: values.suite,
    component: values.component,
    batch: values.batch,
    scenario: values.scenario,
    all: values.all
  })
  const suites = [...new Set(scenarios.map((entry) => entry.suite))]
  if (command === 'summary') {
    if (!values.runs) throw new Error('summary 需要 --runs <记录目录,记录目录>')
    const evidence = values.runs.split(',').map((directory) => readRunEvidence(path.resolve(directory)))
    console.log(JSON.stringify(aggregateRuns(evidence, scenarios), null, 2))
    return
  }
  const platform = values.platform
  if (!platform || !platforms.includes(platform as (typeof platforms)[number])) throw new Error(`请显式指定 --platform ${platforms.join('|')}`)
  if (values.headed && platform !== 'web-chrome') throw new Error('--headed 仅用于 web-chrome 桌面 UI 补验')
  if (command === 'run' && platform.startsWith('app-') && !values.device) throw new Error('App 运行必须显式指定 --device，避免连接错误设备')
  if (platform === 'mp-weixin' && !values['wechat-tool']) throw new Error('微信小程序运行必须通过 --wechat-tool 指定微信开发者工具应用绝对路径')
  const timeout = Number(values.timeout) * 1000
  if (!Number.isFinite(timeout) || timeout < 1000) throw new Error('--timeout 必须是至少 1 秒的有限数字')
  const cliInput = values.cli || process.env.WOT_X_HBUILDER_CLI
  if (command !== 'prepare' && (!cliInput || !path.isAbsolute(cliInput)))
    throw new Error('请通过 --cli 或 WOT_X_HBUILDER_CLI 指定完整 HBuilder CLI 绝对路径')
  const cli = cliInput ? fs.realpathSync(cliInput) : null
  if (cli) fs.accessSync(cli, fs.constants.X_OK)
  const wechatTool = values['wechat-tool'] ? fs.realpathSync(values['wechat-tool']) : undefined

  const runId = `${new Date().toISOString().replace(/[:.]/g, '-')}-${process.pid}`
  const artifacts = path.join(root, 'uni-app-x/unpackage/automator', runId)
  fs.mkdirSync(artifacts, { recursive: true })
  console.log(`记录目录: ${artifacts}`)
  const metadata: Record<string, unknown> = {
    runId,
    command,
    platform,
    device: values.device || null,
    cli,
    suites,
    scenarioIds: scenarios.map((entry) => entry.id),
    status: 'started',
    node: process.version,
    startedAt: Date.now(),
    artifacts
  }
  let lock: ReturnType<typeof acquireLocks> | undefined
  let uncertain = false
  let projectForCleanup: string | undefined
  const execute = (args: string[], name: string, limit = 30000): Promise<{ code: number | null; output: string }> =>
    new Promise((resolve, reject) => {
      if (!cli) return reject(new Error('缺少 CLI'))
      fs.writeFileSync(path.join(artifacts, `${name}.command.json`), JSON.stringify([cli, ...args], null, 2))
      const log = fs.openSync(path.join(artifacts, `${name}.log`), 'w')
      const child = spawn(cli, args, { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] })
      let output = ''
      const collect = (chunk: Buffer) => {
        fs.writeSync(log, chunk)
        output = (output + chunk.toString()).slice(-1024 * 1024)
      }
      child.stdout.on('data', collect)
      child.stderr.on('data', collect)
      let timedOut = false
      const timer = setTimeout(() => {
        timedOut = true
        uncertain = command === 'run'
        child.kill('SIGKILL') // 仅终止本入口子进程；插件后台任务可能仍在运行，保留锁。
      }, limit)
      child.on('error', (error) => {
        clearTimeout(timer)
        fs.closeSync(log)
        reject(error)
      })
      child.on('close', (code) => {
        clearTimeout(timer)
        // spawn error 也会 close；此时 fd 可能已经关闭。
        try {
          fs.closeSync(log)
        } catch {
          /* 已关闭 */
        }
        if (timedOut) reject(new Error(`${name} 超时；检查宿主内任务状态后再处理保留锁`))
        else resolve({ code, output })
      })
    })

  try {
    if (command !== 'prepare') {
      lock = acquireLocks([`host:${cli}`, ...(values.device ? [`device:${values.device}`] : [])], { runId, artifacts })
      const version = await execute(['version'], 'version')
      metadata.version = version.output.trim()
      const probe = await execute(['uniapp.test', platform, '--help'], 'doctor')
      if (probe.code !== 0 || cliHasError(probe.output) || !probe.output.includes('--project') || !probe.output.includes('vapor')) {
        throw new Error(
          `官方测试命令未就绪。请在 HBuilder 宿主中安装/启用 hbuilderx-for-uniapp-test；V 适配见 tests/automator/README.md；详见 doctor.log。${probe.output
            .trim()
            .slice(-500)}`
        )
      }
      if (command === 'doctor') {
        metadata.status = 'ready-command-only'
        console.log('官方命令已注册；设备、编译与测试仍需实际运行验证。')
        return
      }
    }

    const project = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'wot-x-automator-')), 'project')
    projectForCleanup = project
    metadata.project = project
    const pluginPaths = values['plugin-paths'] ? JSON.parse(fs.readFileSync(values['plugin-paths'], 'utf8')) : undefined
    const source = prepareSnapshot(
      path.join(root, 'uni-app-x'),
      project,
      suites,
      path.join(root, 'node_modules'),
      pluginPaths,
      values.idb,
      scenarios,
      {
        ...(wechatTool ? { mpWeixin: wechatTool, mpWeixinAppid: values['wechat-appid'], mpWeixinPort: await availablePort() } : {}),
        adb: values.adb,
        headed: values.headed,
        h5Port: platform === 'web-chrome' ? await availablePort() : undefined
      }
    )
    metadata.sourceDigest = source.sourceDigest
    fs.copyFileSync(path.join(project, '.automator/source.json'), path.join(artifacts, 'source.json'))
    console.log(`独立工程: ${project}`)
    if (command === 'prepare') {
      metadata.status = 'prepared-not-tested'
      console.log('仅完成准备；没有执行或通过测试。')
      return
    }

    if (platform === 'mp-weixin' && wechatTool) closeWechatTestProjects(resolveWeixinCli(wechatTool))
    const opened = await execute(['project', 'open', '--path', project], 'project-open')
    if (opened.code !== 0 || cliHasError(opened.output)) throw new Error('测试副本导入失败，详见 project-open.log')
    const args = testArguments(platform, project, values.device)
    const launchedAt = Date.now()
    metadata.launchedAt = launchedAt
    const result = await execute(args, 'test', timeout)
    metadata.cliExitCode = result.code
    const reportFile = path.join(project, '.automator/report.json')
    // CLI 正常应等待测试结束。缺报告时不能确认后台已停止，保留锁供人工检查。
    uncertain = !fs.existsSync(reportFile)
    if (fs.existsSync(path.join(project, '.automator')))
      fs.cpSync(path.join(project, '.automator'), path.join(artifacts, 'results'), { recursive: true })
    if (result.code !== 0 || cliHasError(result.output)) throw new Error(`官方 CLI 执行失败（exit=${result.code}），详见 test.log`)
    if (!fs.existsSync(reportFile)) throw new Error('CLI 已返回但没有最终 Jest 报告；未通过，检查宿主后台任务与保留锁')
    validateReport(JSON.parse(fs.readFileSync(reportFile, 'utf8')), suites, launchedAt, scenarios)
    for (const route of new Set(scenarios.map((entry) => path.basename(entry.route)))) {
      validateRuntime(JSON.parse(fs.readFileSync(path.join(project, `.automator/runtime-${route}.json`), 'utf8')), platform)
    }
    metadata.status = 'passed'
    console.log(`${platform}: 所选冒烟用例全部通过。报告: ${artifacts}/results/report.json`)
  } catch (error) {
    metadata.status = 'not-passed'
    metadata.error = String(error)
    throw error
  } finally {
    if (platform === 'mp-weixin' && wechatTool) {
      const wechatCli = resolveWeixinCli(wechatTool)
      if (projectForCleanup) {
        const output = path.join(projectForCleanup, 'unpackage/dist/dev/mp-weixin')
        if (fs.existsSync(output)) spawnSync(wechatCli, ['close', '--project', output], { stdio: 'ignore', timeout: 15000 })
      }
    }
    metadata.completedAt = Date.now()
    metadata.retainedLocks = uncertain ? lock?.files : []
    if (!uncertain) lock?.release()
    writeJson(path.join(artifacts, 'run.json'), metadata)
  }
}

main().catch((error) => {
  console.error(String(error))
  process.exitCode = 1
})
