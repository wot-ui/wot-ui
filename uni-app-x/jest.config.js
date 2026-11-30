// HBuilder 自动化插件通过 --env / --globalTeardown 指定匹配 SDK 的 uni-automator。
// 不从根工程解析旧版 @dcloudio/uni-automator。
const fs = require('node:fs')
const path = require('node:path')
const selection = path.join(__dirname, '.automator', 'selection.json')
const selected = fs.existsSync(selection) ? JSON.parse(fs.readFileSync(selection, 'utf8')) : null
const suites = selected ? selected.suites : ['button', 'popup', 'tabs', 'input']

module.exports = {
  rootDir: __dirname,
  testMatch: suites.map((suite) => `<rootDir>/tests/automator/${suite}.test.js`),
  testTimeout: 30000,
  maxWorkers: 1,
  moduleFileExtensions: ['js', 'json'],
  testPathIgnorePatterns: ['/node_modules/', '/unpackage/'],
  reporters: ['default', '<rootDir>/tests/automator/helpers/reporter.js']
}
