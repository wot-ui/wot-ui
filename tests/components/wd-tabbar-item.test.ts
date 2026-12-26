import { mount, config } from '@vue/test-utils'
import { describe, test, expect, expectTypeOf } from 'vitest'
import { h, nextTick, ref } from 'vue'
import type { TabbarItemProps } from '@/uni_modules/wot-ui'
import WdTabbarItem from '@/uni_modules/wot-ui/components/wd-tabbar-item/wd-tabbar-item.vue'
import WdTabbar from '@/uni_modules/wot-ui/components/wd-tabbar/wd-tabbar.vue'
import WdBadge from '@/uni_modules/wot-ui/components/wd-badge/wd-badge.vue'
import WdIcon from '@/uni_modules/wot-ui/components/wd-icon/wd-icon.vue'

const globalComponents = { WdTabbar, WdTabbarItem, WdBadge, WdIcon }
config.global.components = globalComponents

describe('WdTabbarItem', () => {
  test('activeIcon 仅在选中时生效，动态更新和清空后使用最新图标', async () => {
    expectTypeOf<Pick<TabbarItemProps, 'activeIcon'>>().toEqualTypeOf<{ activeIcon?: string }>()
    const icon = ref('home')
    const activeIcon = ref<string>()
    const wrapper = mount(WdTabbar, {
      props: { modelValue: 'home', activeColor: 'red', inactiveColor: 'blue', beforeChange: () => false },
      slots: { default: () => h(WdTabbarItem, { name: 'home', icon: icon.value, activeIcon: activeIcon.value, value: 3 }) }
    })
    await nextTick()
    const current = () => wrapper.getComponent(WdIcon)
    expect(current().props('name')).toBe('home')
    activeIcon.value = 'home-fill'
    await nextTick()
    expect(current().props('name')).toBe('home-fill')
    expect((current().element as HTMLElement).style.color).toBe('red')
    expect(current().classes()).toContain('wd-icon-home-fill')
    expect(wrapper.getComponent(WdBadge).props('value')).toBe(3)

    icon.value = 'store'
    activeIcon.value = '/static/selected.png'
    await nextTick()
    expect(wrapper.get('.wd-icon__image').attributes('src')).toBe('/static/selected.png')
    activeIcon.value = ''
    await nextTick()
    expect(current().props('name')).toBe('store')

    activeIcon.value = 'home-fill'
    await wrapper.setProps({ modelValue: 'other' })
    expect(current().props('name')).toBe('store')
    icon.value = 'user'
    await wrapper.get('.wd-tabbar-item').trigger('click')
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(current().props('name')).toBe('user')
    expect((current().element as HTMLElement).style.color).toBe('blue')
  })

  test('仅传 activeIcon 时按索引选中才显示图标', async () => {
    const wrapper = mount(WdTabbar, {
      props: { modelValue: 1 },
      slots: { default: () => h(WdTabbarItem, { activeIcon: 'home-fill' }) }
    })
    await nextTick()
    expect(wrapper.findComponent(WdIcon).exists()).toBe(false)
    await wrapper.setProps({ modelValue: 0 })
    expect(wrapper.getComponent(WdIcon).props('name')).toBe('home-fill')
    await wrapper.setProps({ modelValue: 1 })
    expect(wrapper.findComponent(WdIcon).exists()).toBe(false)
  })

  test('选中图标不覆盖作用域图标插槽或默认插槽', async () => {
    const props = { icon: 'home', activeIcon: 'home-fill' }
    const wrapper = mount(WdTabbar, {
      props: { modelValue: 0 },
      slots: {
        default: () => [
          h(WdTabbarItem, { ...props, name: 0 }, { icon: ({ active }: { active: boolean }) => h('text', String(active)) }),
          h(WdTabbarItem, { ...props, name: 1 }, () => h('text', '发布'))
        ]
      }
    })
    await nextTick()
    expect(wrapper.text()).toContain('true')
    expect(wrapper.findComponent(WdIcon).exists()).toBe(false)
    await wrapper.setProps({ modelValue: 1 })
    expect(wrapper.text()).toContain('false')
    expect(wrapper.text()).toContain('发布')
    expect(wrapper.findComponent(WdIcon).exists()).toBe(false)
  })

  test('基本渲染：包含 wd-tabbar-item 类名', () => {
    const wrapper = mount(WdTabbarItem, {
      props: { title: '首页' }
    })
    expect(wrapper.find('.wd-tabbar-item').exists()).toBe(true)
  })

  test('title 文字渲染', () => {
    const wrapper = mount(WdTabbarItem, {
      props: { title: '消息' }
    })
    expect(wrapper.text()).toContain('消息')
  })

  test('无父级时 body 添加 is-inactive 类', () => {
    const wrapper = mount(WdTabbarItem, {
      props: { title: '我的' }
    })
    // 无父级 tabbar，active=false → is-inactive
    expect(wrapper.find('.wd-tabbar-item__body').classes()).toContain('is-inactive')
    expect(wrapper.find('.wd-tabbar-item__body-title').classes()).not.toContain('is-inactive')
  })

  test('icon 渲染时不添加 is-inactive 类（无父级）', () => {
    const wrapper = mount(WdTabbarItem, {
      props: { title: '首页', icon: 'home' }
    })
    expect(wrapper.find('.wd-tabbar-item__body-icon').classes()).not.toContain('is-inactive')
  })

  test('iconPrefix 透传到图标类名前缀', () => {
    const wrapper = mount(WdTabbarItem, {
      props: { title: '回收', icon: 'kehuishouwu', iconPrefix: 'fish' }
    })
    const icon = wrapper.findComponent(WdIcon)
    expect(icon.classes()).toContain('fish')
    expect(icon.classes()).toContain('fish-kehuishouwu')
  })

  test('cssIcon 透传到图标组件', () => {
    const wrapper = mount(WdTabbarItem, {
      props: { title: '首页', icon: 'i-carbon-sun', cssIcon: true }
    })
    const icon = wrapper.findComponent(WdIcon)
    expect(icon.classes()).toContain('wd-icon--css')
    expect(icon.classes()).toContain('i-carbon-sun')
    expect(icon.classes()).not.toContain('wd-icon-i-carbon-sun')
  })

  test('cssIcon 字符串可单独作为图标类名，布尔值不可单独渲染', () => {
    const stringWrapper = mount(WdTabbarItem, {
      props: { title: '首页', cssIcon: 'i-carbon-sun' }
    })
    expect(stringWrapper.findComponent(WdIcon).classes()).toContain('i-carbon-sun')

    const booleanWrapper = mount(WdTabbarItem, {
      props: { title: '首页', cssIcon: true }
    })
    expect(booleanWrapper.findComponent(WdIcon).exists()).toBe(false)
  })

  test('字符串 cssIcon 在取消选中后恢复原有图标类名', async () => {
    const wrapper = mount(WdTabbar, {
      props: { modelValue: 'sun' },
      slots: { default: () => h(WdTabbarItem, { name: 'sun', cssIcon: 'i-carbon-sun', activeIcon: 'i-carbon-moon' }) }
    })
    await nextTick()
    expect(wrapper.getComponent(WdIcon).classes()).toContain('i-carbon-moon')
    await wrapper.setProps({ modelValue: 'other' })
    expect(wrapper.getComponent(WdIcon).classes()).toContain('i-carbon-sun')
  })

  test('customClass 追加到根元素', () => {
    const wrapper = mount(WdTabbarItem, {
      props: { title: '首页', customClass: 'my-item' }
    })
    expect(wrapper.find('.wd-tabbar-item').classes()).toContain('my-item')
  })

  test('customStyle 绑定到根元素', () => {
    const wrapper = mount(WdTabbarItem, {
      props: { title: '首页', customStyle: 'color: red;' }
    })
    expect(wrapper.find('.wd-tabbar-item').attributes('style')).toContain('color: red')
  })

  test('default slot 覆盖默认 badge+icon+title 结构', () => {
    const wrapper = mount(WdTabbarItem, {
      slots: { default: '<span class="custom-content">自定义</span>' }
    })
    expect(wrapper.find('.custom-content').exists()).toBe(true)
  })

  test('icon slot 渲染自定义图标', () => {
    const wrapper = mount(WdTabbarItem, {
      props: { title: '首页' },
      slots: { icon: '<span class="custom-icon">★</span>' }
    })
    expect(wrapper.find('.custom-icon').exists()).toBe(true)
  })

  test('与 WdTabbar 集成：选中项 body 添加 is-active 类', async () => {
    const wrapper = mount(
      {
        template: `
          <wd-tabbar v-model="active">
            <wd-tabbar-item name="home" title="首页" icon="home" />
            <wd-tabbar-item name="msg" title="消息" icon="chat" />
          </wd-tabbar>
        `,
        data() {
          return { active: 'home' }
        }
      },
      {}
    )
    await nextTick()
    const bodies = wrapper.findAll('.wd-tabbar-item__body')
    expect(bodies).toHaveLength(2)
    for (const index of [0, 1, 0]) {
      await bodies[index].trigger('click')
      bodies.forEach((body, i) => {
        expect(body.classes().includes('is-active')).toBe(i === index)
        expect(body.classes().includes('is-inactive')).toBe(i !== index)
        for (const part of ['title', 'icon']) {
          const child = body.get('.wd-tabbar-item__body-' + part)
          expect(child.classes()).not.toContain('is-active')
          expect(child.classes()).not.toContain('is-inactive')
        }
      })
    }
  })

  test('与 WdTabbar 集成：非选中项 body 添加 is-inactive 类', async () => {
    const wrapper = mount(
      {
        template: `
          <wd-tabbar v-model="active">
            <wd-tabbar-item name="home" title="首页" />
            <wd-tabbar-item name="msg" title="消息" />
          </wd-tabbar>
        `,
        data() {
          return { active: 'home' }
        }
      },
      {}
    )
    await nextTick()
    const bodies = wrapper.findAll('.wd-tabbar-item__body')
    const msgBodies = bodies.filter((body) => body.text().includes('消息'))
    expect(msgBodies.some((body) => body.classes().includes('is-inactive'))).toBe(true)
  })

  test('与 WdTabbar 集成：点击触发 update:modelValue', async () => {
    const wrapper = mount(
      {
        template: `
          <wd-tabbar v-model="active">
            <wd-tabbar-item name="home" title="首页" />
            <wd-tabbar-item name="msg" title="消息" />
          </wd-tabbar>
        `,
        data() {
          return { active: 'home' }
        }
      },
      {}
    )
    await nextTick()
    const items = wrapper.findAll('.wd-tabbar-item')
    await items[1].trigger('click')
    expect(wrapper.findComponent(WdTabbar).emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.findComponent(WdTabbar).emitted('update:modelValue')![0]).toEqual(['msg'])
  })
})
