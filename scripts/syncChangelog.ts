import path from 'node:path'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'

export const changelogTargets = ['uni-app/src/uni_modules/wot-ui/changelog.md', 'docs/guide/changelog.md', 'docs/en-US/guide/changelog.md']

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  const content = readFileSync('CHANGELOG.md', 'utf8')
  mkdirSync('docs/en-US/guide', { recursive: true })
  for (const target of changelogTargets) writeFileSync(target, content)
  console.log('Changelog 同步成功')
}
