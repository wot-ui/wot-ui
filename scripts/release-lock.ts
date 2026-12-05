import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'

// update-ref 的旧值比较让所有 worktree 共享同一把锁，也避免两个恢复进程同时操作工作区。
const ref = 'refs/wot-ui/release-lock'

interface Owner {
  pid: number
  host: string
  worktree: string
  head: string
  tag: string
  files: string[]
}

function git(...args: string[]) {
  return execFileSync('git', args, { encoding: 'utf8' }).trimEnd()
}

function currentLock() {
  return git('for-each-ref', '--format=%(objectname)', ref)
}

function ownerOf(id: string): Owner {
  return JSON.parse(git('cat-file', 'blob', id))
}

function claim(owner: Owner, previous: string) {
  const id = execFileSync('git', ['hash-object', '-w', '--stdin'], { input: JSON.stringify(owner), encoding: 'utf8' }).trim()
  git('update-ref', ref, id, previous)
  return id
}

function describe(owner: Owner) {
  return `${owner.worktree}，${owner.host} PID ${owner.pid}，起始提交 ${owner.head}，目标 ${owner.tag}`
}

export function checkReleaseLock() {
  const id = currentLock()
  if (id) throw new Error('存在发布锁：' + describe(ownerOf(id)) + '。若进程已退出，请在原工作树运行 pnpm release-tag --recover')
}

export function acquireReleaseLock(head: string, tag: string, files: string[]) {
  checkReleaseLock()
  return claim({ pid: process.pid, host: os.hostname(), worktree: fs.realpathSync('.'), head, tag, files }, '')
}

export function unlockRelease(id: string) {
  git('update-ref', '-d', ref, id)
}

function processIsRunning(pid: number) {
  try {
    process.kill(pid, 0)
    return true
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ESRCH') return false
    throw error
  }
}

function stashReleaseFiles(owner: Owner) {
  const changed = new Set([
    ...git('diff', '--no-renames', '--name-only', '-z').split('\0'),
    ...git('diff', '--cached', '--no-renames', '--name-only', '-z').split('\0'),
    ...git('ls-files', '--others', '--exclude-standard', '-z').split('\0')
  ])
  const files = owner.files.filter((file) => changed.has(file))
  if (!files.length) return

  // stash 按路径清理时要求文件仍在索引或工作区中。先将已暂存的删除转回工作区删除。
  const deleted = git('diff', '--cached', '--no-renames', '--diff-filter=D', '--name-only', '-z')
    .split('\0')
    .filter((file) => files.includes(file) && !fs.existsSync(file))
  if (deleted.length) git('--literal-pathspecs', 'restore', '--staged', '--', ...deleted)
  git('--literal-pathspecs', 'stash', 'push', '--include-untracked', '-m', 'interrupted release ' + owner.tag, '--', ...files)
  console.log('发布文件的改动已保存到 git stash：' + git('rev-parse', 'refs/stash'))
}

export function recoverRelease() {
  const id = currentLock()
  if (!id) return console.log('没有待恢复的发布锁')
  const owner = ownerOf(id)
  assert(owner.host === os.hostname() && owner.worktree === fs.realpathSync('.'), '请在原主机和工作树恢复：' + describe(owner))
  assert(!processIsRunning(owner.pid), '发布进程仍在运行：' + describe(owner))
  const recovery = claim({ ...owner, pid: process.pid }, id)
  if (git('rev-parse', 'HEAD') === owner.head) {
    stashReleaseFiles(owner)
  } else {
    console.log('HEAD 已变化，保留当前提交和文件。请核对发布提交，若标签缺失可运行 pnpm release-tag --recover-tag ' + owner.tag + '。')
  }
  unlockRelease(recovery)
  console.log('已解除发布锁')
}
