import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, test, vi } from 'vitest'
import '../mocks/wd-transition.mock'
import WdPopup from '@/uni_modules/wot-ui/components/wd-popup/wd-popup.vue'
import WdKey from '@/uni_modules/wot-ui/components/wd-keyboard/key/index.vue'
import WdKeyboard from '@/uni_modules/wot-ui/components/wd-keyboard/wd-keyboard.vue'
import WdIcon from '@/uni_modules/wot-ui/components/wd-icon/wd-icon.vue'
import WdLoading from '@/uni_modules/wot-ui/components/wd-loading/wd-loading.vue'
import { defineComponent, h, nextTick, onMounted, onUnmounted, ref } from 'vue'

const globalComponents = {
  WdPopup,
  WdKey,
  WdIcon,
  WdLoading
}

const isH5 = (process.env.UNI_PLATFORM || 'h5') === 'h5'

afterEach(() => {
  document.body.innerHTML = ''
})

function eventFixture(props: Record<string, unknown> = {}, acceptVisible = true) {
  const log: string[] = []
  const show = ref(true)
  const model = ref(typeof props.modelValue === 'string' ? props.modelValue : '')
  const wrapper = mount(
    defineComponent({
      setup() {
        return () =>
          h(WdKeyboard, {
            ...props,
            visible: show.value,
            modelValue: model.value,
            'onUpdate:visible': (value: boolean) => {
              log.push(`visible:${value}`)
              if (acceptVisible) show.value = value
            },
            onInput: (text: string | number) => log.push(`input:${text}`),
            onDelete: () => log.push('delete'),
            'onUpdate:modelValue': (value: string) => {
              log.push(`model:${value}`)
              model.value = value
            },
            onClose: () => log.push('close'),
            'onUpdate:carLang': (value: string) => log.push(`lang:${value}`)
          })
      }
    }),
    {
      attachTo: document.body,
      global: {
        components: globalComponents
      }
    }
  )
  return { wrapper, log, show, model, keyboard: () => wrapper.findComponent(WdKeyboard) }
}

