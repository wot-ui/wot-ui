const fs = require('node:fs')
const path = require('node:path')
const { execFileSync } = require('node:child_process')

function countColor(bytes, expected, region) {
  const output = execFileSync(
    'python3',
    [path.join(__dirname, 'screenshot-color.py'), ...expected.map(String), ...(region ? [JSON.stringify(region)] : [])],
    {
      input: bytes,
      timeout: 10000,
      maxBuffer: 1024 * 1024
    }
  )
  return JSON.parse(output.toString('utf8'))
}

async function screenshotColor(name, color, region) {
  const directory = path.resolve(__dirname, '../../../.automator/screenshots')
  fs.mkdirSync(directory, { recursive: true })
  const file = path.join(directory, `${name}-${Date.now()}.png`)
  await program.screenshot({ path: file })
  const result = countColor(fs.readFileSync(file), color, region)
  console.log('screenshot color', JSON.stringify({ file: path.basename(file), color, ...result }))
  return result
}

module.exports = { countColor, screenshotColor }
