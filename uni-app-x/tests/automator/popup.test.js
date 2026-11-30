const { testCase, openFixture, waitText, captureAfterEach } = require('./helpers/page')

async function closePopup(page) {
  // Vapor 返回渲染后的节点；保留其他平台的自定义组件查询路径。
  const wrapper = await page.$('.wd-popup-wrapper')
  let close = wrapper ? await wrapper.$('.wd-icon') : null
  if (!close) {
    const popup = await page.$('wd-popup')
    const portal = await popup.$('wd-root-portal')
    const content = await portal.$('popup-content')
    const transition = await content.$('wd-transition')
    const icon = await transition.$('wd-icon')
    close = await icon.$('.wd-icon')
  }
  expect(close).not.toBeNull()
  await close.tap()
}

describe('Popup 目标页面冒烟', () => {
  captureAfterEach('popup')
  testCase('[popup.close] 打开并点击关闭图标，完成进出场与滚动锁释放', async () => {
    const page = await openFixture('popup')
    await (await page.$('#open-popup')).tap()
    await waitText(page, '#popup-state', 'open:true;entered:1;left:0;closed:0;locked:true')
    await closePopup(page)
    await waitText(page, '#popup-state', 'open:false;entered:1;left:1;closed:1;locked:false')
  })

  testCase('[popup.repeat] 连续开关三次，每次生命周期只触发一次并释放滚动锁', async () => {
    const page = await openFixture('popup')
    for (let count = 1; count <= 3; count++) {
      await (await page.$('#open-popup')).tap()
      await waitText(page, '#popup-state', `open:true;entered:${count};left:${count - 1};closed:${count - 1};locked:true`)
      await closePopup(page)
      await waitText(page, '#popup-state', `open:false;entered:${count};left:${count};closed:${count};locked:false`)
    }
  })
})
