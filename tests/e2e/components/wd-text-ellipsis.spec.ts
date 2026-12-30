import type { Locator, Page } from '@playwright/test'
import { test, expect } from '../fixtures/test'
import { demoItem, openDemo, t } from '../helpers/demo'

interface EllipsisState {
  /** 内容区按实际行高折算的行数。 */
  lines: number
  /** 正文（不含操作文字）。 */
  body: string
  /** 可见操作的文字；测量中的隐藏操作不计入。 */
  action: string | null
  expanded: string | null
  /** 正文最后一个字与操作是否重叠；无操作时为 null。 */
  overlap: boolean | null
}

function readState(root: Locator): Promise<EllipsisState> {
  return root.evaluate((element) => {
    const content = element.querySelector('.wd-text-ellipsis__content') as HTMLElement
    const text = content.querySelector('.wd-text-ellipsis__text') as HTMLElement
    const lineHeight = parseFloat(getComputedStyle(text).lineHeight)
    const actionNode = content.querySelector('.wd-text-ellipsis__action') as HTMLElement | null
    const actionText = actionNode ? actionNode.textContent || '' : ''
    const full = content.textContent || ''
    const body = actionNode && full.endsWith(actionText) ? full.slice(0, full.length - actionText.length) : full
    const action = actionNode && !actionNode.classList.contains('is-measuring') ? actionNode : null
    let overlap: boolean | null = null
    if (action) {
      const walker = document.createTreeWalker(content, NodeFilter.SHOW_TEXT)
      let last: Text | null = null
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if (!action.contains(node) && node.textContent) last = node as Text
      }
      if (last) {
        const range = document.createRange()
        const length = (last.textContent || '').length
        range.setStart(last, Math.max(0, length - 1))
        range.setEnd(last, length)
        const rects = range.getClientRects()
        const tail = rects[rects.length - 1]
        const box = action.getBoundingClientRect()
        overlap = !(tail.right <= box.left + 0.5 || tail.bottom <= box.top + 0.5 || box.bottom <= tail.top + 0.5)
      }
    }
    return {
      lines: Math.round(content.getBoundingClientRect().height / lineHeight),
      body,
      action: action ? actionText : null,
      expanded: action ? action.getAttribute('aria-expanded') : null,
      overlap
    }
  })
}

function ellipsis(page: Page, titleKey: Parameters<typeof t>[0]) {
  return demoItem(page, t(titleKey)).locator('.wd-text-ellipsis')
}

/** 收起态：在同一次读取中确认操作可见且文案正确、正文以省略符结尾、不超过 rows 行、操作不遮挡正文。 */
async function expectCollapsed(root: Locator, rows: number, action: string | null): Promise<EllipsisState> {
  const latest: { state?: EllipsisState } = {}
  await expect
    .poll(async () => {
      const state = await readState(root)
      latest.state = state
      return { action: state.action, ellipsis: state.body.endsWith('...'), withinRows: state.lines <= rows, overlap: state.overlap }
    })
    .toEqual({ action, ellipsis: true, withinRows: true, overlap: action === null ? null : false })
  return latest.state as EllipsisState
}

test.beforeEach(async ({ page }) => {
  // 示例文本按手机宽度设计；桌面宽屏下长文本可能放得下 rows 行而不出现操作，因此最多收窄到 390px。
  const viewport = page.viewportSize()!
  await page.setViewportSize({ ...viewport, width: Math.min(viewport.width, 390) })
  await openDemo(page, 'textEllipsis', '.page-text-ellipsis .wd-text-ellipsis__action')
})

test('长文本收起不超过 rows 行且操作不遮挡文字，短文本不显示操作', async ({ page }) => {
  await expectCollapsed(ellipsis(page, 'jiBenYongFa'), 1, '展开')
  await expectCollapsed(ellipsis(page, 'text-ellipsis-rows'), 3, '展开')
  await expectCollapsed(ellipsis(page, 'text-ellipsis-custom-text'), 2, t('text-ellipsis-view-all'))
  await expectCollapsed(ellipsis(page, 'text-ellipsis-dots-only'), 2, null)
  await expectCollapsed(ellipsis(page, 'text-ellipsis-action-slot'), 2, t('text-ellipsis-slot-expand'))

  const short = await readState(ellipsis(page, 'text-ellipsis-short'))
  expect(short).toMatchObject({ lines: 1, body: '芦叶满汀洲，寒沙带浅流。', action: null })
})

test('点击与键盘切换展开状态，焦点保持在同一操作上', async ({ page }) => {
  const root = ellipsis(page, 'jiBenYongFa')
  const action = root.locator('.wd-text-ellipsis__action')
  await expect(action).toHaveAttribute('role', 'button')
  await expect(action).toHaveAttribute('tabindex', '0')
  const handle = await action.elementHandle()

  await action.click()
  await expect(action).toHaveText('收起')
  await expect(action).toHaveAttribute('aria-expanded', 'true')
  const expanded = await readState(root)
  expect(expanded.lines).toBeGreaterThan(1)
  expect(expanded.body.endsWith('...')).toBe(false)

  await action.focus()
  await page.keyboard.press('Enter')
  await expect(action).toHaveText('展开')
  await expectCollapsed(root, 1, '展开')
  expect(await handle!.evaluate((node) => node.isConnected && document.activeElement === node)).toBe(true)

  await page.keyboard.press('Space')
  await expect(action).toHaveAttribute('aria-expanded', 'true')
  await page.keyboard.press('Tab')
  await expect(action).toHaveAttribute('aria-expanded', 'true')
})

