import { mount, config } from '@vue/test-utils'
import WdButton from '@/uni_modules/wot-ui/components/wd-button/wd-button.vue'
import wdIcon from '@/uni_modules/wot-ui/components/wd-icon/wd-icon.vue'
import WdLoading from '@/uni_modules/wot-ui/components/wd-loading/wd-loading.vue'
import { describe, test, expect, vi, beforeEach } from 'vitest'
import { nextTick } from 'vue'
import {
  type ButtonSize,
  type ButtonType,
  type ButtonOpenType,
  type ButtonLang,
  type ButtonScope,
  type ButtonVariant,
  type ButtonIconPlacement
} from '@/uni_modules/wot-ui/components/wd-button/types'

// Register WdLoading globally for tests as it is not imported in WdButton
config.global.components['wd-loading'] = WdLoading

describe('WdButton', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  // 测试基本渲染
  test('基本渲染', () => {
    const wrapper = mount(WdButton)

    expect(wrapper.classes()).toContain('wd-button')
    expect(wrapper.classes()).toContain('is-primary')
    expect(wrapper.classes()).toContain('is-medium')
  })

  // 测试按钮类型
  test('不同按钮类型', () => {
    const types: ButtonType[] = ['primary', 'success', 'info', 'warning', 'danger']

    types.forEach((type) => {
      const wrapper = mount(WdButton, {
        props: { type }
      })

      expect(wrapper.classes()).toContain(`is-${type}`)
    })
  })

  // 测试按钮尺寸
  test('不同按钮尺寸', () => {
    const sizes: ButtonSize[] = ['small', 'medium', 'large']

    sizes.forEach((size) => {
      const wrapper = mount(WdButton, {
        props: { size }
      })

      expect(wrapper.classes()).toContain(`is-${size}`)
    })
  })

  // 测试圆角按钮
  test('圆角按钮', () => {
    const wrapper = mount(WdButton, {
      props: { round: true }
    })

    expect(wrapper.classes()).toContain('is-round')
  })

  // 测试细边框按钮
  test('细边框按钮', () => {
    const wrapper = mount(WdButton, {
      props: { hairline: true }
    })

    expect(wrapper.classes()).toContain('is-hairline')
  })

  // 测试块级按钮
  test('块级按钮', () => {
    const wrapper = mount(WdButton, {
      props: { block: true }
    })

    expect(wrapper.classes()).toContain('is-block')
  })

  // 测试禁用状态
  test('禁用按钮', async () => {
    const wrapper = mount(WdButton, {
      props: { disabled: true }
    })

    expect(wrapper.classes()).toContain('is-disabled')

    // 点击禁用按钮不应该触发事件
    await wrapper.trigger('click')

    expect(wrapper.emitted('click')).toBeFalsy()
  })

  // 测试加载状态
  test('加载状态', async () => {
    const wrapper = mount(WdButton, {
      props: { loading: true }
    })

    expect(wrapper.classes()).toContain('is-loading')
    expect(wrapper.find('.wd-button__loading').exists()).toBe(true)

    // 点击加载中按钮不应该触发事件
    await wrapper.trigger('click')

    expect(wrapper.emitted('click')).toBeFalsy()
  })

  // 测试图标按钮
  test('带图标的按钮', () => {
    const icon = 'add'

    const wrapper = mount(WdButton, {
      props: { icon }
    })

    expect(wrapper.findComponent(wdIcon).exists()).toBe(true)
    expect(wrapper.findComponent(wdIcon).props('name')).toBe(icon)
  })

  // 测试自定义图标前缀
  test('自定义图标前缀', () => {
    const classPrefix = 'custom-icon'

    const wrapper = mount(WdButton, {
      props: {
        icon: 'add',
        classPrefix
      }
    })
    expect(wrapper.findComponent(wdIcon).props('classPrefix')).toBe(classPrefix)
  })

  // 测试插槽内容
  test('插槽内容', () => {
    const buttonText = 'Button Text'

    const wrapper = mount(WdButton, {
      slots: {
        default: buttonText
      }
    })

    expect(wrapper.find('.wd-button__text').text()).toBe(buttonText)
  })

  // 测试点击事件
  test('非禁用或加载状态下触发点击事件', async () => {
    const wrapper = mount(WdButton)

    await wrapper.trigger('click')

    expect(wrapper.emitted('click')).toBeTruthy()
    expect(wrapper.emitted('click')?.length).toBe(1)
  })

  // 测试自定义样式
  test('自定义样式', () => {
    const customStyle = 'color: red;'

    const wrapper = mount(WdButton, {
      props: { customStyle }
    })

    expect(wrapper.attributes('style')).toBe(customStyle)
  })

  // 测试自定义类名
  test('自定义类名', () => {
    const customClass = 'my-button'

    const wrapper = mount(WdButton, {
      props: { customClass }
    })

    expect(wrapper.classes()).toContain(customClass)
  })

  // 测试开放能力
  test('设置开放能力', () => {
    const openType: ButtonOpenType = 'share'

    const wrapper = mount(WdButton, {
      props: { openType }
    })

    expect(wrapper.attributes('open-type')).toBe(openType)
  })

  // 测试禁用状态下不应用开放能力
  test('禁用状态下不应用开放能力', () => {
    const openType: ButtonOpenType = 'share'

    const wrapper = mount(WdButton, {
      props: {
        openType,
        disabled: true
      }
    })

    expect(wrapper.attributes('open-type')).toBeUndefined()
  })

  // 测试加载状态下不应用开放能力
  test('加载状态下不应用开放能力', () => {
    const openType: ButtonOpenType = 'share'

    const wrapper = mount(WdButton, {
      props: {
        openType,
        loading: true
      }
    })

    expect(wrapper.attributes('open-type')).toBeUndefined()
  })

  // 测试语言设置
  test('设置语言属性', () => {
    const lang: ButtonLang = 'en'

    const wrapper = mount(WdButton, {
      props: { lang }
    })

    expect(wrapper.attributes('lang')).toBe(lang)
  })

  // 测试会话来源
  test('设置会话来源属性', () => {
    const sessionFrom = 'test-session'

    const wrapper = mount(WdButton, {
      props: { sessionFrom }
    })

    expect(wrapper.attributes('session-from')).toBe(sessionFrom)
  })

  // 测试会话内消息卡片标题
  test('设置会话内消息卡片标题属性', () => {
    const sendMessageTitle = 'Message Title'

    const wrapper = mount(WdButton, {
      props: { sendMessageTitle }
    })

    expect(wrapper.attributes('send-message-title')).toBe(sendMessageTitle)
  })

  // 测试会话内消息卡片路径
  test('设置会话内消息卡片路径属性', () => {
    const sendMessagePath = '/pages/index/index'

    const wrapper = mount(WdButton, {
      props: { sendMessagePath }
    })

    expect(wrapper.attributes('send-message-path')).toBe(sendMessagePath)
  })

  // 测试会话内消息卡片图片
  test('设置会话内消息卡片图片属性', () => {
    const sendMessageImg = 'https://example.com/image.jpg'

    const wrapper = mount(WdButton, {
      props: { sendMessageImg }
    })

    expect(wrapper.attributes('send-message-img')).toBe(sendMessageImg)
  })

  // 测试 APP 参数
  test('设置 APP 参数属性', () => {
    const appParameter = 'app-param'

    const wrapper = mount(WdButton, {
      props: { appParameter }
    })

    expect(wrapper.attributes('app-parameter')).toBe(appParameter)
  })

  // 测试显示会话内消息卡片
  test('设置显示会话内消息卡片属性', () => {
    const wrapper = mount(WdButton, {
      props: { showMessageCard: true }
    })

    expect(wrapper.attributes('show-message-card')).toBe('true')
  })

  // 测试按钮 ID
  test('设置按钮 ID 属性', () => {
    const buttonId = 'test-button-id'

    const wrapper = mount(WdButton, {
      props: { buttonId }
    })

    expect(wrapper.attributes('id')).toBe(buttonId)
  })

  // 测试支付宝小程序授权范围
  test('设置授权范围属性', () => {
    const scope: ButtonScope = 'phoneNumber'

    const wrapper = mount(WdButton, {
      props: { scope }
    })

    expect(wrapper.attributes('scope')).toBe(scope)
  })

  // 测试阻止祖先节点点击态
  test('设置阻止祖先节点点击态属性', () => {
    const wrapper = mount(WdButton, {
      props: { hoverStopPropagation: true }
    })

    expect(wrapper.attributes('hover-stop-propagation')).toBe('true')
  })

  // 测试 hover 类名
  test('设置 hover 类名', () => {
    const wrapper = mount(WdButton)

    expect(wrapper.attributes('hover-class')).toBe('wd-button--active')
  })

  // 测试禁用状态下不应用 hover 类名
  test('禁用状态下不应用 hover 类名', () => {
    const wrapper = mount(WdButton, {
      props: { disabled: true }
    })

    expect(wrapper.attributes('hover-class')).toBe('')
  })

  // 测试加载状态下不应用 hover 类名
  test('加载状态下不应用 hover 类名', () => {
    const wrapper = mount(WdButton, {
      props: { loading: true }
    })

    expect(wrapper.attributes('hover-class')).toBe('')
  })

  // 测试 hover 开始时间
  test('设置 hover 开始时间属性', () => {
    const wrapper = mount(WdButton)

    expect(wrapper.attributes('hover-start-time')).toBe('20')
  })

  // 测试 hover 停留时间
  test('设置 hover 停留时间属性', () => {
    const wrapper = mount(WdButton)

    expect(wrapper.attributes('hover-stay-time')).toBe('70')
  })

  // 测试获取用户信息事件
  test('触发获取用户信息事件', async () => {
    const wrapper = mount(WdButton)

    await wrapper.trigger('getuserinfo')

    // button 组件直接透传原生 Event 对象，验证事件被触发即可
    expect(wrapper.emitted('getuserinfo')).toBeTruthy()
    expect(wrapper.emitted('getuserinfo')![0][0]).toBeInstanceOf(Event)
  })

  // 测试客服会话事件
  test('触发客服会话事件', async () => {
    const wrapper = mount(WdButton)

    await wrapper.trigger('contact')

    expect(wrapper.emitted('contact')).toBeTruthy()
    expect(wrapper.emitted('contact')![0][0]).toBeInstanceOf(Event)
  })

  // 测试获取手机号事件
  test('触发获取手机号事件', async () => {
    const wrapper = mount(WdButton)

    await wrapper.trigger('getphonenumber')

    expect(wrapper.emitted('getphonenumber')).toBeTruthy()
    expect(wrapper.emitted('getphonenumber')![0][0]).toBeInstanceOf(Event)
  })

  // 测试错误事件
  test('触发错误事件', async () => {
    const wrapper = mount(WdButton)

    await wrapper.trigger('error')

    expect(wrapper.emitted('error')).toBeTruthy()
    expect(wrapper.emitted('error')![0][0]).toBeInstanceOf(Event)
  })

  // 测试打开 APP 事件
  test('触发打开 APP 事件', async () => {
    const wrapper = mount(WdButton)

    await wrapper.trigger('launchapp')

    expect(wrapper.emitted('launchapp')).toBeTruthy()
    expect(wrapper.emitted('launchapp')![0][0]).toBeInstanceOf(Event)
  })

  // 测试打开设置页面事件
  test('触发打开设置页面事件', async () => {
    const wrapper = mount(WdButton)

    await wrapper.trigger('opensetting')

    expect(wrapper.emitted('opensetting')).toBeTruthy()
    expect(wrapper.emitted('opensetting')![0][0]).toBeInstanceOf(Event)
  })

  // 测试选择头像事件
  test('触发选择头像事件', async () => {
    const wrapper = mount(WdButton)

    await wrapper.trigger('chooseavatar')

    expect(wrapper.emitted('chooseavatar')).toBeTruthy()
    expect(wrapper.emitted('chooseavatar')![0][0]).toBeInstanceOf(Event)
  })

  // 测试同意隐私授权事件
  test('触发同意隐私授权事件', async () => {
    const wrapper = mount(WdButton)

    await wrapper.trigger('agreeprivacyauthorization')

    expect(wrapper.emitted('agreeprivacyauthorization')).toBeTruthy()
    expect(wrapper.emitted('agreeprivacyauthorization')![0][0]).toBeInstanceOf(Event)
  })

  // 测试支付宝小程序授权 - 手机号
  test('处理手机号授权事件', async () => {
    const wrapper = mount(WdButton, {
      props: {
        scope: 'phoneNumber'
      }
    })

    await wrapper.trigger('getAuthorize')

    // getAuthorize 触发后，根据 scope 转发给 getphonenumber
    expect(wrapper.emitted('getphonenumber')).toBeTruthy()
    expect(wrapper.emitted('getphonenumber')![0][0]).toBeInstanceOf(Event)
  })

  // 测试支付宝小程序授权 - 用户信息
  test('处理用户信息授权事件', async () => {
    const wrapper = mount(WdButton, {
      props: {
        scope: 'userInfo'
      }
    })

    await wrapper.trigger('getAuthorize')

    // getAuthorize 触发后，根据 scope 转发给 getuserinfo
    expect(wrapper.emitted('getuserinfo')).toBeTruthy()
    expect(wrapper.emitted('getuserinfo')![0][0]).toBeInstanceOf(Event)
  })

  // 测试加载图标构建
  test('不同类型的加载图标构建', async () => {
    const types: ButtonType[] = ['primary', 'success', 'info', 'warning', 'danger']

    for (const type of types) {
      const wrapper = mount(WdButton, {
        props: {
          type,
          loading: true
        }
      })

      await nextTick()

      // 检查加载图标是否构建成功
      expect(wrapper.find('.wd-button__loading').exists()).toBe(true)
    }
  })

  // 测试朴素按钮的加载图标
  test('朴素按钮的加载图标构建', async () => {
    const wrapper = mount(WdButton, {
      props: {
        variant: 'plain',
        loading: true
      }
    })

    await nextTick()
    // 检查加载图标是否构建成功
    expect(wrapper.find('.wd-button__loading').exists()).toBe(true)
  })

  // 测试按钮变体
  test('不同按钮变体', () => {
    const variants: ButtonVariant[] = ['plain', 'dashed', 'soft', 'subtle', 'text', 'base']

    variants.forEach((variant) => {
      const wrapper = mount(WdButton, {
        props: { variant }
      })

      if (variant !== 'base') {
        expect(wrapper.classes()).toContain(`is-${variant}`)
      } else {
        expect(wrapper.classes()).not.toContain('is-base')
      }
    })
  })

  // 测试纯图标模式
  test('纯图标模式', () => {
    const wrapper = mount(WdButton, {
      props: { icon: 'add' }
    })

    expect(wrapper.classes()).toContain('is-icon')
  })

  // 测试加载配置
  test('加载配置', () => {
    const loadingProps = {
      size: '20px',
      color: 'red'
    }

    const wrapper = mount(WdButton, {
      props: {
        loading: true,
        loadingProps
      },
      global: {
        components: {
          WdLoading
        }
      }
    })

    const loadingComp = wrapper.findComponent({ name: 'wd-loading' })
    expect(loadingComp.exists()).toBe(true)
    expect(loadingComp.props('size')).toBe(loadingProps.size)
    expect(loadingComp.props('color')).toBe(loadingProps.color)
  })

  // 测试实时获取手机号事件
  test('触发实时获取手机号事件', async () => {
    const wrapper = mount(WdButton)

    await wrapper.trigger('getrealtimephonenumber')

    expect(wrapper.emitted('getrealtimephonenumber')).toBeTruthy()
    expect(wrapper.emitted('getrealtimephonenumber')![0][0]).toBeInstanceOf(Event)
  })

  // 测试插槽优先于 text 属性
  test('插槽优先于 text 属性', () => {
    const text = 'Prop Text'
    const slotContent = 'Slot Content'

    const wrapper = mount(WdButton, {
      props: { text },
      slots: { default: slotContent }
    })

    expect(wrapper.text()).toContain(slotContent)
    expect(wrapper.text()).not.toContain(text)
  })

  // 测试图标默认前置位置
  test('iconPlacement 默认为 start 时图标渲染在文本之前', () => {
    const wrapper = mount(WdButton, {
      props: {
        icon: 'download',
        text: '下载'
      }
    })

    expect(wrapper.classes()).not.toContain('is-icon-end')
    const contentChildren = Array.from(wrapper.get('.wd-button__content').element.children)
    expect(contentChildren).toHaveLength(2)
    expect(contentChildren[0].classList.contains('wd-button__icon')).toBe(true)
    expect(contentChildren[1].classList.contains('wd-button__text')).toBe(true)
  })

  // 测试图标后置位置
  test('iconPlacement 为 end 时图标渲染在文本之后且挂载后置类名', async () => {
    const placement: ButtonIconPlacement = 'end'
    const wrapper = mount(WdButton, {
      props: {
        icon: 'arrow-right',
        iconPlacement: placement
      },
      slots: {
        default: '下一步'
      }
    })

    expect(wrapper.classes()).toContain('is-icon-end')
    let contentChildren = Array.from(wrapper.get('.wd-button__content').element.children)
    expect(contentChildren).toHaveLength(2)
    expect(contentChildren[0].classList.contains('wd-button__text')).toBe(true)
    expect(contentChildren[1].classList.contains('wd-button__icon')).toBe(true)

    // 动态切回 start 后恢复前置顺序并移除后置类名
    await wrapper.setProps({ iconPlacement: 'start' })
    expect(wrapper.classes()).not.toContain('is-icon-end')
    contentChildren = Array.from(wrapper.get('.wd-button__content').element.children)
    expect(contentChildren[0].classList.contains('wd-button__icon')).toBe(true)
    expect(contentChildren[1].classList.contains('wd-button__text')).toBe(true)
  })

  // 测试加载状态下图标后置位置
  test('iconPlacement 为 end 且处于加载状态时加载图标渲染在文本之后', () => {
    const wrapper = mount(WdButton, {
      props: {
        loading: true,
        iconPlacement: 'end',
        text: '提交中'
      }
    })

    expect(wrapper.classes()).toContain('is-loading')
    expect(wrapper.classes()).toContain('is-icon-end')
    const contentChildren = Array.from(wrapper.get('.wd-button__content').element.children)
    expect(contentChildren).toHaveLength(2)
    expect(contentChildren[0].classList.contains('wd-button__text')).toBe(true)
    expect(contentChildren[1].classList.contains('wd-loading')).toBe(true)
  })

  // 测试纯图标按钮设置 iconPlacement 为 end 仍保持纯图标模式
  test('纯图标按钮设置 iconPlacement 为 end 时保持 is-icon 模式', () => {
    const wrapper = mount(WdButton, {
      props: {
        icon: 'arrow-right',
        iconPlacement: 'end'
      }
    })

    expect(wrapper.classes()).toContain('is-icon')
    expect(wrapper.find('.wd-button__text').exists()).toBe(false)
    expect(wrapper.findComponent(wdIcon).exists()).toBe(true)
  })
})
