import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { cpSync, mkdtempSync, mkdirSync, writeFileSync, rmSync, existsSync, readFileSync, symlinkSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { pathToFileURL } from 'node:url'
import { checkoutIdentity, fileInventory, installDemoBundle, repoRoot, repositoryIdentity, verifyDemoBundle } from './build-docs-x-demo.mjs'

const commit = 'a'.repeat(40)
const sdk = { version: '5.34.2026102909', compilerSha256: 'b'.repeat(64) }

function vercelEnv(sha) {
  return {
    WOT_DOCS_EDGEONE: '',
    WOT_DOCS_MANAGED_SDK: 'true',
    VERCEL: '1',
    VERCEL_GIT_PROVIDER: 'github',
    VERCEL_GIT_REPO_OWNER: 'wot-ui',
    VERCEL_GIT_REPO_SLUG: 'wot-ui',
    VERCEL_GIT_COMMIT_SHA: sha
  }
}

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'edgeone-test-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const bundle = join(root, 'bundle')
  mkdirSync(join(bundle, 'web/assets'), { recursive: true })
  writeFileSync(
    join(bundle, 'web/index.html'),
    '<script src="/x/demo/assets/main.js"></script><link href="/x/demo/assets/main.css" rel="stylesheet">'
  )
  writeFileSync(join(bundle, 'web/assets/main.js'), 'export const demo = true')
  writeFileSync(join(bundle, 'web/assets/main.css'), 'body { color: black }')
  const manifest = {
    schemaVersion: 1,
    commit,
    repository: 'wot-ui/wot-ui',
    sourceDirty: false,
    builder: 'hbuilderx-web',
    sdk,
    base: '/x/demo/',
    files: fileInventory(join(bundle, 'web'))
  }
  const save = () => writeFileSync(join(bundle, 'manifest.json'), JSON.stringify(manifest))
  save()
  return { root, bundle, manifest, save }
}

test('部署工具元数据不污染源码身份，真实源码改动仍可检测', (t) => {
  const { root } = fixture(t)
  const checkout = join(root, 'checkout')
  mkdirSync(checkout)
  const git = (...args) => execFileSync('git', args, { cwd: checkout, encoding: 'utf8' }).trim()
  git('init', '--quiet')
  writeFileSync(join(checkout, '.gitignore'), readFileSync(join(repoRoot, '.gitignore')))
  writeFileSync(join(checkout, 'source.txt'), 'source\n')
  writeFileSync(join(checkout, 'vercel.json'), '{}\n')
  git('add', '.gitignore', 'source.txt', 'vercel.json')
  git('-c', 'user.name=CI Fixture', '-c', 'user.email=fixture@example.invalid', '-c', 'commit.gpgsign=false', 'commit', '--quiet', '-m', 'fixture')
  git('remote', 'add', 'origin', 'git@github.com:wot-ui/wot-ui-edgeone-docs-test.git')
  assert.equal(repositoryIdentity({}, checkout), 'wot-ui/wot-ui-edgeone-docs-test')
  assert.equal(repositoryIdentity({ GITHUB_REPOSITORY: 'wot-ui/wot-ui' }, checkout), 'wot-ui/wot-ui')
  const identity = checkoutIdentity(checkout)
  assert.equal(identity.sourceDirty, false)
  mkdirSync(join(checkout, '.edgeone'))
  writeFileSync(join(checkout, '.edgeone/build.json'), '{}')
  mkdirSync(join(checkout, '.vercel'))
  writeFileSync(join(checkout, '.vercel/project.json'), '{}')
  mkdirSync(join(checkout, '.pnpm-store'))
  writeFileSync(join(checkout, '.pnpm-store/cache.json'), '{}')
  assert.deepEqual(checkoutIdentity(checkout), identity)
  writeFileSync(join(checkout, 'vercel.json'), '{ }\n')
  assert.equal(checkoutIdentity(checkout).sourceDirty, true)
  assert.deepEqual(checkoutIdentity(checkout, vercelEnv(identity.commit)), identity)
  writeFileSync(join(checkout, 'vercel.json'), '{}\n')
  writeFileSync(join(checkout, 'source.txt'), 'changed\n')
  assert.equal(checkoutIdentity(checkout).sourceDirty, true)
  git('add', 'source.txt')
  assert.equal(checkoutIdentity(checkout).sourceDirty, true)
  writeFileSync(join(checkout, 'source.txt'), 'source\n')
  git('add', 'source.txt')
  assert.deepEqual(checkoutIdentity(checkout), identity)
  writeFileSync(join(checkout, 'untracked.txt'), 'new source\n')
  assert.equal(checkoutIdentity(checkout).sourceDirty, true)
  git('remote', 'remove', 'origin')
  assert.equal(repositoryIdentity(vercelEnv(identity.commit), checkout), 'wot-ui/wot-ui')
  assert.equal(checkoutIdentity(checkout, vercelEnv(identity.commit)).sourceDirty, true)
  assert.throws(() => checkoutIdentity(checkout, vercelEnv(commit)), /Vercel 部署 SHA 与 Git checkout 不一致/)
})

