import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { writeGeneratedAssets } from '../write-generated-assets'

test('只读检查不改动文件；稳定输入不重复写入', () => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'wot-assets-'))
  try {
    const target = path.join(temp, 'module')
    assert.throws(() => writeGeneratedAssets(target, { 'styles/generated.ts': 'next' }, true), /过期或缺失/)
    assert.equal(fs.existsSync(target), false)
    assert.equal(writeGeneratedAssets(target, { 'styles/generated.ts': 'next' }), 1)
    const time = fs.statSync(path.join(target, 'styles/generated.ts')).mtimeMs
    assert.equal(writeGeneratedAssets(target, { 'styles/generated.ts': 'next' }), 0)
    assert.equal(fs.statSync(path.join(target, 'styles/generated.ts')).mtimeMs, time)
    assert.throws(() => writeGeneratedAssets(target, { 'styles/generated.ts': 'bad' }, true), /过期或缺失/)
    assert.equal(fs.readFileSync(path.join(target, 'styles/generated.ts'), 'utf8'), 'next')
  } finally {
    fs.rmSync(temp, { recursive: true, force: true })
  }
})

test('提交中途失败恢复既有生成物且删除本次新增文件', (context) => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'wot-assets-rollback-'))
  const target = path.join(temp, 'module')
  fs.mkdirSync(target)
  fs.writeFileSync(path.join(target, 'old.txt'), 'original')
  const rename = fs.renameSync
  let writes = 0
  const mock = context.mock.method(fs, 'renameSync', (...args: Parameters<typeof fs.renameSync>) => {
    if (++writes === 3) throw new Error('injected disk failure')
    return rename(...args)
  })
  try {
    assert.throws(() => writeGeneratedAssets(target, { 'old.txt': 'changed', 'new.txt': 'new', 'last.txt': 'last' }), /injected disk failure/)
    assert.equal(fs.readFileSync(path.join(target, 'old.txt'), 'utf8'), 'original')
    assert.deepEqual(fs.readdirSync(target), ['old.txt'])
    assert.deepEqual(fs.readdirSync(temp), ['module'])
  } finally {
    mock.mock.restore()
    fs.rmSync(temp, { recursive: true, force: true })
  }
})

test('错误路径或非普通文件在任何提交前失败', () => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'wot-assets-invalid-'))
  try {
    fs.writeFileSync(path.join(temp, 'old.txt'), 'original')
    fs.mkdirSync(path.join(temp, 'directory'))
    assert.throws(() => writeGeneratedAssets(temp, { 'old.txt': 'changed', directory: 'bad' }), /普通文件/)
    assert.throws(() => writeGeneratedAssets(temp, { '../escape.txt': 'bad' }), /越界/)
    assert.equal(fs.readFileSync(path.join(temp, 'old.txt'), 'utf8'), 'original')
    assert.equal(fs.existsSync(path.join(temp, '../escape.txt')), false)
  } finally {
    fs.rmSync(temp, { recursive: true, force: true })
  }
})
