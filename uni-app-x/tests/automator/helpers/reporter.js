const fs = require('node:fs')
const path = require('node:path')

// 不依赖插件日志语言或全局报告目录；报告只属于当前独立工程。
module.exports = class WotAutomatorReporter {
  constructor(globalConfig) {
    this.root = globalConfig.rootDir
  }

  onRunComplete(_contexts, results) {
    const output = path.join(this.root, '.automator', 'report.json')
    const report = {
      startedAt: results.startTime,
      completedAt: Date.now(),
      total: results.numTotalTests,
      passed: results.numPassedTests,
      failed: results.numFailedTests,
      pending: results.numPendingTests,
      todo: results.numTodoTests,
      failedSuites: results.numFailedTestSuites,
      suites: results.testResults.map((suite) => ({
        file: path.relative(this.root, suite.testFilePath).split(path.sep).join('/'),
        failureMessage: suite.failureMessage || null,
        assertions: suite.testResults.map((test) => ({ name: test.fullName, status: test.status, failureMessages: test.failureMessages }))
      }))
    }
    fs.mkdirSync(path.dirname(output), { recursive: true })
    fs.writeFileSync(`${output}.tmp`, JSON.stringify(report, null, 2))
    fs.renameSync(`${output}.tmp`, output)
  }
}