test('制品完整性、版本和 SDK 校验后覆盖缓存残留', (t) => {
  const { root, bundle } = fixture(t)
  const output = join(root, 'output')
  mkdirSync(output)
  writeFileSync(join(output, 'stale.js'), 'stale')
  const manifest = installDemoBundle(bundle, output, { commit, sdkVersion: sdk.version, sdkSha256: sdk.compilerSha256, release: true })
  assert.equal(manifest.commit, commit)
  assert.equal(existsSync(join(output, 'stale.js')), false)
  assert.equal(JSON.parse(readFileSync(join(output, 'build-manifest.json'))).commit, commit)
})

test('错误 SHA、SDK 和有未提交源码的制品不能部署', (t) => {
  const { bundle, manifest, save } = fixture(t)
  assert.throws(() => verifyDemoBundle(bundle, { commit: 'd'.repeat(40) }), /commit 不匹配/)
  assert.throws(() => verifyDemoBundle(bundle, { sdkVersion: 'other' }), /SDK 版本/)
  assert.throws(() => verifyDemoBundle(bundle, { sdkSha256: 'd'.repeat(64) }), /SDK 摘要/)
  manifest.sourceDirty = true
  save()
  assert.throws(() => verifyDemoBundle(bundle, { release: true }), /干净 checkout/)
})

test('损坏资源、额外文件、错误 base 和缺失引用会失败', (t) => {
  const { bundle, manifest, save } = fixture(t)
  writeFileSync(join(bundle, 'web/assets/main.css'), 'changed')
  assert.throws(() => verifyDemoBundle(bundle, {}), /摘要不匹配/)
  manifest.files = fileInventory(join(bundle, 'web'))
  save()
  writeFileSync(join(bundle, 'web/stale.js'), 'stale')
  assert.throws(() => verifyDemoBundle(bundle, {}), /摘要不匹配/)
  rmSync(join(bundle, 'web/stale.js'))
  writeFileSync(join(bundle, 'web/index.html'), '<script src="/wrong/assets/main.js"></script>')
  manifest.files = fileInventory(join(bundle, 'web'))
  save()
  assert.throws(() => verifyDemoBundle(bundle, {}), /base 不匹配/)
  writeFileSync(join(bundle, 'web/index.html'), '<script src="/x/demo/assets/missing.js"></script>')
  manifest.files = fileInventory(join(bundle, 'web'))
  save()
  assert.throws(() => verifyDemoBundle(bundle, {}), /资源缺失/)
})

test('本地目录里的符号链接被拒绝', (t) => {
  const { bundle } = fixture(t)
  symlinkSync('/etc/passwd', join(bundle, 'web/leak'))
  assert.throws(() => verifyDemoBundle(bundle, {}), /符号链接/)
})

function buildFixture(t) {
  const { root } = fixture(t)
  const cache = join(root, 'wot-ui-hbuilderx-5.34.2026102909')
  const compiler = join(cache, 'HBuilderX')
  mkdirSync(compiler, { recursive: true })
  writeFileSync(join(compiler, '.wot-ui-ready'), 'ready')
  const moduleUrl = pathToFileURL(join(repoRoot, 'scripts/build-docs-x-demo.mjs')).href
  const code = `
    import { existsSync } from 'node:fs'
    import { withManagedSdk } from ${JSON.stringify(moduleUrl)}
    await withManagedSdk(() => {
      console.log('SDK_CALLBACK ' + JSON.stringify({
        sdkExists: existsSync(process.env.WOT_TEST_SDK),
        release: process.env.WOT_DOCS_RELEASE,
        nodeOptions: process.env.NODE_OPTIONS,
        repository: process.env.WOT_DOCS_REPOSITORY,
        sdkVersion: process.env.WOT_DOCS_SDK_VERSION,
        externalDist: process.env.WOT_X_WEB_DIST
      }))
      if (process.env.WOT_TEST_FAIL_X === 'true') throw new Error('compile failed')
    })
    console.log('SDK_DONE ' + existsSync(process.env.WOT_TEST_SDK))
  `
  const run = (extraEnv = {}) =>
    spawnSync(process.execPath, ['--input-type=module', '-e', code], {
      encoding: 'utf8',
      timeout: 10000,
      env: {
        ...process.env,
        TMPDIR: root,
        TMP: root,
        TEMP: root,
        GITHUB_REPOSITORY: '',
        WOT_DOCS_REPOSITORY: '',
        WOT_X_WEB_DIST: '/old-artifact/web',
        WOT_TEST_SDK: compiler,
        WOT_TEST_FAIL_X: 'false',
        ...extraEnv
      }
    })
  return { cache, run }
}

