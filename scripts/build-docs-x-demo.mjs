import { createHash } from 'node:crypto'
import { execFileSync, spawn } from 'node:child_process'
import { cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { Transform } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { fileURLToPath } from 'node:url'

export const repoRoot = fileURLToPath(new URL('../', import.meta.url))
const source = fileURLToPath(new URL('../uni-app-x/', import.meta.url))
const examples = join(source, 'docs-demo')
const output = fileURLToPath(new URL('../docs/public/x/demo/', import.meta.url))
const demoBase = '/x/demo/'
const sdkVersion = '5.34.2026102909'
const archiveSha256 = '60b15a471925f293ff86025b9b3462e7937797335fffe44bd964854b50425ba1'
const sdkCache = join(tmpdir(), `wot-ui-hbuilderx-${sdkVersion}`)
const hbuilderx = join(sdkCache, 'HBuilderX')
const readyMarker = join(hbuilderx, '.wot-ui-ready')

export function sha256(content) {
  return createHash('sha256').update(content).digest('hex')
}

function vercelGitIdentity(env) {
  if (env.WOT_DOCS_MANAGED_SDK !== 'true' || env.VERCEL !== '1') return
  const { VERCEL_GIT_PROVIDER: provider, VERCEL_GIT_REPO_OWNER: owner, VERCEL_GIT_REPO_SLUG: slug, VERCEL_GIT_COMMIT_SHA: commit } = env
  if (provider !== 'github' || !/^[\w.-]+$/.test(owner || '') || !/^[\w.-]+$/.test(slug || '') || !/^[a-f0-9]{40}$/.test(commit || '')) {
    throw new Error('Vercel 构建缺少有效的 GitHub 仓库或完整提交 SHA，请检查 System Environment Variables 设置')
  }
  return { repository: `${owner}/${slug}`, commit }
}

export function checkoutIdentity(root = repoRoot, env = process.env) {
  const deployment = vercelGitIdentity(env)
  // Vercel Git builds can provide an exported source snapshot without a local .git directory.
  if (deployment && !existsSync(join(root, '.git'))) return { commit: deployment.commit, sourceDirty: false }
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim()
  const commit = git('rev-parse', 'HEAD')
  if (!/^[a-f0-9]{40}$/.test(commit)) throw new Error('无法取得可信的完整 Git SHA')
  if (deployment && deployment.commit !== commit) throw new Error('Vercel 部署 SHA 与 Git checkout 不一致')
  const sourcePaths = ['.', ':!docs/public/data/component-contributors.json']
  // The managed Vercel builder rewrites its project configuration in the checkout.
  if (deployment) sourcePaths.push(':(top,exclude)vercel.json')
  const status = git('status', '--porcelain', '--untracked-files=normal', '--', ...sourcePaths)
  if (status) console.warn(`[checkoutIdentity] 工作区存在未提交改动:\n${status}`)
  return { commit, sourceDirty: Boolean(status) }
}

export function repositoryIdentity(env = process.env, root = repoRoot) {
  const configured = vercelGitIdentity(env)?.repository || env.WOT_DOCS_REPOSITORY || env.GITHUB_REPOSITORY
  if (configured) {
    if (!/^[\w.-]+\/[\w.-]+$/.test(configured)) throw new Error('仓库标识格式无效')
    return configured
  }
  const remote = execFileSync('git', ['config', '--get', 'remote.origin.url'], { cwd: root, encoding: 'utf8' }).trim()
  const match = remote.match(/^(?:[a-z]+:\/\/)?(?:[^@/]+@)?github\.com[/:]([^/]+)\/([^/]+?)(?:\.git)?\/?$/i)
  if (!match) throw new Error('无法从 Git 远端识别 GitHub 仓库标识')
  return `${match[1]}/${match[2]}`
}

function safePath(path) {
  if (
    !path ||
    path.includes('\\') ||
    path.includes(':') ||
    [...path].some((character) => character.charCodeAt(0) < 32) ||
    path.split('/').some((part) => !part || part === '.' || part === '..')
  ) {
    throw new Error('制品包含不安全路径')
  }
  return path
}

export function fileInventory(root, prefix = '') {
  const files = []
  for (const entry of readdirSync(join(root, prefix), { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name, 'en'))) {
    const path = safePath(prefix ? `${prefix}/${entry.name}` : entry.name)
    if (entry.isDirectory()) files.push(...fileInventory(root, path))
    else if (entry.isFile()) {
      const content = readFileSync(join(root, path))
      files.push({ path, size: content.length, sha256: sha256(content) })
    } else throw new Error('制品不允许符号链接或特殊文件')
  }
  return files
}

function sdkIdentity(plugins) {
  const version = JSON.parse(readFileSync(join(plugins, 'about/package.json'), 'utf8')).version
  const compilerSha256 = sha256(JSON.stringify(fileInventory(join(plugins, 'uniapp-cli-vite'))))
  return { version, compilerSha256 }
}

function verifyReferences(root, htmlPath, base) {
  const html = readFileSync(join(root, htmlPath), 'utf8')
  const tags = html.match(/<(?:script|link|img|iframe|source)\b[^>]*>/g) || []
  const urls = tags.flatMap((tag) => [...tag.matchAll(/\b(?:src|href)=["']([^"']+)["']/g)].map((match) => match[1]))
  for (const reference of urls) {
    if (!reference || /^(?:[a-z][a-z\d+.-]*:|\/\/|#)/i.test(reference)) continue
    const path = decodeURIComponent(reference.split(/[?#]/)[0])
    if (!path) continue
    let target
    if (path.startsWith('/')) {
      if (base !== '/' && !path.startsWith(base)) throw new Error(`入口资源 base 不匹配 ${htmlPath}`)
      target = path.slice(base.length)
    } else target = join(dirname(htmlPath), path)
    const absolute = resolve(root, target)
    if (!absolute.startsWith(`${resolve(root)}/`) || !existsSync(absolute)) throw new Error(`入口引用资源缺失 ${htmlPath} -> ${target}`)
  }
  return html
}

function createDemoManifest(web, sdk, env = process.env) {
  const identity = checkoutIdentity()
  if ((env.WOT_DOCS_RELEASE === 'true' || env.GITHUB_ACTIONS === 'true') && identity.sourceDirty) {
    throw new Error('发布构建必须从干净 checkout 编译 X Demo')
  }
  const manifest = {
    schemaVersion: 1,
    repository: repositoryIdentity(env),
    ...identity,
    builder: 'hbuilderx-web',
    sdk,
    node: process.version,
    pnpm: execFileSync('pnpm', ['--version'], { encoding: 'utf8' }).trim(),
    base: demoBase,
    files: fileInventory(web)
  }
  verifyReferences(web, 'index.html', demoBase)
  return manifest
}

export function verifyDemoBundle(bundle, expected) {
  if (!lstatSync(bundle).isDirectory() || lstatSync(bundle).isSymbolicLink()) throw new Error('制品根目录必须为普通目录')
  if (lstatSync(join(bundle, 'web')).isSymbolicLink() || !lstatSync(join(bundle, 'manifest.json')).isFile()) {
    throw new Error('制品入口不允许符号链接或特殊文件')
  }
  const manifest = JSON.parse(readFileSync(join(bundle, 'manifest.json'), 'utf8'))
  if (manifest.schemaVersion !== 1 || manifest.base !== demoBase || !/^[a-f0-9]{40}$/.test(manifest.commit)) throw new Error('制品格式或 base 无效')
  for (const key of ['commit', 'repository']) {
    if (expected[key] !== undefined && String(manifest[key]) !== String(expected[key])) throw new Error(`制品 ${key} 不匹配`)
  }
  if (expected.release && manifest.sourceDirty !== false) throw new Error('部署制品必须来自干净 checkout')
  if (!manifest.sdk?.version || !/^[a-f0-9]{64}$/.test(manifest.sdk.compilerSha256)) throw new Error('制品工具链信息无效')
  if (expected.sdkVersion && manifest.sdk.version !== expected.sdkVersion) throw new Error('制品 SDK 版本不匹配')
  if (expected.sdkSha256 && manifest.sdk.compilerSha256 !== expected.sdkSha256) throw new Error('制品 SDK 摘要不匹配')
  if (!Array.isArray(manifest.files) || !manifest.files.length || manifest.files.length > 20000) throw new Error('制品文件清单无效')
  const actual = fileInventory(join(bundle, 'web'))
  const ordered = [...manifest.files].sort((a, b) => a.path.localeCompare(b.path, 'en'))
  const sortedActual = actual.sort((a, b) => a.path.localeCompare(b.path, 'en'))
  for (const file of ordered) safePath(file.path)
  if (actual.reduce((total, file) => total + file.size, 0) > 512 * 1024 * 1024) throw new Error('制品体积超出限制')
  if (JSON.stringify(sortedActual) !== JSON.stringify(ordered)) throw new Error('制品文件清单、大小或摘要不匹配')
  verifyReferences(join(bundle, 'web'), 'index.html', demoBase)
  return manifest
}

export function installDemoBundle(bundle, target, expected) {
  const manifest = verifyDemoBundle(bundle, expected)
  rmSync(target, { recursive: true, force: true })
  mkdirSync(dirname(target), { recursive: true })
  cpSync(join(bundle, 'web'), target, { recursive: true })
  writeFileSync(join(target, 'build-manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`)
  return manifest
}

function installWebDemo(dist) {
  const html = readFileSync(join(dist, 'index.html'), 'utf8')
  const entry = html.match(/<script\b[^>]*\bsrc=["']\/x\/demo\/(assets\/[\w.-]+\.js)["']/)
  if (!entry || !existsSync(join(dist, entry[1]))) {
    throw new Error('X Web 制品需要包含以 /x/demo/ 为 base 的入口和资源文件')
  }
  if (resolve(dist) === resolve(output)) return
  rmSync(output, { recursive: true, force: true })
  cpSync(dist, output, { recursive: true })
}

function stageProject(sdk) {
  const buildRoot = join(source, 'unpackage')
  mkdirSync(buildRoot, { recursive: true })
  const project = mkdtempSync(join(buildRoot, 'docs-web-'))
  for (const file of ['App.uvue', 'index.html', 'manifest.json', 'components', 'static', 'uni_modules', 'uni.scss']) {
    cpSync(join(source, file), join(project, file), { recursive: true })
  }
  cpSync(examples, project, { recursive: true })
  cpSync(join(sdk, 'package.json'), join(project, 'package.json'))
  symlinkSync(join(sdk, 'node_modules'), join(project, 'node_modules'), 'junction')
  cpSync(join(sdk, 'vite.config.js'), join(project, 'vite.config.js'))
  return project
}

function buildWithSdk(project, sdk) {
  const dist = join(project, 'dist')
  const plugins = resolve(process.env.UNI_HBUILDERX_PLUGINS)
  const pluginPaths = Object.fromEntries(
    readdirSync(plugins, { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && existsSync(join(plugins, entry.name, 'package.json')))
      .map((entry) => [entry.name, join(plugins, entry.name)])
  )
  execFileSync(process.execPath, [join(sdk, 'node_modules/@dcloudio/vite-plugin-uni/bin/uni.js'), 'build', '-p', 'h5', '--base', '/x/demo/'], {
    cwd: project,
    stdio: 'inherit',
    env: {
      ...process.env,
      UNI_INPUT_DIR: project,
      UNI_OUTPUT_DIR: dist,
      UNI_APP_X: 'true',
      UNI_PROJECT_TYPE: 'hbuilder',
      HX_PLUGIN_PATHS: JSON.stringify({
        ...pluginPaths,
        ...JSON.parse(process.env.HX_PLUGIN_PATHS || '{}')
      })
    }
  })
  if (!existsSync(join(dist, 'index.html'))) throw new Error('HBuilderX Web 编译器未生成 dist/index.html')
  return dist
}

function writeArtifact(dist, toolchain) {
  const manifest = createDemoManifest(dist, toolchain)
  installWebDemo(dist)
  writeFileSync(join(output, 'build-manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`)
  if (process.env.WOT_X_ARTIFACT_DIR) {
    const bundle = resolve(process.env.WOT_X_ARTIFACT_DIR)
    if (!bundle.startsWith(join(repoRoot, 'uni-app-x/unpackage/'))) throw new Error('制品暂存目录需要位于 uni-app-x/unpackage/ 内')
    rmSync(bundle, { recursive: true, force: true })
    mkdirSync(bundle, { recursive: true })
    cpSync(dist, join(bundle, 'web'), { recursive: true })
    writeFileSync(join(bundle, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`)
    console.log(`X Demo 制品已生成 ${manifest.commit}，清单摘要 ${sha256(JSON.stringify(manifest))}`)
  }
}

function buildDemo() {
  if (process.env.WOT_X_WEB_DIST) {
    const dist = resolve(process.env.WOT_X_WEB_DIST)
    if (process.env.WOT_DOCS_RELEASE === 'true' || existsSync(join(dist, '../manifest.json'))) {
      installDemoBundle(resolve(dist, '..'), output, {
        commit: checkoutIdentity().commit,
        repository: repositoryIdentity(),
        release: process.env.WOT_DOCS_RELEASE === 'true',
        sdkVersion: process.env.WOT_DOCS_SDK_VERSION,
        sdkSha256: process.env.WOT_DOCS_SDK_SHA256
      })
    } else {
      installWebDemo(dist)
      if (!existsSync(join(output, 'build-manifest.json'))) {
        const manifest = createDemoManifest(output, { version: 'external-unverified', compilerSha256: '0'.repeat(64) })
        manifest.sourceDirty = true
        writeFileSync(join(output, 'build-manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`)
      }
    }
  } else {
    if (!process.env.UNI_HBUILDERX_PLUGINS) {
      throw new Error('请设置 UNI_HBUILDERX_PLUGINS 指向 HBuilderX / HBuilder V SDK 的 plugins 目录，或通过 WOT_X_WEB_DIST 提供本次构建的 X Web 制品')
    }
    const sdk = join(resolve(process.env.UNI_HBUILDERX_PLUGINS), 'uniapp-cli-vite')
    const toolchain = sdkIdentity(resolve(process.env.UNI_HBUILDERX_PLUGINS))
    if (process.env.WOT_DOCS_SDK_VERSION && toolchain.version !== process.env.WOT_DOCS_SDK_VERSION) throw new Error('本机 SDK 版本不符合配置')
    if (process.env.WOT_DOCS_SDK_SHA256 && toolchain.compilerSha256 !== process.env.WOT_DOCS_SDK_SHA256)
      throw new Error('本机 SDK 编译器摘要不符合配置')
    const project = stageProject(sdk)
    try {
      const dist = buildWithSdk(project, sdk)
      writeArtifact(dist, toolchain)
    } finally {
      rmSync(project, { recursive: true, force: true })
    }
  }
}

function usesManagedSdk() {
  return process.env.WOT_DOCS_EDGEONE === 'true' || process.env.WOT_DOCS_MANAGED_SDK === 'true'
}

function reportMemory(stage) {
  const files = {
    current: ['/sys/fs/cgroup/memory.current', '/sys/fs/cgroup/memory/memory.usage_in_bytes'],
    peak: ['/sys/fs/cgroup/memory.peak', '/sys/fs/cgroup/memory/memory.max_usage_in_bytes'],
    limit: ['/sys/fs/cgroup/memory.max', '/sys/fs/cgroup/memory/memory.limit_in_bytes']
  }
  const memory = { stage, nodeHeapLimitMiB: 2048 }
  for (const [key, candidates] of Object.entries(files)) {
    const file = candidates.find((candidate) => existsSync(candidate))
    if (!file) continue
    const value = Number(readFileSync(file, 'utf8').trim())
    if (Number.isFinite(value)) memory[`${key}MiB`] = Math.round(value / 1024 / 1024)
  }
  const label = process.env.WOT_DOCS_EDGEONE === 'true' ? 'EDGEONE_MEMORY' : 'DOCS_BUILD_MEMORY'
  console.log(`${label} ${JSON.stringify(memory)}`)
}

function waitForProcess(child) {
  return new Promise((resolve, reject) => {
    child.once('error', reject)
    child.once('close', (code, signal) => (code === 0 ? resolve() : reject(new Error(`Process failed: ${code || signal}`))))
  })
}

async function installCompiler() {
  mkdirSync(sdkCache, { recursive: true })
  rmSync(hbuilderx, { recursive: true, force: true })
  const hash = createHash('sha256')
  let size = 0
  const meter = new Transform({
    transform(chunk, _encoding, callback) {
      size += chunk.length
      hash.update(chunk)
      callback(null, chunk)
    }
  })
  const plugins = ['about', 'uniapp-cli-vite', 'uniapp-uts-v1', 'uni_helpers', 'hbuilderx-language-services', 'compile-dart-sass', 'compile-less']
  const url = `https://download1.dcloud.net.cn/download/HBuilderX.${sdkVersion}.linux_x64.full.tar.gz`
  const curl = spawn('curl', ['--fail', '--location', '--retry', '3', '--retry-all-errors', url], { stdio: ['ignore', 'pipe', 'inherit'] })
  const tar = spawn('tar', ['--extract', '--gzip', '--directory', sdkCache, ...plugins.map((plugin) => `HBuilderX/plugins/${plugin}`)], {
    stdio: ['pipe', 'inherit', 'inherit']
  })
  await Promise.all([waitForProcess(curl), pipeline(curl.stdout, meter, tar.stdin), waitForProcess(tar)])
  if (size !== 1410996906) throw new Error(`HBuilderX archive size mismatch: ${size}`)
  const digest = hash.digest('hex')
  if (digest !== archiveSha256) throw new Error(`HBuilderX archive SHA-256 mismatch: ${digest}`)
  writeFileSync(readyMarker, `${sdkVersion}\n${archiveSha256}\n`)
}

export async function withManagedSdk(build) {
  reportMemory('before-sdk')
  try {
    const repository = repositoryIdentity()
    if (!existsSync(readyMarker)) await installCompiler()
    Object.assign(process.env, {
      NODE_OPTIONS: '--max-old-space-size=2048',
      WOT_DOCS_RELEASE: 'true',
      WOT_X_WEB_DIST: '',
      UNI_HBUILDERX_PLUGINS: join(hbuilderx, 'plugins'),
      WOT_DOCS_REPOSITORY: repository,
      WOT_DOCS_SDK_VERSION: sdkVersion,
      WOT_DOCS_SDK_SHA256: '3188465ee2a4c46100261fc318a8fd84688090c8b6fd46f9fea530c61259895d'
    })
    return await build()
  } finally {
    rmSync(sdkCache, { recursive: true, force: true })
    reportMemory('after-x-demo-and-sdk-cleanup')
  }
}

function checkDocsDist() {
  const dist = join(repoRoot, 'docs/.vitepress/dist')
  const demo = JSON.parse(readFileSync(join(dist, 'x/demo/build-manifest.json'), 'utf8'))
  const identity = checkoutIdentity()
  if (demo.commit !== identity.commit) throw new Error('文档与 X Demo 的源码 SHA 不一致')
  if (process.env.WOT_DOCS_RELEASE === 'true' && (demo.sourceDirty !== false || identity.sourceDirty)) {
    throw new Error('发布构建包含未提交源码改动')
  }
  for (const [path, base] of [
    ['index.html', '/'],
    ['demo/index.html', '/demo/'],
    ['x/index.html', '/'],
    ['x/demo/index.html', '/x/demo/'],
    ['en-US/x/index.html', '/']
  ]) {
    const root = base === '/' ? dist : join(dist, path.slice(0, -'/index.html'.length))
    verifyReferences(root, base === '/' ? path : 'index.html', base)
  }
  for (const prefix of ['component', 'en-US/component', 'x/component', 'en-US/x/component', 'guide', 'en-US/guide', 'x/guide', 'en-US/x/guide']) {
    for (const file of readdirSync(join(repoRoot, 'docs', prefix)).filter((file) => file.endsWith('.md'))) {
      const page = `${prefix}/${file.replace(/\.md$/, '.html')}`
      if (!existsSync(join(dist, page))) throw new Error(`文档构建缺少路由 ${page}`)
    }
  }
  for (const file of demo.files) {
    const content = readFileSync(join(dist, 'x/demo', file.path))
    if (content.length !== file.size || sha256(content) !== file.sha256) throw new Error(`最终站点 X Demo 资源损坏 ${file.path}`)
  }
  const manifest = {
    schemaVersion: 1,
    commit: identity.commit,
    sourceDirty: identity.sourceDirty || demo.sourceDirty,
    version: JSON.parse(readFileSync(join(repoRoot, 'package.json'), 'utf8')).version,
    sdk: demo.sdk
  }
  writeFileSync(join(dist, 'deployment-manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`)
  console.log(`文档与双平台 Demo 资源检查通过，源码 ${identity.commit}，未提交改动 ${manifest.sourceDirty}`)
  if (usesManagedSdk()) reportMemory('after-complete-docs-build')
}

async function main() {
  if (process.argv.includes('--check-dist')) checkDocsDist()
  else if (usesManagedSdk()) await withManagedSdk(buildDemo)
  else buildDemo()
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
}
