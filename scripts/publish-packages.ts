import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import { createHash } from 'node:crypto'
import path from 'node:path'
import { moduleDigest } from './wot-ui-x/release/check-css-rollout'
import { checkPackage } from './wot-ui-x/release/check-package'

const registry = 'https://registry.npmjs.org'
const xSource = 'uni-app-x/uni_modules/wot-ui-x'
const xPackage = '@wot-ui/x'

export function releaseChannel(tag: string, version: string) {
  const match = /^v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-(alpha|beta|rc)\.(0|[1-9]\d*))?$/.exec(tag)
  assert.ok(match && tag === 'v' + version, `发版标签与仓库版本不匹配：${tag} / ${version}`)
  return match[4] || 'latest'
}

export function verifyModule(directory: string, annotation: string) {
  const lines = annotation.split(/\r?\n/).filter((line) => line.startsWith('Wot-X-SHA256:'))
  assert.deepEqual(lines, ['Wot-X-SHA256: ' + moduleDigest(directory)], 'X 发行模块与标签中的验收摘要不一致')
  return checkPackage(directory)
}

interface Packed {
  name: string
  version: string
  filename: string
  integrity: string
  files: { path: string }[]
}

export function packRelease(directory: string, name: string, version: string, destination: string): Packed {
  const manifest = JSON.parse(fs.readFileSync(path.join(directory, 'package.json'), 'utf8'))
  assert.equal(manifest.name, name, '发行包名称不匹配')
  assert.equal(manifest.version, version, name + ' 版本与标签不匹配')
  assert.ok(!manifest.private, name + ' 不是可发布包')
  const result = execFileSync('npm', ['pack', '--json', '--ignore-scripts', '--pack-destination', destination], { cwd: directory, encoding: 'utf8' })
  const [packed]: Packed[] = JSON.parse(result)
  const files = new Set(packed.files.map((file) => file.path))
  for (const entry of [manifest.main, manifest.types].filter(Boolean)) assert.ok(files.has(entry.replace(/^\.\//, '')), '包中缺少入口：' + entry)
  if (name === xPackage) {
    assert.equal(manifest.id, 'wot-ui-x')
    assert.equal(files.size, checkPackage(directory), 'X npm 包未完整包含 uni_modules 模块')
  }
  return packed
}

interface RegistryPackage {
  versions: Record<string, { dist: { integrity: string } }>
  'dist-tags': Record<string, string>
}

async function registryPackage(name: string): Promise<RegistryPackage | null> {
  const url = new URL(encodeURIComponent(name), registry + '/')
  // npm may keep serving a cached packument after accepting a publish.
  url.searchParams.set('release-check', String(Date.now()))
  const response = await fetch(url, {
    headers: { Accept: 'application/vnd.npm.install-v1+json' },
    signal: AbortSignal.timeout(30_000)
  })
  if (response.status === 404) return null
  if (!response.ok) throw new Error(`查询 ${name} 失败：HTTP ${response.status}`)
  return (await response.json()) as RegistryPackage
}

export function alreadyPublished(pkg: Pick<Packed, 'name' | 'version' | 'integrity'>, metadata: RegistryPackage | null, channel: string): boolean {
  if (!metadata) return false
  const current = metadata['dist-tags'][channel]
  const published = metadata.versions[pkg.version]
  if (!published) {
    // 同一通道只向前发布，避免旧标签重跑时把已发布的新版本降回去。
    if (current && current.localeCompare(pkg.version, 'en', { numeric: true }) > 0)
      throw new Error(`${pkg.name} 的 ${channel} 已指向更新版本 ${current}`)
    return false
  }
  assert.equal(published.dist.integrity, pkg.integrity, pkg.name + ' 同版本内容冲突')
  assert.equal(current, pkg.version, pkg.name + ' 已有版本的 npm 渠道不匹配')
  return true
}

// 兼容历史日志中 patch 使用三级标题、minor 使用二级标题的格式。
export function releaseNotes(log: string, version: string) {
  const headings = [...log.matchAll(/^#{2,3} \[?(\d+\.\d+\.\d+(?:-[\w.-]+)?)(?=\]|\s|$).*$/gm)]
  const index = headings.findIndex((heading) => heading[1] === version)
  assert(index >= 0, '更新日志缺少版本：' + version)
  return log.slice(headings[index].index, headings[index + 1]?.index).trim()
}

async function main() {
  const [operation, directory, ...names] = process.argv.slice(2)
  assert.ok(directory && (operation === '--prepare' || operation === '--publish'), '需要指定 --prepare 或 --publish 及制品目录')
  const destination = path.resolve(directory)
  const tag = process.env.GITHUB_REF_NAME || ''
  const version: string = JSON.parse(fs.readFileSync('package.json', 'utf8')).version
  const channel = releaseChannel(tag, version)
  const plan = path.join(destination, 'packages.json')
  if (operation === '--prepare') {
    assert.equal(names.length, 0)
    const ref = 'refs/tags/' + tag
    const git = (...args: string[]) => execFileSync('git', args, { encoding: 'utf8' }).trim()
    assert.equal(git('cat-file', '-t', ref), 'tag', '发版需要带有 X 验收摘要的附注标签')
    assert.equal(git('rev-parse', ref + '^{}'), git('rev-parse', 'HEAD'), '检出提交与标签不一致')
    verifyModule(xSource, git('for-each-ref', '--format=%(contents)', ref))
    fs.mkdirSync(destination, { recursive: true })
    if (channel === 'latest') {
      fs.writeFileSync(path.join(destination, 'notes.md'), releaseNotes(fs.readFileSync('CHANGELOG.md', 'utf8'), version))
    }
    const packages = [
      packRelease('lib', '@wot-ui/ui', version, destination),
      packRelease(xSource, xPackage, version, destination),
      packRelease('packages/vitepress-theme', '@wot-ui/vitepress-theme', version, destination)
    ]
    // 先核对三个目标的版本和渠道；正式上传每个包前还会再次核对。
    await Promise.all(packages.map(async (pkg) => alreadyPublished(pkg, await registryPackage(pkg.name), channel)))
    fs.writeFileSync(plan, JSON.stringify(packages.map(({ name, version, filename, integrity }) => ({ name, version, filename, integrity }))))
    return
  }

  assert.equal(names.length, 1, '需要指定一个待发布的包')
  const packages: Pick<Packed, 'name' | 'version' | 'filename' | 'integrity'>[] = JSON.parse(fs.readFileSync(plan, 'utf8'))
  const pkg = packages.find((item) => item.name === names[0])
  assert.ok(pkg, '未找到已校验的制品：' + names[0])
  assert.equal(pkg.version, version)
  const tarball = path.join(destination, pkg.filename)
  const integrity = 'sha512-' + createHash('sha512').update(fs.readFileSync(tarball)).digest('base64')
  assert.equal(integrity, pkg.integrity, '待发布制品内容已变化')
  const published = alreadyPublished(pkg, await registryPackage(pkg.name), channel)
  if (!published) {
    const args = ['publish', tarball, '--registry', registry, '--access', 'public', '--tag', channel, '--ignore-scripts']
    if (process.env.NPM_PROVENANCE_ENABLED === 'true') args.push('--provenance')
    execFileSync('npm', args, { stdio: 'inherit' })
  }
  const status = published ? '已在 npm 发布' : 'npm 已接收，公开可用时间以 npm 为准'
  const result = `${pkg.name}@${version} (${channel}) ${status}`
  console.log(result)
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, '- ' + result + '\n')
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  main().catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
}