test('X 构建期间提供固定 SDK 和发布配置，结束后清理 SDK', (t) => {
  const { cache, run } = buildFixture(t)
  const result = run()
  assert.equal(result.status, 0, result.stderr)
  const demo = JSON.parse(
    result.stdout
      .split('\n')
      .find((line) => line.startsWith('SDK_CALLBACK '))
      .slice('SDK_CALLBACK '.length)
  )
  assert.equal(demo.sdkExists, true)
  assert.equal(demo.repository, repositoryIdentity({}, repoRoot))
  assert.equal(demo.sdkVersion, '5.34.2026102909')
  assert.equal(demo.externalDist, '')
  assert.equal(demo.release, 'true')
  assert.equal(demo.nodeOptions, '--max-old-space-size=2048')
  assert.equal(existsSync(cache), false)
  assert.match(result.stdout, /SDK_DONE false/)
})

test('X 编译失败时清理 SDK 并停止后续构建', (t) => {
  const { cache, run } = buildFixture(t)
  const result = run({ WOT_TEST_FAIL_X: 'true' })
  assert.notEqual(result.status, 0)
  assert.match(result.stderr, /compile failed/)
  assert.equal(existsSync(cache), false)
  assert.doesNotMatch(result.stdout, /SDK_DONE/)
})

test('Vercel 构建入口启用 SDK 摘要校验并清理临时 SDK', (t) => {
  const { root } = fixture(t)
  const { buildCommand, outputDirectory } = JSON.parse(readFileSync(join(repoRoot, 'vercel.json'), 'utf8'))
  assert.equal(buildCommand, 'pnpm build:docs:vercel')
  assert.equal(outputDirectory, 'docs/.vitepress/dist')

  const cache = join(root, 'wot-ui-hbuilderx-5.34.2026102909')
  const compiler = join(cache, 'HBuilderX')
  mkdirSync(join(compiler, 'plugins/about'), { recursive: true })
  mkdirSync(join(compiler, 'plugins/uniapp-cli-vite'))
  writeFileSync(join(compiler, '.wot-ui-ready'), 'ready')
  writeFileSync(join(compiler, 'plugins/about/package.json'), JSON.stringify({ version: sdk.version }))

  const [command, script] = buildCommand.split(' ')
  const result = spawnSync(command, [script], {
    cwd: repoRoot,
    encoding: 'utf8',
    timeout: 15000,
    env: {
      ...process.env,
      TMPDIR: root,
      TMP: root,
      TEMP: root,
      UNI_HBUILDERX_PLUGINS: '',
      WOT_X_WEB_DIST: '',
      WOT_DOCS_EDGEONE: '',
      WOT_DOCS_MANAGED_SDK: ''
    }
  })
  assert.equal(result.status, 1, result.error ?? result.stderr)
  assert.match(result.stderr, /本机 SDK 编译器摘要不符合配置/)
  assert.match(result.stdout, /DOCS_BUILD_MEMORY .*after-x-demo-and-sdk-cleanup/)
  assert.equal(existsSync(cache), false)
})

