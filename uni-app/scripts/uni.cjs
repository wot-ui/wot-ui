const path = require('node:path')
const { parseArgs } = require('node:util')
const project = path.resolve(__dirname, '..')
const workspace = path.dirname(project)
const args = process.argv.slice(2)
const { values } = parseArgs({
  args,
  strict: false,
  allowPositionals: true,
  options: {
    platform: { type: 'string', short: 'p', default: 'h5' },
    watch: { type: 'boolean', short: 'w' },
    outDir: { type: 'string' },
    subpackage: { type: 'string' },
    plugin: { type: 'string' }
  }
})

process.chdir(project)
process.env.VITE_ROOT_DIR ||= project
process.env.UNI_INPUT_DIR ||= path.join(project, 'src')

// SDK 从子包发现平台插件，根命令和发布脚本继续共用工作区 dist。
if (!process.env.UNI_OUTPUT_DIR && !values.outDir) {
  const customScripts = require(path.join(process.env.VITE_ROOT_DIR, 'package.json'))['uni-app']?.scripts
  const target = values.platform || 'h5'
  const aliases = { web: 'h5', 'app-plus': 'app', 'app-android': 'app', 'app-ios': 'app' }
  const platform = process.env.UNI_SUB_PLATFORM || customScripts?.[process.env.UNI_SCRIPT || target]?.env?.UNI_PLATFORM || aliases[target] || target
  const build = args[0] === 'build'
  const output = path.join(workspace, 'dist', build && !values.watch ? 'build' : 'dev', platform)
  if (build) {
    process.argv.push('--outDir', output)
  } else {
    process.env.UNI_OUTPUT_DIR = path.join(output, values.subpackage || process.env.UNI_SUBPACKGE || '', values.plugin || '')
  }
}

require('@dcloudio/vite-plugin-uni/bin/uni.js')