test('受控展开：外部切换不派发 toggle，点击操作派发 toggle 并同步状态', async ({ page }) => {
  const item = demoItem(page, t('text-ellipsis-controlled'))
  const root = item.locator('.wd-text-ellipsis')
  const status = item.locator('[data-testid="controlled-status"]')
  const count = item.locator('[data-testid="toggle-count"]')

  await expectCollapsed(root, 2, '展开')
  await item.getByText(t('text-ellipsis-toggle-outside'), { exact: true }).click()
  await expect(status).toContainText(t('text-ellipsis-expanded'))
  await expect(root.locator('.wd-text-ellipsis__action')).toHaveText('收起')
  await expect(count).toContainText('toggle: 0')

  await root.locator('.wd-text-ellipsis__action').click()
  await expect(status).toContainText(t('text-ellipsis-collapsed'))
  await expect(count).toContainText('toggle: 1 / false')
  await expectCollapsed(root, 2, '展开')
})

test('容器宽度、内容与视口变化后重新计算，始终不超过 rows 行', async ({ page }) => {
  const item = demoItem(page, t('text-ellipsis-dynamic'))
  const root = item.locator('.wd-text-ellipsis')
  const wide = await expectCollapsed(root, 2, '展开')

  await item.getByText(t('text-ellipsis-switch-width'), { exact: true }).click()
  await expect.poll(async () => (await readState(root)).body.length).toBeLessThan(wide.body.length)
  await expectCollapsed(root, 2, '展开')
  await item.getByText(t('text-ellipsis-switch-width'), { exact: true }).click()
  await expect.poll(async () => (await readState(root)).body).toBe(wide.body)

  await item.getByText(t('text-ellipsis-switch-content'), { exact: true }).click()
  await expect.poll(async () => (await readState(root)).action).toBeNull()
  expect((await readState(root)).body).toBe('短内容不显示操作。')
  await item.getByText(t('text-ellipsis-switch-content'), { exact: true }).click()
  await expectCollapsed(root, 2, '展开')

  const basic = ellipsis(page, 'jiBenYongFa')
  const before = await expectCollapsed(basic, 1, '展开')
  await page.setViewportSize({ width: 300, height: 800 })
  await expect.poll(async () => (await readState(basic)).body.length).toBeLessThan(before.body.length)
  await expectCollapsed(basic, 1, '展开')
  await expectCollapsed(ellipsis(page, 'text-ellipsis-emoji'), 2, '展开')
  await expectCollapsed(ellipsis(page, 'text-ellipsis-long-word'), 2, '展开')
  await expectCollapsed(ellipsis(page, 'text-ellipsis-custom-style'), 2, '展开')
})

test('容器窄到参照行放不下时仍不超过 rows 行', async ({ page }) => {
  const item = demoItem(page, t('text-ellipsis-dynamic'))
  const root = item.locator('.wd-text-ellipsis')
  const wide = await expectCollapsed(root, 2, '展开')
  // 24px 放不下参照行“国M”；参照行若随宽度软换行，参照高度翻倍，组件会按 4 行判断。
  await item.locator('[data-testid="dynamic-box"]').evaluate((node) => {
    ;(node as HTMLElement).style.width = '24px'
  })
  await expect.poll(async () => (await readState(root)).body.length).toBeLessThan(wide.body.length)
  await expectCollapsed(root, 2, '展开')
})

test('连省略符和操作都放不下时只展示操作，不超过 rows 行，仍可展开与收起', async ({ page }) => {
  const root = ellipsis(page, 'jiBenYongFa')
  const wide = await expectCollapsed(root, 1, '展开')
  // 24px 窄于“...展开”：若仍展示“省略符 + 操作”，操作会换到第 2 行，超出 rows=1。
  await root.evaluate((node) => {
    ;(node.parentElement as HTMLElement).style.width = '24px'
  })
  const action = root.locator('.wd-text-ellipsis__action')
  await expect
    .poll(async () => {
      const state = await readState(root)
      return { body: state.body, action: state.action, withinRows: state.lines <= 1 }
    })
    .toEqual({ body: '', action: '展开', withinRows: true })

  await action.click()
  await expect(action).toHaveAttribute('aria-expanded', 'true')
  await expect(action).toHaveText('收起')
  expect((await readState(root)).lines).toBeGreaterThan(1)

  await action.click()
  await expect(action).toHaveAttribute('aria-expanded', 'false')
  await expect.poll(async () => (await readState(root)).lines).toBeLessThanOrEqual(1)
  expect((await readState(root)).body).toBe('')

  await root.evaluate((node) => {
    ;(node.parentElement as HTMLElement).style.width = ''
  })
  await expect.poll(async () => (await readState(root)).body).toBe(wide.body)
  await expectCollapsed(root, 1, '展开')
})