describe('WdKeyboard', () => {
  test('基本渲染', async () => {
    const wrapper = mount(WdKeyboard, {
      props: {
        visible: true,
        modelValue: ''
      },
      global: {
        components: globalComponents
      }
    })

    expect(wrapper.find('.wd-keyboard').exists()).toBe(true)
    // 检查默认模式下的键盘布局
    const keys = wrapper.findAllComponents(WdKey)
    expect(keys.length).toBe(12) // 默认模式下有12个按键
  })

  test('自定义标题', async () => {
    const title = '自定义标题'
    const wrapper = mount(WdKeyboard, {
      props: {
        visible: true,
        modelValue: '',
        title
      },
      global: {
        components: globalComponents
      }
    })

    expect(wrapper.find('.wd-keyboard__title').text()).toBe(title)
  })

  test('使用插槽自定义标题', async () => {
    const wrapper = mount(WdKeyboard, {
      props: {
        visible: true,
        modelValue: ''
      },
      slots: {
        title: '<div class="custom-title">自定义标题内容</div>'
      },
      global: {
        components: globalComponents
      }
    })
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.custom-title').exists()).toBe(true)
    expect(wrapper.find('.custom-title').text()).toBe('自定义标题内容')
  })

  test('显示隐藏状态', async () => {
    const wrapper = mount(WdKeyboard, {
      props: {
        visible: false,
        modelValue: ''
      },
      global: {
        components: globalComponents
      }
    })
    await wrapper.vm.$nextTick()

    // 初始状态下，popup 应该是隐藏的
    expect(wrapper.findComponent(WdPopup).props('modelValue')).toBe(false)

    // 设置 visible 为 true
    await wrapper.setProps({ visible: true })
    await nextTick()

    // popup 应该显示
    expect(wrapper.findComponent(WdPopup).props('modelValue')).toBe(true)
  })

  test('按键点击事件', async () => {
    const wrapper = mount(WdKeyboard, {
      props: {
        visible: true,
        modelValue: ''
      },
      global: {
        components: globalComponents
      }
    })

    // 模拟按键点击
    const key = wrapper.findAllComponents(WdKey)[0] // 第一个按键（数字1）
    key.vm.$emit('press', '1', '')

    // 验证事件
    const emitted = wrapper.emitted()
    expect(emitted.input).toBeTruthy()
    expect(emitted.input?.[0]).toEqual(['1'])
    expect(emitted['update:modelValue']).toBeTruthy()
    expect(emitted['update:modelValue']?.[0]).toEqual(['1'])
  })

  test('删除按键事件', async () => {
    const wrapper = mount(WdKeyboard, {
      props: {
        visible: true,
        modelValue: '123',
        showDeleteKey: true
      },
      global: {
        components: globalComponents
      }
    })

    // 找到删除键并触发点击
    const deleteKey = wrapper.findAllComponents(WdKey).find((key) => key.props('type') === 'delete')
    expect(deleteKey).toBeTruthy()
    if (deleteKey) {
      deleteKey.vm.$emit('press', '', 'delete')
    }

    // 验证事件
    const emitted = wrapper.emitted()
    expect(emitted.delete).toBeTruthy()
    expect(emitted['update:modelValue']).toBeTruthy()
    expect(emitted['update:modelValue']?.[0]).toEqual(['12'])
  })

  test('关闭事件', async () => {
    const wrapper = mount(WdKeyboard, {
      props: {
        visible: true,
        modelValue: '',
        closeText: '完成',
        title: '标题' // 添加标题以显示关闭按钮
      },
      global: {
        components: globalComponents
      }
    })

    // 找到关闭按钮并触发点击
    const closeButton = wrapper.find('.wd-keyboard__close')
    expect(closeButton.exists()).toBe(true)
    await closeButton.trigger('click')

    // 验证事件
    const emitted = wrapper.emitted()
    expect(emitted.close).toBeTruthy()
    expect(emitted['update:visible']).toBeTruthy()
    expect(emitted['update:visible']?.[0]).toEqual([false])
  })

  test('最大长度限制', async () => {
    const wrapper = mount(WdKeyboard, {
      props: {
        visible: true,
        modelValue: '123',
        maxlength: 3
      },
      global: {
        components: globalComponents
      }
    })

    // 模拟按键点击
    const key = wrapper.findAllComponents(WdKey)[0] // 第一个按键
    key.vm.$emit('press', '4', '')

    // 由于已达到最大长度，不应该触发更新
    expect(wrapper.emitted('update:modelValue')).toBeFalsy()
  })

  test('自定义模式 - 单个额外按键', async () => {
    const wrapper = mount(WdKeyboard, {
      props: {
        visible: true,
        modelValue: '',
        mode: 'custom',
        extraKey: '.'
      },
      global: {
        components: globalComponents
      }
    })
    await wrapper.vm.$nextTick()

    // 检查 mode 属性是否正确设置
    expect(wrapper.props('mode')).toBe('custom')

    // 检查键盘布局
    const keys = wrapper.findAllComponents(WdKey)

    expect(keys.length).toBe(13) // 9个数字键 + 0键 + 2额外键 + 侧边栏删除键

    // 检查额外键
    const extraKey = keys.find((key) => key.props('type') === 'extra')
    expect(extraKey).toBeTruthy()
    if (extraKey) {
      expect(extraKey.props('text')).toBe('.')
    }
  })

  test('自定义模式 - 两个额外按键', async () => {
    const wrapper = mount(WdKeyboard, {
      props: {
        visible: true,
        modelValue: '',
        mode: 'custom',
        extraKey: ['X', 'Y']
      },
      global: {
        components: globalComponents
      }
    })

    // 检查键盘布局
    const keys = wrapper.findAllComponents(WdKey)
    expect(keys.length).toBe(14) // 9个数字键 + 2个额外键 + 0键 + 侧边栏删除键 + 完成

    // 检查额外键
    const extraKeys = keys.filter((key) => key.props('type') === 'extra')
    expect(extraKeys.length).toBe(2)
    expect(extraKeys[0].props('text')).toBe('X')
    expect(extraKeys[1].props('text')).toBe('Y')
  })

  test('车牌模式', async () => {
    const wrapper = mount(WdKeyboard, {
      props: {
        visible: true,
        modelValue: '',
        mode: 'car'
      },
      global: {
        components: globalComponents
      }
    })

    // 检查 mode 属性是否正确设置
    expect(wrapper.props('mode')).toBe('car')

    // 检查车牌模式下的键盘布局
    const keys = wrapper.findAllComponents(WdKey)
    // 车牌模式键盘有两种状态：
    // 1. 中文模式（初始状态）：
    //    - 36个省份和特殊用途的车牌前缀（京、津、沪等）
    //    - 1个"ABC"切换键
    //    - 1个删除键
    //    总计：38个按键
    //
    // 2. 字母模式（切换后）：
    //    - 10个数字（0-9）
    //    - 24个字母（A-Z，不包含I和O）
    //    - 1个"返回"切换键
    //    - 1个删除键
    //    总计：36个按键
    //
    expect(keys.length).toBe(38)
  })

  test('随机键盘顺序', async () => {
    // 模拟 Math.random 以获得可预测的结果
    const originalRandom = Math.random
    Math.random = vi.fn().mockReturnValue(0.5)

    const wrapper = mount(WdKeyboard, {
      props: {
        visible: true,
        modelValue: '',
        randomKeyOrder: true
      },
      global: {
        components: globalComponents
      }
    })

    // 检查 randomKeyOrder 属性是否正确设置
    expect(wrapper.props('randomKeyOrder')).toBe(true)

    // 恢复原始 Math.random
    Math.random = originalRandom
  })

  test('双向绑定', async () => {
    const modelValue = ref('123')
    const wrapper = mount(WdKeyboard, {
      props: {
        visible: true,
        modelValue: modelValue.value,
        'onUpdate:modelValue': (val) => {
          modelValue.value = val
          // 更新组件的 props
          wrapper.setProps({ modelValue: val })
        }
      },
      global: {
        components: globalComponents
      }
    })

    // 模拟按键点击，添加一个数字
    const key = wrapper.findAllComponents(WdKey)[3] // 第四个按键（数字4）
    await key.find('.wd-key-wrapper').trigger('touchstart', {
      touches: [{ pageY: 100, pageX: 100 }]
    })
    await key.find('.wd-key-wrapper').trigger('touchend')
    await nextTick()

    // 验证 modelValue 已更新
    expect(modelValue.value).toBe('1234')
    expect(wrapper.props('modelValue')).toBe('1234')

    // 模拟删除键点击
    const deleteKey = wrapper.findAllComponents(WdKey).find((key) => key.props('type') === 'delete')
    if (deleteKey) {
      await deleteKey.find('.wd-key-wrapper').trigger('touchstart', {
        touches: [{ pageY: 100, pageX: 100 }]
      })
      await deleteKey.find('.wd-key-wrapper').trigger('touchend')
      await nextTick()
    }

    // 验证 modelValue 已更新
    expect(modelValue.value).toBe('123')
    expect(wrapper.props('modelValue')).toBe('123')
  })

  test('点击遮罩关闭键盘', async () => {
    const wrapper = mount(WdKeyboard, {
      props: {
        visible: true,
        modelValue: '',
        hideOnClickOutside: true
      },
      global: {
        components: globalComponents
      }
    })

    // 模拟点击遮罩
    wrapper.findComponent(WdPopup).vm.$emit('click-modal')

    // 验证关闭事件
    const emitted = wrapper.emitted()
    expect(emitted.close).toBeTruthy()
    expect(emitted['update:visible']).toBeTruthy()
    expect(emitted['update:visible']?.[0]).toEqual([false])
  })

  test('车牌键盘 - 语言切换', async () => {
    const wrapper = mount(WdKeyboard, {
      props: {
        visible: true,
        modelValue: '',
        mode: 'car'
      },
      global: {
        components: globalComponents
      }
    })

    // 初始状态为中文（省份）
    let keys = wrapper.findAllComponents(WdKey)
    expect(keys.length).toBe(38)
    const switchKey = keys.find((k) => k.props('text') === 'ABC')
    expect(switchKey).toBeTruthy()

    if (switchKey) {
      // 点击切换键
      await switchKey.vm.$emit('press', 'ABC', 'extra')
      await nextTick()

      // 验证切换到英文模式
      keys = wrapper.findAllComponents(WdKey)
      expect(keys.length).toBe(36)
      const backKey = keys.find((k) => k.props('text') === '省份')
      expect(backKey).toBeTruthy()

      // 再次点击切换回中文
      if (backKey) {
        await backKey.vm.$emit('press', '省份', 'extra')
        await nextTick()
        keys = wrapper.findAllComponents(WdKey)
        expect(keys.length).toBe(38)
      }
    }
  })

  test('车牌键盘 - 自动切换语言', async () => {
    const wrapper = mount(WdKeyboard, {
      props: {
        visible: true,
        modelValue: '',
        mode: 'car',
        autoSwitchLang: true
      },
      global: {
        components: globalComponents
      }
    })

    // 模拟点击省份（例如：粤）
    const provinceKey = wrapper.findAllComponents(WdKey).find((k) => k.props('text') === '粤')
    expect(provinceKey).toBeTruthy()

    if (provinceKey) {
      await provinceKey.vm.$emit('press', '粤', 'default') // 假设普通按键类型为空或default，这里用 index.vue 的逻辑实际 press 只传 text 和 type
      await nextTick()

      // 验证是否已切换到英文模式
      const keys = wrapper.findAllComponents(WdKey)
      expect(keys.length).toBe(36) // 英文模式按键数量
      expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['粤'])
    }
  })

  test('额外按键点击', async () => {
    const wrapper = mount(WdKeyboard, {
      props: {
        visible: true,
        modelValue: '',
        mode: 'custom',
        extraKey: 'X'
      },
      global: {
        components: globalComponents
      }
    })

    const extraKey = wrapper.findAllComponents(WdKey).find((k) => k.props('text') === 'X')
    expect(extraKey).toBeTruthy()

    if (extraKey) {
      await extraKey.vm.$emit('press', 'X', 'extra')
      expect(wrapper.emitted('input')).toBeTruthy()
      expect(wrapper.emitted('input')?.[0]).toEqual(['X'])
    }
  })

  test('关闭按钮加载状态', async () => {
    const wrapper = mount(WdKeyboard, {
      props: {
        visible: true,
        modelValue: '',
        mode: 'custom',
        closeButtonLoading: true
      },
      global: {
        components: globalComponents
      }
    })

    // 找到侧边栏的关闭按钮
    const closeKey = wrapper.findAllComponents(WdKey).find((k) => k.props('type') === 'close')
    expect(closeKey).toBeTruthy()
    expect(closeKey?.props('loading')).toBe(true)
  })
})

