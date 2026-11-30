module.exports = {
  ignorePatterns: [
    'unpackage/**',
    // 已封存的原始证据保留当时字节；实际脚本、页面和测试继续接受检查。
    'tasks/2026-11-10-precompiled-theme/evidence/default-cases/run-negative-cases.ts',
    'tasks/2026-11-10-precompiled-theme/evidence/default-cases/runner-before-quote-fix.ts',
    'tasks/2026-11-10-precompiled-theme/evidence/theme-docs/portal.uvue'
  ],
  overrides: [
    {
      files: ['*.vue', '*.uvue'],
      processor: 'vue/.vue',
      parser: 'vue-eslint-parser',
      parserOptions: { parser: '@typescript-eslint/parser', extraFileExtensions: ['.uvue'] },
      rules: { 'prettier/prettier': ['error', { parser: 'vue' }] }
    }
  ]
}
