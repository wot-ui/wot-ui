import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'

// 兼容历史日志中 patch 使用三级标题、minor 使用二级标题的格式。
export function releaseNotes(log: string, version: string) {
  const headings = [...log.matchAll(/^#{2,3} \[?(\d+\.\d+\.\d+(?:-[\w.-]+)?)(?=\]|\s|$).*$/gm)]
  const index = headings.findIndex((heading) => heading[1] === version)
  assert(index >= 0, '更新日志缺少版本：' + version)
  return log.slice(headings[index].index, headings[index + 1]?.index).trim()
}

export function notesForTag(tag: string) {
  assert(/^v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(tag), '请指定正式版标签')
  const git = (...args: string[]) => execFileSync('git', args, { encoding: 'utf8' }).trim()
  const ref = 'refs/tags/' + tag
  assert.equal(git('cat-file', '-t', ref), 'tag', '需要附注标签')
  assert.equal(git('rev-parse', ref + '^{}'), git('rev-parse', 'HEAD'), '检出提交与标签不一致')
  const { version } = JSON.parse(fs.readFileSync('package.json', 'utf8'))
  assert.equal(tag, 'v' + version, '标签与根版本不一致')
  return releaseNotes(fs.readFileSync('CHANGELOG.md', 'utf8'), version)
}
