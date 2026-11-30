// 合成 setup 上下文，只模拟控制器通道，不模拟 Vue 或原生渲染。
const channelKey = 'fixture-classic-toast'
let currentContext

exports.withContext = (context, callback) => {
  const previous = currentContext
  currentContext = context
  try {
    return callback()
  } finally {
    currentContext = previous
  }
}

exports.useToast = () => {
  if (!currentContext) throw new Error('Fixture requires a setup context')
  const state = { message: '' }
  currentContext.set(channelKey, state)
  return { show(message) { state.message = message } }
}

exports.readToast = (context) => context.get(channelKey) ?? null
