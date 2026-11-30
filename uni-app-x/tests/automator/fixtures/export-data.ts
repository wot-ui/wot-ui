/** Web 返回 data URL，App/微信返回本地文件；统一转成测试可校验的 base64。 */
export function readExportedImageBase64(value: string): Promise<string> {
  const dataUrl = value.trim()
  if (dataUrl.startsWith('data:image/')) {
    const comma = dataUrl.indexOf(',')
    if (comma < 0) return Promise.reject(new Error('图片 data URL 缺少内容'))
    return Promise.resolve(dataUrl.slice(comma + 1))
  }
  return new Promise((resolve, reject) => {
    uni.getFileSystemManager().readFile({
      filePath: dataUrl,
      encoding: 'base64',
      success: (data) => resolve(String(data.data)),
      fail: (error) => reject(new Error(String(error.errMsg)))
    })
  })
}
