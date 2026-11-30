import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { checkPackage } from './check-package'
import { checkGeneratedAssets } from '../theme/generate-assets'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..')
const source = path.join(root, 'uni-app-x/uni_modules/wot-ui-x')
const output = path.join(root, 'uni-app-x/unpackage/release/uni_modules/wot-ui-x')
checkGeneratedAssets(source, root)
checkPackage(source)
// 输出目录固定且不包含源文件，重复打包不保留过期组件。
fs.rmSync(output, { recursive: true, force: true })
fs.mkdirSync(path.dirname(output), { recursive: true })
fs.cpSync(source, output, { recursive: true })
const count = checkPackage(output)
console.log(`已生成独立 uni_modules 制品（${count} 个文件）：${output}`)
