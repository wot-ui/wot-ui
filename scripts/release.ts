import getReleasePlan from '@changesets/get-release-plan'
import inquirer from 'inquirer'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import { createRequire } from 'node:module'
import os from 'node:os'
import path from 'node:path'
import { isDeepStrictEqual } from 'node:util'
import { acquireReleaseLock, checkReleaseLock, recoverRelease, unlockRelease } from './release-lock'
import { releaseChannel } from './publish-packages'
import { changelogTargets } from './syncChangelog'
import { moduleDigest } from './wot-ui-x/release/check-css-rollout'

const manifests = {
  '@wot-ui/ui': 'uni-app/src/uni_modules/wot-ui/package.json',
  '@wot-ui/x': 'uni-app-x/uni_modules/wot-ui-x/package.json',
  '@wot-ui/vitepress-theme': 'packages/vitepress-theme/package.json'
}
const channels = ['latest', 'alpha', 'beta', 'rc']
const preFile = '.changeset/pre.json'
const themeVars = 'uni-app/src/uni_modules/wot-ui/components/wd-config-provider/theme-vars.ts'
const xLog = 'uni-app-x/uni_modules/wot-ui-x/changelog.md'
type Notes = Awaited<ReturnType<typeof getReleasePlan>>['changesets']
type Files = Map<string, string | undefined>

function git(...args: string[]) {
  return execFileSync('git', args, { encoding: 'utf8' }).trimEnd()
}

function tracked(...patterns: string[]) {
  return git('ls-files', '-z', '--', ...patterns)
    .split('\0')
    .filter(Boolean)
}

function read(file: string) {
  return fs.readFileSync(file, 'utf8')
}

function optional(file: string) {
  return fs.existsSync(file) ? read(file) : undefined
}

function write(file: string, content: string | undefined) {
  if (content === undefined) fs.rmSync(file, { force: true })
  else fs.writeFileSync(file, content)
}

function renderNotes(notes: Notes) {
  const sections = new Map<string, string[]>()
  for (const { releases, summary, id } of notes) {
    if (!releases.length) continue
    assert(summary.trim(), '请填写变更说明：' + id)
    const names = releases.map(({ name }) => name)
    const ui = names.includes('@wot-ui/ui')
    const x = names.includes('@wot-ui/x')
    const theme = names.includes('@wot-ui/vitepress-theme')
    assert(
      names.every((name) => Object.hasOwn(manifests, name)),
      '未知发布包：' + names.join(', ')
    )
    const scope = ui && x ? '两端共用' : ui ? 'uni-app' : x ? 'uni-app x' : '文档主题'
    const prefix = theme && (ui || x) ? '（含文档主题）' : ''
    const entries = sections.get(scope) ?? []
    entries.push('- ' + prefix + summary.trim().replace(/\n(?=\S| )/g, '\n  '))
    sections.set(scope, entries)
  }
  return ['uni-app', 'uni-app x', '两端共用', '文档主题']
    .filter((scope) => sections.has(scope))
    .map((scope) => '### ' + scope + '\n\n' + sections.get(scope)!.join('\n\n'))
    .join('\n\n')
}