function siteFixture(t) {
  const { root, bundle, manifest } = fixture(t)
  const site = join(root, 'site')
  const put = (file, text) => {
    mkdirSync(dirname(join(site, file)), { recursive: true })
    writeFileSync(join(site, file), text)
  }
  put('.gitignore', 'dist/\n.edgeone/\n')
  put('package.json', '{"name":"docs-fixture","version":"2.4.0"}')
  put('source.txt', 'source\n')
  for (const file of ['demoCopy.ts', 'build-docs-x-demo.mjs']) {
    put(`scripts/${file}`, readFileSync(join(repoRoot, 'scripts', file)))
  }
  const prefixes = ['component', 'en-US/component', 'x/component', 'en-US/x/component', 'guide', 'en-US/guide', 'x/guide', 'en-US/x/guide']
  for (const prefix of prefixes) put(`docs/${prefix}/example.md`, '# Example')
  const git = (...args) => execFileSync('git', args, { cwd: site, encoding: 'utf8' }).trim()
  git('init', '--quiet')
  git('add', '.')
  git('-c', 'user.name=CI Fixture', '-c', 'user.email=fixture@example.invalid', '-c', 'commit.gpgsign=false', 'commit', '--quiet', '-m', 'fixture')
  const identity = checkoutIdentity(site)
  const dist = 'docs/.vitepress/dist'
  for (const prefix of prefixes) put(`${dist}/${prefix}/example.html`, '<h1>Example</h1>')
  for (const page of ['index.html', 'x/index.html', 'en-US/x/index.html']) {
    put(`${dist}/${page}`, '<script src="/assets/site.js"></script>')
  }
  put(`${dist}/assets/site.js`, 'export const site = true')
  put('dist/build/h5/index.html', '<script src="/demo/assets/main.js"></script>')
  put('dist/build/h5/assets/main.js', 'export const classic = true')
  cpSync(join(bundle, 'web'), join(site, dist, 'x/demo'), { recursive: true })
  put(`${dist}/x/demo/build-manifest.json`, JSON.stringify({ ...manifest, commit: identity.commit }))
  mkdirSync(join(site, '.edgeone'))
  put('.edgeone/build.json', '{}')
  const tsx = createRequire(import.meta.resolve('esno/package.json')).resolve('tsx')
  const run = (extraEnv = {}) =>
    spawnSync(process.execPath, ['--import', tsx, join(site, 'scripts/demoCopy.ts')], {
      cwd: site,
      encoding: 'utf8',
      timeout: 10000,
      env: { ...process.env, WOT_DOCS_RELEASE: 'true', WOT_DOCS_EDGEONE: 'true', ...extraEnv }
    })
  return { site, dist, put, run, identity }
}

test('现有 Demo 复制入口完成全站校验并生成部署清单', (t) => {
  const { site, dist, run, identity } = siteFixture(t)
  const result = run()
  assert.equal(result.status, 0, result.stderr)
  const manifest = JSON.parse(readFileSync(join(site, dist, 'deployment-manifest.json'), 'utf8'))
  assert.equal(manifest.commit, identity.commit)
  assert.equal(manifest.sourceDirty, false)
  assert.equal(manifest.version, '2.4.0')
  assert.equal(existsSync(join(site, dist, 'demo/assets/main.js')), true)
  assert.match(result.stdout, /after-complete-docs-build/)
})

test('Vercel 的无 Git 源码快照使用完整的部署提交信息校验产物', (t) => {
  const { site, dist, run, identity } = siteFixture(t)
  rmSync(join(site, '.git'), { recursive: true })
  const result = run(vercelEnv(identity.commit))
  assert.equal(result.status, 0, result.stderr)
  const manifest = JSON.parse(readFileSync(join(site, dist, 'deployment-manifest.json'), 'utf8'))
  assert.equal(manifest.commit, identity.commit)
  assert.equal(manifest.sourceDirty, false)
  assert.match(result.stdout, /DOCS_BUILD_MEMORY .*after-complete-docs-build/)
  assert.match(run(vercelEnv(commit)).stderr, /文档与 X Demo 的源码 SHA 不一致/)
  assert.match(run(vercelEnv('')).stderr, /Vercel 构建缺少有效的 GitHub 仓库或完整提交 SHA/)
  assert.match(run({ ...vercelEnv(identity.commit), VERCEL_GIT_REPO_SLUG: '' }).stderr, /Vercel 构建缺少有效的 GitHub 仓库或完整提交 SHA/)
})

test('最终检查拒绝损坏资源、缺失入口和未提交源码', (t) => {
  const { site, dist, put, run } = siteFixture(t)
  put(`${dist}/x/demo/assets/main.js`, 'changed')
  let result = run()
  assert.notEqual(result.status, 0)
  assert.match(result.stderr, /最终站点 X Demo 资源损坏/)
  put(`${dist}/x/demo/assets/main.js`, 'export const demo = true')
  rmSync(join(site, dist, 'x/index.html'))
  result = run()
  assert.notEqual(result.status, 0)
  assert.match(result.stderr, /x\/index\.html/)
  put(`${dist}/x/index.html`, '<script src="/assets/site.js"></script>')
  put('source.txt', 'changed source\n')
  result = run()
  assert.notEqual(result.status, 0)
  assert.match(result.stderr, /未提交源码改动/)
  assert.equal(existsSync(join(site, dist, 'deployment-manifest.json')), false)
})
