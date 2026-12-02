import fs from 'node:fs'
import path from 'node:path'

const root = path.resolve(__dirname, '..')
const source = path.join(root, 'uni-app/src/uni_modules/wot-ui')
const output = path.join(root, 'lib')
// 先完成独立制品，再替换上次的包，避免把已删除的组件带入发布。
const staging = fs.mkdtempSync(path.join(root, '.lib-build-'))
try {
  fs.cpSync(source, staging, {
    recursive: true,
    filter: (file) => path.basename(file) !== 'node_modules' && (path.extname(file).toLowerCase() !== '.md' || path.basename(file) === 'changelog.md')
  })
  const readme = fs.readFileSync(path.join(root, 'README.md'), 'utf8')
  fs.writeFileSync(
    path.join(staging, 'README.md'),
    readme.replaceAll('./.github/images/', 'https://raw.githubusercontent.com/wot-ui/wot-ui/main/.github/images/')
  )
  fs.copyFileSync(path.join(root, 'LICENSE'), path.join(staging, 'LICENSE'))
  fs.rmSync(output, { recursive: true, force: true })
  fs.renameSync(staging, output)
} finally {
  fs.rmSync(staging, { recursive: true, force: true })
}
