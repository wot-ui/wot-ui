import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { notesForTag, releaseNotes } from './release-notes'
import { moduleDigest } from './wot-ui-x/release/check-css-rollout'
import { release } from './release'
import { acquireReleaseLock, checkReleaseLock, recoverRelease, unlockRelease } from './release-lock'
import { changelogTargets } from './syncChangelog'

const ui = 'uni-app/src/uni_modules/wot-ui'
const x = 'uni-app-x/uni_modules/wot-ui-x'
const manifests = ['package.json', ui + '/package.json', x + '/package.json', 'packages/vitepress-theme/package.json']
const git = (...args: string[]) => execFileSync('git', args, { encoding: 'utf8' }).trim()
const read = (file: string) => fs.readFileSync(file, 'utf8')
const yes = async () => true

function write(file: string, content: string) {
  fs.mkdirSync(dirname(file), { recursive: true })
  fs.writeFileSync(file, content)
}

function commit() {
  git('add', '.')
  git('commit', '-qm', '自由格式的开发提交')
}

function note(id: string, packages: string, summary: string) {
  write('.changeset/' + id + '.md', '---\n' + packages + '\n---\n\n' + summary + '\n')
}

function checkVersion(version: string) {
  for (const file of manifests) assert.equal(JSON.parse(read(file)).version, version)
  for (const file of changelogTargets) assert.equal(read(file), read('CHANGELOG.md'))
  assert.ok(git('cat-file', '-p', 'v' + version).includes('Wot-X-SHA256: ' + moduleDigest(x)))
  assert.equal(git('status', '--porcelain'), '')
  return releaseNotes(read('CHANGELOG.md'), version)
}

test('历史版本标题与新版分组均可提取', () => {
  const log = '## [2.6.0](url)\n### uni-app x\n- 新功能\n\n### [2.5.1](url)\n旧记录\n## [2.5.0](url)'
  assert.equal(releaseNotes(log, '2.5.1'), '### [2.5.1](url)\n旧记录')
  assert.throws(() => releaseNotes(log, '2.5.2'))
})

