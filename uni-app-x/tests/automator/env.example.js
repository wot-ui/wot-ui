// 由 prepare 复制到独立工程的 env.js，官方插件会写入所选设备和基座路径。
// 对应插件 5.6.0 的 src/template/env.js；不包含本机路径或签名信息。
module.exports = {
  'is-custom-runtime': false,
  UNI_TEST_CUSTOM_ENV: {},
  compile: true,
  h5: { options: { headless: true }, executablePath: '' },
  'mp-weixin': { port: 9420, launch: true, teardown: 'disconnect', remote: false, executablePath: '' },
  'app-plus': {
    version: '',
    android: { id: '', executablePath: '' },
    ios: { id: '', executablePath: '' },
    'uni-app-x': {
      version: '',
      android: { id: '', executablePath: '', package: '' },
      ios: { id: '', executablePath: '', package: '' }
    }
  }
}