function prepend(file: string, entry: string) {
  const history = read(file).replace(/^# 更新日志[^\S\r\n]*\r?\n\s*/, '')
  return '# 更新日志\n\n' + entry + '\n\n' + history
}

// 在清单副本中运行 Changesets，预览和取消都不会改变真实的 pre.json 或消费说明。
async function prepare(directory: string, channel: string) {
  assert(channels.includes(channel), '无效的发布渠道')
  const inputs = tracked('package.json', '*/package.json', 'pnpm-workspace.yaml', '.changeset')
  for (const file of inputs) {
    const target = path.join(directory, file)
    fs.mkdirSync(path.dirname(target), { recursive: true })
    fs.copyFileSync(file, target)
  }
  const cli = path.join(path.dirname(createRequire(__filename).resolve('@changesets/cli/package.json')), 'bin.js')
  const changeset = (...args: string[]) => execFileSync(process.execPath, [cli, ...args], { cwd: directory })
  const pre = JSON.parse(optional(preFile) ?? 'null')
  if (pre?.mode === 'pre' && channel !== pre.tag) changeset('pre', 'exit')
  if (channel !== 'latest' && (pre?.mode !== 'pre' || channel !== pre.tag)) changeset('pre', 'enter', channel)

  const current = JSON.parse(read('package.json')).version
  let plan = await getReleasePlan(directory)
  const promoting = pre?.mode === 'pre' && channel !== 'latest' && channels.indexOf(channel) > channels.indexOf(pre.tag)
  if (promoting && !plan.changesets.some((note) => note.releases.length)) {
    // 晋级相同候选内容时，让 Changesets 重新读取本轮保留的说明并计算新渠道版本。
    const file = path.join(directory, preFile)
    const state = JSON.parse(read(file))
    fs.writeFileSync(file, JSON.stringify({ ...state, changesets: [] }))
    plan = await getReleasePlan(directory)
  }
  const notes = renderNotes(plan.changesets)
  assert(notes, '没有待发布的变更，请先运行 pnpm changeset 并提交说明')
  const version = plan.releases.find((pkg) => pkg.name === '@wot-ui/ui')?.newVersion
  assert(version && version !== current, '未生成新的统一版本')
  const tag = 'v' + version
  assert.equal(releaseChannel(tag, version), channel)
  assert(!git('tag', '--list', tag), '标签已存在：' + tag)
  for (const name of Object.keys(manifests)) {
    const pkg = plan.releases.find((item) => item.name === name)
    assert(pkg && pkg.oldVersion === current && pkg.newVersion === version, name + ' 与统一版本不一致')
  }

  changeset('version')
  const changes: Files = new Map()
  for (const file of new Set([...inputs, preFile])) {
    const original = optional(file)
    let result = optional(path.join(directory, file))
    if (result === original) continue
    // Changesets 转正时可能给私有 Demo 补发 patch。只保留依赖范围等实际变化。
    if (file.endsWith('/package.json') && !Object.values(manifests).includes(file)) {
      assert(original && result, '工作区清单缺失：' + file)
      const before = JSON.parse(original)
      const after = JSON.parse(result)
      after.version = before.version
      if (isDeepStrictEqual(before, after)) continue
      result = JSON.stringify(after, null, 2) + '\n'
    }
    changes.set(file, result)
  }
  // 保留 uni_modules 清单的原有排版，同时核对 Changesets 实际写出的字段。
  for (const file of ['package.json', ...Object.values(manifests)]) {
    const updated: string = read(file).replace(/("version"\s*:\s*)"[^"]+"/, '$1"' + version + '"')
    assert.equal(JSON.parse(updated).version, version, file + ' 版本同步失败')
    if (file !== 'package.json') {
      assert.deepEqual(JSON.parse(updated), JSON.parse(read(path.join(directory, file))), file + ' 存在额外的清单改动')
    }
    changes.set(file, updated)
  }

  const date = new Date().toISOString().slice(0, 10)
  let previous = 'v' + current
  if (channel === 'latest' && current.includes('-')) {
    const stable = git('tag', '--merged', 'HEAD', '--sort=-version:refname')
      .split('\n')
      .find((ref) => /^v\d+\.\d+\.\d+$/.test(ref))
    assert(stable, '找不到上一个正式版，请先获取发行标签')
    previous = stable
  }
  const heading = `## [${version}](https://github.com/wot-ui/wot-ui/compare/${previous}...${tag}) (${date})\n\n`
  const log = prepend('CHANGELOG.md', heading + notes)
  for (const file of ['CHANGELOG.md', ...changelogTargets]) changes.set(file, log)
  const xNotes = plan.changesets.filter((note) => note.releases.some((pkg) => pkg.name === '@wot-ui/x'))
  if (xNotes.length) changes.set(xLog, prepend(xLog, heading + renderNotes(xNotes)))
  if (channel === 'latest') {
    for (const file of tracked('docs/*.md')) {
      if (changes.has(file)) continue
      const content = read(file)
      if (content.includes('$LOWEST_VERSION$')) changes.set(file, content.replace(/\$LOWEST_VERSION\$/g, version))
    }
  }
  return { version, tag, changes, notes }
}

// 摘要随发布提交持久化，补建标签时即使本地制品已被清理也能使用原验收结果。
function tagReleaseCommit(tag: string) {
  const commit = git('rev-parse', 'HEAD')
  const version = JSON.parse(git('show', commit + ':package.json')).version
  releaseChannel(tag, version)
  assert.equal(git('show', '-s', '--format=%s', commit), 'chore(repo): release ' + version, '请先检出对应的发布提交')
  const checksum = git('show', '-s', '--format=%(trailers:key=Wot-X-SHA256)', commit)
  assert.match(checksum, /^Wot-X-SHA256: [a-f0-9]{64}$/, '发布提交必须包含唯一有效的 X 验收摘要，请查看贡献指南中的标签恢复步骤')
  assert(!git('tag', '--list', tag), '标签已存在：' + tag)
  git('tag', '-a', tag, commit, '-m', 'chore(release): ' + version, '-m', checksum)
  console.log('已创建 ' + tag + '，指向 ' + commit)
}

function apply({ version, tag, changes }: Awaited<ReturnType<typeof prepare>>) {
  const originals: Files = new Map()
  let staged = false
  try {
    for (const [file, content] of changes) {
      originals.set(file, optional(file))
      write(file, content)
    }
    originals.set(themeVars, read(themeVars))
    for (const script of ['build:theme-vars', 'lint', 'check:release:x']) {
      execFileSync('pnpm', [script], { stdio: 'inherit', shell: process.platform === 'win32' })
    }
    const digest = moduleDigest('uni-app-x/unpackage/release/uni_modules/wot-ui-x')
    const extra = git('diff', 'HEAD', '--name-only', '-z')
      .split('\0')
      .filter((file) => file && !originals.has(file))
    assert(!extra.length, '请先检查构建或 lint 产生的额外改动：' + extra.join(', '))
    const files = [...originals.keys()]
    git('add', '-A', '--', ...files)
    staged = true
    git('commit', '-m', 'chore(repo): release ' + version, '-m', 'Wot-X-SHA256: ' + digest, '--', ...files)
  } catch (error) {
    if (staged) git('reset', '-q', 'HEAD', '--', ...originals.keys())
    for (const [file, content] of originals) write(file, content)
    throw error
  }

  try {
    tagReleaseCommit(tag)
  } catch (error) {
    console.error('版本已提交。核对提交和标签后，可运行 pnpm release-tag --recover-tag ' + tag)
    throw error
  }
  console.log('推送命令：git push --follow-tags origin ' + git('branch', '--show-current'))
}

export async function release(channel: string, confirm: () => Promise<boolean>) {
  checkReleaseLock()
  const head = git('rev-parse', 'HEAD')
  assert(!git('status', '--porcelain'), '请先提交工作区改动和 Changeset')
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'wot-plan-'))
  try {
    const plan = await prepare(directory, channel)
    console.log(plan.tag + '\n\n' + plan.notes)
    if (!(await confirm())) return
    const lock = acquireReleaseLock(head, plan.tag, [...plan.changes.keys(), themeVars])
    try {
      assert(git('rev-parse', 'HEAD') === head && !git('status', '--porcelain'), '工作区已变化，请重新预览')
      assert(!git('tag', '--list', plan.tag), '标签已存在：' + plan.tag)
      apply(plan)
    } finally {
      unlockRelease(lock)
    }
  } finally {
    fs.rmSync(directory, { recursive: true, force: true })
  }
}

async function main() {
  if (process.argv.length === 3 && process.argv[2] === '--recover') return recoverRelease()
  if (process.argv.length === 4 && process.argv[2] === '--recover-tag') {
    const tag = process.argv[3]
    const lock = acquireReleaseLock(git('rev-parse', 'HEAD'), tag, [])
    try {
      return tagReleaseCommit(tag)
    } finally {
      unlockRelease(lock)
    }
  }
  assert(process.argv.length === 2, '请运行 pnpm release-tag 并选择发布渠道')
  const pre = JSON.parse(optional(preFile) ?? 'null')
  const { channel } = await inquirer.prompt([
    {
      type: 'list',
      name: 'channel',
      message: '选择发布渠道（latest 为正式版）',
      choices: channels,
      default: pre?.mode === 'pre' ? pre.tag : 'latest'
    }
  ])
  await release(channel, async () => {
    const { confirmed } = await inquirer.prompt([{ type: 'confirm', name: 'confirmed', message: '确认执行发行检查并提交、打标签？', default: false }])
    return confirmed
  })
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  main().catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
}