test('Changesets 统一升版、保留真实范围并恢复失败的发布', async () => {
  const cwd = process.cwd()
  const directory = fs.mkdtempSync(join(tmpdir(), 'wot-release-'))
  process.chdir(directory)
  try {
    git('init', '-qb', 'main')
    git('config', 'user.email', 'test@example.org')
    git('config', 'user.name', 'test')
    git('config', 'commit.gpgsign', 'false')
    git('config', 'tag.gpgsign', 'false')
    for (const file of ['pnpm-workspace.yaml', '.changeset/config.json', 'docs/package.json', 'uni-app/package.json', 'uni-app-x/package.json']) {
      write(file, read(join(cwd, file)))
    }
    for (const file of manifests) {
      const pkg = JSON.parse(read(join(cwd, file)))
      pkg.version = '2.5.1'
      if (file === 'package.json') {
        pkg.scripts = { 'build:theme-vars': 'node -v', lint: 'node -v', 'check:release:x': 'node check.cjs' }
      }
      write(file, JSON.stringify(pkg))
    }
    write('.gitignore', 'unpackage/\nfail-check\n')
    write(
      'check.cjs',
      `const fs = require('fs')
if (process.env.WOT_TEST_INTERRUPT === 'check') {
  process.kill(Number(process.env.WOT_TEST_RELEASE_PID), 'SIGKILL')
  process.exit(0)
}
if (fs.existsSync('fail-check')) process.exit(1)
fs.cpSync('${x}', 'uni-app-x/unpackage/release/uni_modules/wot-ui-x', { recursive: true })`
    )
    for (const file of ['CHANGELOG.md', ...changelogTargets]) write(file, '# 更新日志 \n\n### 2.5.1\n历史记录\n')
    write(x + '/changelog.md', '# 0.1.0-alpha.0\nX 历史\n')
    write(ui + '/components/wd-config-provider/theme-vars.ts', 'export {}')
    commit()
    git('tag', 'v2.5.1')
    await assert.rejects(release('latest', yes), /没有待发布/)
    note('tabs', '"@wot-ui/x": patch', '修复 Tabs 横向滚动')
    commit()
    await release('alpha', async () => false)
    assert.equal(git('status', '--porcelain'), '')
    write('fail-check', '')
    await assert.rejects(release('latest', yes), /check:release:x/)
    assert.equal(git('status', '--porcelain'), '')
    assert.equal(git('tag', '--list', 'v2.5.2'), '')
    fs.unlinkSync('fail-check')
    await release('latest', yes)
    const single = checkVersion('2.5.2')
    assert.equal(notesForTag('v2.5.2'), single)
    assert.throws(() => notesForTag('v2.5.1'), /附注标签/)
    assert.ok(!read(x + '/package.json').includes('\n'), '发行清单必须保留原始排版')
    assert.match(single, /### uni-app x\n/)
    assert.doesNotMatch(single, /### uni-app\n|文档主题|两端共用|历史记录/)
    assert.ok(!fs.existsSync('.changeset/tabs.md'))
    assert.match(read(x + '/changelog.md'), /X 历史/)

    write('docs/component/tabs.md', '$LOWEST_VERSION$')
    note('size', '"@wot-ui/ui": minor\n"@wot-ui/x": minor', '新增尺寸')
    commit()
    await release('beta', yes)
    assert.match(checkVersion('2.6.0-beta.0'), /### 两端共用/)
    assert.equal(read('docs/component/tabs.md'), '$LOWEST_VERSION$')
    await assert.rejects(release('beta', yes), /没有待发布/)
    note('theme', '"@wot-ui/vitepress-theme": patch', '修复文档样式')
    commit()
    await release('beta', yes)
    assert.doesNotMatch(checkVersion('2.6.0-beta.1'), /新增尺寸/)
    await release('rc', yes)
    const candidate = checkVersion('2.6.0-rc.2')
    assert.match(candidate, /新增尺寸/)
    assert.match(candidate, /修复文档样式/)
    await assert.rejects(release('rc', yes), /没有待发布/)
    write('fail-check', '')
    await assert.rejects(release('latest', yes), /check:release:x/)
    assert.equal(git('status', '--porcelain'), '')
    fs.unlinkSync('fail-check')
    await release('latest', yes)
    const stable = checkVersion('2.6.0')
    assert.match(stable, /compare\/v2\.5\.2\.\.\.v2\.6\.0\)/)
    for (const name of ['uni-app', 'uni-app-x', 'docs']) {
      const file = name + '/package.json'
      assert.equal(read(file), read(join(cwd, file)))
    }
    assert.throws(() => notesForTag('v2.5.2'), /检出提交/)
    assert.throws(() => notesForTag('v2.6.0-beta.1'), /正式版/)
    assert.equal(stable.split('新增尺寸').length, 2)
    assert.match(stable, /### 文档主题/)
    assert.doesNotMatch(read(x + '/changelog.md'), /修复文档样式/)
    assert.equal(read('docs/component/tabs.md'), '2.6.0')
    assert.ok(!fs.existsSync('.changeset/pre.json'))
    assert.match(read('CHANGELOG.md'), /历史记录/)

    const previousXLog = read(x + '/changelog.md')
    note('remove', '"@wot-ui/ui": major', '移除旧属性\n\n请迁移到新属性。')
    commit()
    await release('latest', yes)
    const classic = checkVersion('3.0.0')
    assert.match(classic, /### uni-app\n/)
    assert.match(classic, /\n\n {2}请迁移到新属性/)
    assert.equal(read(x + '/changelog.md'), previousXLog)

    note('race', '"@wot-ui/x": patch', '修复样式')
    commit()
    const head = git('rev-parse', 'HEAD')
    const sibling = join(directory, 'unpackage', 'worktree')
    git('worktree', 'add', '--detach', sibling, head)
    const lock = acquireReleaseLock(head, 'v3.0.1', [])
    assert.throws(recoverRelease, /发布进程仍在运行/)
    process.chdir(sibling)
    await assert.rejects(release('latest', yes), /存在发布锁/)
    assert.throws(recoverRelease, /原主机和工作树/)
    process.chdir(directory)
    unlockRelease(lock)

    // 在 X 检查中强制结束真正持锁的父进程，此时版本和日志已写入，提交尚未创建。
    const loader = createRequire(createRequire(__filename).resolve('esno/package.json')).resolve('tsx/cjs')
    const script = join(cwd, 'scripts/release.ts')
    const cli = (...args: string[]) => execFileSync(process.execPath, ['--require', loader, script, ...args], { encoding: 'utf8', stdio: 'pipe' })
    const interrupted = (channel: string, stage: 'check' | 'commit') =>
      execFileSync(process.execPath, [
        '--require',
        loader,
        '-e',
        `process.env.WOT_TEST_RELEASE_PID = String(process.pid)
         process.env.WOT_TEST_INTERRUPT = process.argv[4]
         require(process.argv[2]).release(process.argv[3], async () => true)`,
        'release-test',
        script,
        channel,
        stage
      ])
    assert.throws(() => interrupted('beta', 'check'), { signal: 'SIGKILL' })
    assert.ok(fs.existsSync('.changeset/pre.json'))
    assert.equal(JSON.parse(read('package.json')).version, '3.0.1-beta.0')
    await assert.rejects(release('beta', yes), /--recover/)
    fs.appendFileSync('CHANGELOG.md', '中断后手动编辑')
    fs.unlinkSync(changelogTargets[0])
    git('add', '-u', '--', changelogTargets[0])
    write('unrelated.md', '保留暂存内容')
    git('add', 'unrelated.md')
    recoverRelease()
    assert.equal(git('rev-parse', 'HEAD'), head)
    assert.equal(git('status', '--porcelain'), 'A  unrelated.md')
    assert.equal(git('show', ':unrelated.md'), '保留暂存内容')
    assert.match(git('show', 'stash@{0}:CHANGELOG.md'), /中断后手动编辑/)
    assert.ok(!fs.existsSync('.changeset/pre.json'))
    assert.equal(JSON.parse(read('package.json')).version, '3.0.0')
    commit()
    const retryHead = git('rev-parse', 'HEAD')
    await assert.rejects(
      release('latest', async () => {
        git('tag', 'v3.0.1')
        return true
      }),
      /标签已存在/
    )
    assert.equal(git('rev-parse', 'HEAD'), retryHead)
    assert.equal(git('status', '--porcelain'), '')
    await release('beta', yes)
    checkVersion('3.0.1-beta.0')

    // Git 已更新 HEAD，但发布进程还没机会创建标签。
    note('promote', '"@wot-ui/ui": minor', '新增属性')
    commit()
    const hook = '.git/hooks/post-commit'
    git('config', 'core.hooksPath', '.git/hooks')
    write(hook, '#!/bin/sh\nif [ "$WOT_TEST_INTERRUPT" = commit ]; then kill -KILL "$WOT_TEST_RELEASE_PID"; fi\n')
    fs.chmodSync(hook, 0o755)
    assert.throws(() => interrupted('latest', 'commit'), { signal: 'SIGKILL' })
    const releaseHead = git('rev-parse', 'HEAD')
    const tag = 'v3.1.0'
    assert.equal(git('tag', '--list', tag), '')
    assert.ok(!fs.existsSync('.changeset/promote.md'))
    assert.match(cli('--recover'), /--recover-tag v3\.1\.0/)
    const artifact = 'uni-app-x/unpackage/release/uni_modules/wot-ui-x'
    const digest = moduleDigest(artifact)
    fs.rmSync(artifact, { recursive: true })
    assert.throws(() => cli('--recover-tag', 'v3.1.1'), /版本不匹配/)
    checkReleaseLock()

    // 在 Git 真正准备写入标签时，从另一个工作树确认共享锁仍存在。
    const transactionHook = '.git/hooks/reference-transaction'
    write(
      transactionHook,
      `#!/bin/sh
if [ "$1" = prepared ] && grep -q ' refs/tags/v3.1.0$'; then
  git -C unpackage/worktree rev-parse --verify refs/wot-ui/release-lock > unpackage/tag-lock || exit 1
fi
`
    )
    fs.chmodSync(transactionHook, 0o755)
    cli('--recover-tag', tag)
    assert.ok(read('unpackage/tag-lock').trim())
    checkReleaseLock()
    assert.equal(git('rev-parse', 'HEAD'), releaseHead)
    assert.equal(git('rev-parse', tag + '^{commit}'), releaseHead)
    assert.equal(git('cat-file', '-t', tag), 'tag')
    assert.equal(git('for-each-ref', '--format=%(contents)', 'refs/tags/' + tag), 'chore(release): 3.1.0\n\nWot-X-SHA256: ' + digest)
    assert.match(checkVersion('3.1.0'), /新增属性/)
    assert.throws(() => cli('--recover-tag', tag), /标签已存在/)

    git('commit', '--allow-empty', '-m', 'chore(repo): release 3.1.0')
    assert.throws(() => cli('--recover-tag', tag), /唯一有效的 X 验收摘要/)
    const duplicate = 'Wot-X-SHA256: ' + digest
    git('commit', '--allow-empty', '-m', 'chore(repo): release 3.1.0', '-m', duplicate + '\n' + duplicate)
    assert.throws(() => cli('--recover-tag', tag), /唯一有效的 X 验收摘要/)
    assert.equal(git('rev-parse', tag + '^{commit}'), releaseHead)
  } finally {
    process.chdir(cwd)
    fs.rmSync(directory, { recursive: true, force: true })
  }
})
