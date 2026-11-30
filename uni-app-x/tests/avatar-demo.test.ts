import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount, type VueWrapper } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import DemoGroup from '../components/demo-group/demo-group.vue'
import DemoGroupItem from '../components/demo-group-item/demo-group-item.vue'
import AvatarPage from '../pages/avatar/index.uvue'
import WdAvatar from '../uni_modules/wot-ui-x/components/wd-avatar/wd-avatar.vue'
import WdAvatarGroup from '../uni_modules/wot-ui-x/components/wd-avatar-group/wd-avatar-group.vue'
import WdBadge from '../uni_modules/wot-ui-x/components/wd-badge/wd-badge.vue'
import WdButton from '../uni_modules/wot-ui-x/components/wd-button/wd-button.vue'
import WdIcon from '../uni_modules/wot-ui-x/components/wd-icon/wd-icon.vue'

enableAutoUnmount(afterEach)

const scrollViewStub = defineComponent({
  name: 'scroll-view',
  setup:
    (_, { slots }) =>
    () =>
      h('div', { class: 'scroll-view-stub' }, slots.default?.())
})

/** 页面按 uni_modules easycom 约定使用 wd-* 标签；测试显式注册同一批组件。 */
const pageGlobal = {
  components: {
    DemoGroup,
    DemoGroupItem,
    'scroll-view': scrollViewStub,
    WdAvatar,
    WdAvatarGroup,
    WdBadge,
    WdButton,
    WdIcon
  }
}

beforeEach(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  vi.stubGlobal('uni', { getWindowInfo: () => ({ statusBarHeight: 20, windowWidth: 375, windowHeight: 760 }) })
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

function mountPage() {
  return mount(AvatarPage, { global: pageGlobal })
}

async function flush(rounds = 10) {
  for (let index = 0; index < rounds; index++) {
    await nextTick()
    await Promise.resolve()
  }
}

function toastShown(wrapper: ReturnType<typeof mount>) {
  const transition = wrapper.find('.wd-transition')
  return transition.exists() && (transition.element as HTMLElement).style.opacity === '1'
}

function toastText(wrapper: ReturnType<typeof mount>) {
  const msg = wrapper.find('.wd-toast__msg')
  return msg.exists() ? msg.text() : ''
}

describe('Avatar 正式 Demo（jsdom 只验证结构与交互逻辑，不代表原生渲染）', () => {
  it('保留旧版六组十一项与顺序，平台验证分组排在其后', () => {
    const wrapper = mountPage()
    expect(wrapper.findAll('.demo-group__title').map((node) => node.text())).toEqual([
      '组件类型',
      '组件状态',
      '组件样式',
      '特殊样式',
      '内容形态',
      '布局能力',
      'uni-app x 扩展与验证'
    ])
    expect(wrapper.findAll('.demo-group-item__title').map((node) => node.text())).toEqual([
      '基础用法',
      '头像组基础用法',
      '可点击',
      '头像形状',
      '头像尺寸',
      '自定义颜色',
      '带徽记的头像',
      '自定义内容',
      '头像组最大数量',
      '头像组叠层方向',
      '头像组垂直堆叠',
      '自定义折叠文案',
      '动态 maxCount 与隐藏锚点',
      '纯 key 重排与首项卸载',
      '嵌套头像组'
    ])
  })

  it('尺寸与自定义颜色示例保留旧版数据（4 档预设 + 80/60/40px、W/O/T + user 图标）', () => {
    const wrapper = mountPage()
    const items = wrapper.findAll('.demo-group-item')
    const sizeAvatars = items[4].findAllComponents(WdAvatar) as VueWrapper<any>[]
    expect(sizeAvatars.map((avatar) => avatar.props('size'))).toEqual(['large', 'medium', 'normal', 'small', 80, 60, '40px'])
    expect(sizeAvatars.every((avatar) => String(avatar.props('src')).indexOf('panda.jpg') > -1)).toBe(true)

    const colorAvatars = items[5].findAllComponents(WdAvatar) as VueWrapper<any>[]
    expect(colorAvatars.map((avatar) => avatar.props('text'))).toEqual(['W', 'O', 'T', ''])
    expect(colorAvatars.map((avatar) => avatar.props('icon'))).toEqual(['', '', '', 'user'])
  })

  it('头像组示例接入真实 AvatarGroup：基础 4 项、最大数量 3、垂直堆叠 4 项', () => {
    const wrapper = mountPage()
    const groups = wrapper.findAllComponents(WdAvatarGroup)
    expect(groups.length).toBeGreaterThanOrEqual(6)
    expect(groups[0].props('maxCount')).toBeUndefined()
    expect(groups[0].findAllComponents(WdAvatar)).toHaveLength(4)

    const maxCountGroups = groups.filter((group) => group.props('maxCount') === 3)
    expect(maxCountGroups.length).toBeGreaterThanOrEqual(1)
    expect(maxCountGroups[0].findAllComponents(WdAvatar)).toHaveLength(5)
    expect(groups.some((group) => group.props('vertical') === true)).toBe(true)
  })

  it('点击头像弹真实 Toast“点击头像”，两个可点击头像都接线', async () => {
    const wrapper = mountPage()
    const clickable = wrapper.findAll('.demo-group-item')[2].findAllComponents(WdAvatar)
    expect(clickable).toHaveLength(2)

    await clickable[0].trigger('click')
    await flush()
    expect(toastText(wrapper)).toBe('点击头像')
    expect(toastShown(wrapper)).toBe(true)

    await clickable[1].trigger('click')
    await flush()
    expect(toastText(wrapper)).toBe('点击头像')
    expect(toastShown(wrapper)).toBe(true)
  })
})