describe('WdKeyboard cancelText 可选取消入口', () => {
  test('cancelText 默认空字符串，不渲染取消入口也不产生头部', async () => {
    const wrapper = mount(WdKeyboard, {
      props: {
        visible: true,
        modelValue: ''
      },
      global: {
        components: globalComponents
      }
    })

    expect(wrapper.props('cancelText')).toBe('')
    expect(wrapper.find('.wd-keyboard__cancel').exists()).toBe(false)
    expect(wrapper.find('.wd-keyboard__header').exists()).toBe(false)
    wrapper.unmount()
  })

  test.each(['default', 'custom', 'car'] as const)('%s 模式可按 cancelText 动态显示取消入口，不依赖标题或完成文案', async (mode) => {
    const wrapper = mount(WdKeyboard, {
      props: {
        visible: true,
        modelValue: '',
        mode,
        extraKey: mode === 'custom' ? '.' : undefined,
        cancelText: '取消'
      },
      global: {
        components: globalComponents
      }
    })

    expect(wrapper.find('.wd-keyboard__header').exists()).toBe(true)
    expect(wrapper.find('.wd-keyboard__title').exists()).toBe(false)
    expect(wrapper.find('.wd-keyboard__close').exists()).toBe(false)
    expect(wrapper.find('.wd-keyboard__cancel').text()).toBe('取消')

    await wrapper.setProps({ cancelText: '' })
    expect(wrapper.find('.wd-keyboard__cancel').exists()).toBe(false)
    expect(wrapper.find('.wd-keyboard__header').exists()).toBe(false)

    await wrapper.setProps({ cancelText: 'Cancel' })
    expect(wrapper.find('.wd-keyboard__cancel').text()).toBe('Cancel')
    wrapper.unmount()
  })

  test('三种模式中标题、取消与右侧完成按钮共存；custom 模式头部不显示完成', async () => {
    for (const mode of ['default', 'custom', 'car'] as const) {
      const wrapper = mount(WdKeyboard, {
        props: {
          visible: true,
          modelValue: '',
          mode,
          extraKey: mode === 'custom' ? '.' : undefined,
          title: '输入密码',
          closeText: '完成',
          cancelText: '取消'
        },
        global: {
          components: globalComponents
        }
      })

      expect(wrapper.find('.wd-keyboard__title').text()).toBe('输入密码')
      expect(wrapper.find('.wd-keyboard__cancel').text()).toBe('取消')
      expect(wrapper.find('.wd-keyboard__close').exists()).toBe(mode !== 'custom')
      if (mode === 'custom') {
        const closeKey = wrapper.findAllComponents(WdKey).find((k) => k.props('type') === 'close')
        expect(closeKey?.props('text')).toBe('完成')
      }
      wrapper.unmount()
    }
  })

  test.each(['default', 'custom', 'car'] as const)('%s 模式动态切换取消文案保留多根标题及其状态', async (mode) => {
    const log: string[] = []
    const mounted = vi.fn()
    const unmounted = vi.fn()
    const TitleField = defineComponent({
      setup() {
        onMounted(mounted)
        onUnmounted(unmounted)
        const value = ref('')
        return () =>
          h('input', {
            class: 'title-start',
            value: value.value,
            onInput: (event: Event) => (value.value = (event.target as HTMLInputElement).value)
          })
      }
    })
    const wrapper = mount(WdKeyboard, {
      props: {
        visible: true,
        modelValue: '12',
        mode,
        extraKey: mode === 'custom' ? '.' : undefined,
        closeText: '完成',
        onClose: () => log.push('close'),
        'onUpdate:visible': (value: boolean) => log.push(`visible:${value}`)
      },
      slots: {
        title: () => [h(TitleField), h('text', { class: 'title-end' }, '补充')]
      },
      attachTo: document.body,
      global: {
        components: globalComponents
      }
    })

    const header = wrapper.get('.wd-keyboard__header')
    const expectHeader = (withCancel: boolean) => {
      expect(Array.from(header.element.children, (child) => child.className)).toEqual([
        ...(withCancel ? ['wd-keyboard__cancel'] : []),
        'title-start',
        'title-end',
        ...(mode === 'custom' ? [] : ['wd-keyboard__close'])
      ])
      expect(header.classes().includes('wd-keyboard__header--with-cancel')).toBe(withCancel)
    }
    const pressRightAction = async () => {
      if (mode === 'custom') {
        const closeKey = wrapper.findAllComponents(WdKey).find((item) => item.props('type') === 'close')!
        expect(closeKey.props('text')).toBe('完成')
        await closeKey.trigger('touchstart', { touches: [{ clientX: 1, clientY: 1 }] })
        await closeKey.trigger('touchend')
      } else {
        await wrapper.get('.wd-keyboard__close').trigger('click')
      }
    }

    expectHeader(false)
    const field = header.get<HTMLInputElement>('.title-start')
    await field.setValue('保留标题输入')
    field.element.focus()
    const expectStableTitle = () => {
      expect(mounted).toHaveBeenCalledTimes(1)
      expect(unmounted).not.toHaveBeenCalled()
      expect(header.get('.title-start').element).toBe(field.element)
      expect(field.element.value).toBe('保留标题输入')
      expect(document.activeElement).toBe(field.element)
    }
    expectStableTitle()
    await wrapper.setProps({ cancelText: '取消' })
    expectStableTitle()
    expectHeader(true)
    expect(header.get('.title-start + .title-end').text()).toBe('补充')
    await wrapper.get('.wd-keyboard__cancel').trigger('click')
    await pressRightAction()
    await wrapper.setProps({ cancelText: '' })
    expectStableTitle()
    expectHeader(false)
    await pressRightAction()
    expect(log).toEqual(['close', 'visible:false', 'close', 'visible:false', 'close', 'visible:false'])
    expect(wrapper.props('visible')).toBe(true)
    expect(wrapper.props('modelValue')).toBe('12')
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    wrapper.unmount()
    expect(unmounted).toHaveBeenCalledTimes(1)
  })

  test('取消点击沿用 close → update:visible(false) 顺序，不输入、不删除、不清空值、不触发完成键', async () => {
    const fixture = eventFixture(
      {
        modelValue: '12',
        mode: 'custom',
        extraKey: '.',
        title: '标题',
        closeText: '完成',
        closeButtonLoading: true,
        cancelText: '取消'
      },
      false
    )
    await nextTick()
    const digitKey = fixture.keyboard().findAllComponents(WdKey)[3]
    digitKey.vm.$emit('press', 3, '')
    expect(fixture.model.value).toBe('123')
    expect(fixture.log).toEqual(['input:3', 'model:123'])

    const closeKey = fixture
      .keyboard()
      .findAllComponents(WdKey)
      .find((key) => key.props('type') === 'close')
    expect(closeKey?.props('loading')).toBe(true)
    fixture.log.length = 0

    await fixture.keyboard().get('.wd-keyboard__cancel').trigger('click')
    expect(fixture.log).toEqual(['close', 'visible:false'])
    expect(fixture.model.value).toBe('123')
    expect(fixture.show.value).toBe(true)
    expect(fixture.keyboard().find('.wd-keyboard').exists()).toBe(true)
    expect(closeKey?.props('loading')).toBe(true)
    fixture.wrapper.unmount()
  })

  test('父级接受可见性更新后取消收起键盘，已输入值不变', async () => {
    const fixture = eventFixture({ modelValue: '12', mode: 'custom', extraKey: '.', closeText: '完成', cancelText: '取消' })
    await nextTick()
    await fixture.keyboard().get('.wd-keyboard__cancel').trigger('click')

    expect(fixture.log).toEqual(['close', 'visible:false'])
    expect(fixture.show.value).toBe(false)
    expect(fixture.keyboard().findComponent(WdPopup).props('modelValue')).toBe(false)
    expect(fixture.model.value).toBe('12')
    fixture.wrapper.unmount()
  })

  test('异步关闭由父级决定何时收起期间，取消不改本地显隐或值', async () => {
    const log: string[] = []
    const show = ref(true)
    const value = ref('12')
    let settle: (() => void) | undefined
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(WdKeyboard, {
              visible: show.value,
              modelValue: value.value,
              cancelText: '取消',
              onClose: () => {
                log.push('close')
                settle = () => {
                  show.value = false
                  log.push('settled')
                }
              },
              'onUpdate:visible': (next: boolean) => log.push(`visible:${next}`),
              'onUpdate:modelValue': (next: string) => log.push(`model:${next}`)
            })
        }
      }),
      {
        attachTo: document.body,
        global: {
          components: globalComponents
        }
      }
    )
    await nextTick()
    await wrapper.get('.wd-keyboard__cancel').trigger('click')

    expect(log).toEqual(['close', 'visible:false'])
    expect(show.value).toBe(true)
    expect(wrapper.findComponent(WdPopup).props('modelValue')).toBe(true)
    expect(value.value).toBe('12')

    settle?.()
    await nextTick()
    expect(log).toEqual(['close', 'visible:false', 'settled'])
    expect(show.value).toBe(false)
    expect(value.value).toBe('12')
    wrapper.unmount()
  })

  test('未提供取消文案时完成与遮罩仍按旧契约触发一次 close', async () => {
    const closeFixture = eventFixture({ closeText: '完成', title: '标题' })
    await nextTick()
    await closeFixture.keyboard().get('.wd-keyboard__close').trigger('click')
    expect(closeFixture.log).toEqual(['close', 'visible:false'])

    const maskFixture = eventFixture({ cancelText: '' })
    await nextTick()
    maskFixture.keyboard().findComponent(WdPopup).vm.$emit('click-modal')
    expect(maskFixture.log).toEqual(['close', 'visible:false'])
    closeFixture.wrapper.unmount()
    maskFixture.wrapper.unmount()
  })

  test('取消请求后卸载不重复触发，附着节点随组件销毁清理', async () => {
    const fixture = eventFixture({ cancelText: '取消' }, false)
    await nextTick()
    await fixture.keyboard().get('.wd-keyboard__cancel').trigger('click')
    expect(fixture.log).toEqual(['close', 'visible:false'])
    fixture.wrapper.unmount()
    await nextTick()
    expect(fixture.log).toEqual(['close', 'visible:false'])
    expect(document.querySelector('.wd-keyboard')).toBeNull()
  })

  test.runIf(isH5)('H5 取消入口可聚焦，Enter 与 Space 激活一次并阻止默认行为和冒泡', async () => {
    for (const key of ['Enter', ' ']) {
      const fixture = eventFixture({ modelValue: '12', cancelText: '取消' })
      await nextTick()
      const cancel = fixture.keyboard().get<HTMLElement>('.wd-keyboard__cancel')
      expect(cancel.attributes('role')).toBe('button')
      expect(cancel.attributes('tabindex')).toBe('0')
      expect(cancel.attributes('aria-label')).toBe('取消')

      cancel.element.focus()
      expect(document.activeElement).toBe(cancel.element)
      const outerListener = vi.fn()
      document.addEventListener('keydown', outerListener)
      const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })
      expect(cancel.element.dispatchEvent(event)).toBe(false)
      document.removeEventListener('keydown', outerListener)

      expect(event.defaultPrevented).toBe(true)
      expect(outerListener).not.toHaveBeenCalled()
      expect(fixture.log).toEqual(['close', 'visible:false'])
      expect(fixture.model.value).toBe('12')
      fixture.wrapper.unmount()
    }
  })

  test.runIf(isH5)('H5 取消入口忽略输入法组合、重复、修饰键和非激活键', async () => {
    const fixture = eventFixture({ cancelText: '取消' }, false)
    await nextTick()
    const cancel = fixture.keyboard().get<HTMLElement>('.wd-keyboard__cancel')
    cancel.element.focus()
    for (const init of [
      { key: 'Enter', isComposing: true },
      { key: 'Enter', repeat: true },
      { key: 'Enter', ctrlKey: true },
      { key: 'Enter', metaKey: true },
      { key: 'Enter', altKey: true },
      { key: 'a' },
      { key: 'Tab' },
      { key: 'Escape' }
    ]) {
      cancel.element.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init }))
    }
    await nextTick()
    expect(fixture.log).toEqual([])
    expect(cancel.element.getAttribute('role')).toBe('button')
    fixture.wrapper.unmount()
  })

  test.runIf(!isH5)('非 H5 取消入口不输出 Web ARIA/tabindex，也不绑定取消键盘处理', async () => {
    const fixture = eventFixture({ cancelText: '取消' })
    await nextTick()
    const cancel = fixture.keyboard().get<HTMLElement>('.wd-keyboard__cancel')
    expect(cancel.attributes('role')).toBeUndefined()
    expect(cancel.attributes('tabindex')).toBeUndefined()
    expect(cancel.attributes('aria-label')).toBeUndefined()

    await cancel.trigger('keydown', { key: 'Enter' })
    expect(fixture.log).toEqual([])
    await cancel.trigger('click')
    expect(fixture.log).toEqual(['close', 'visible:false'])
    fixture.wrapper.unmount()
  })
})
