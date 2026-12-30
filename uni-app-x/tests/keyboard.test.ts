import { expectThemeBackground } from './theme-pilot/platform'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, onMounted, onUnmounted, ref } from 'vue'
import WdKeyboard from '../uni_modules/wot-ui-x/components/wd-keyboard/wd-keyboard.vue'
import WdKey from '../uni_modules/wot-ui-x/components/wd-keyboard/key/wd-key.vue'
import WdConfigProvider from '../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue'
import { resolveTheme } from '../uni_modules/wot-ui-x/styles/theme'
import WdPopup from '../uni_modules/wot-ui-x/components/wd-popup/wd-popup.vue'

enableAutoUnmount(afterEach)

beforeEach(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => {})
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

async function flush(times = 8) {
  for (let index = 0; index < times; index++) await nextTick()
}

async function mountKeyboard(props: Record<string, unknown> = {}) {
  const wrapper = mount(WdKeyboard, { props: { visible: true, ...props }, attachTo: document.body })
  await flush()
  return wrapper
}

function keyList(wrapper: Awaited<ReturnType<typeof mountKeyboard>>) {
  return wrapper.findAllComponents(WdKey)
}

function press(wrapper: Awaited<ReturnType<typeof mountKeyboard>>, text: string | number | undefined, type: '' | 'delete' | 'extra' | 'close' = '') {
  // 未传 deleteText 时 Key 的 text 会落到默认 ''，按 type 定位删除键。
  const key = keyList(wrapper).find((item) =>
    text === undefined ? item.props('type') === type : item.props('text') === text && item.props('type') === type
  )
  expect(key, `缺少按键：${String(text)}/${type}`).toBeTruthy()
  key!.vm.$emit('press', text, type)
}

/** 用父级记录跨事件顺序；直接 mount 只能按事件名分组。 */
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
            onInput: (text: string | number) => log.push(`input:${String(text)}`),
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
    { attachTo: document.body }
  )
  return { wrapper, log, show, model, keyboard: () => wrapper.findComponent(WdKeyboard) }
}

describe('Keyboard 公共 API 与旧版默认值', () => {
  it('默认值与旧版一致，且不伪造 Popup 没有的安全区属性', async () => {
    const wrapper = await mountKeyboard({ visible: false })
    expect(wrapper.props()).toMatchObject({
      customClass: '',
      customStyle: '',
      visible: false,
      modelValue: '',
      mode: 'default',
      zIndex: 100,
      maxlength: Infinity,
      showDeleteKey: true,
      randomKeyOrder: false,
      closeButtonLoading: false,
      modal: false,
      hideOnClickOutside: true,
      lockScroll: true,
      safeAreaInsetBottom: true,
      rootPortal: false,
      autoSwitchLang: false
    })
    expect(wrapper.props().title).toBeUndefined()
    expect(wrapper.props().closeText).toBeUndefined()
    expect(wrapper.props().deleteText).toBeUndefined()
    expect(wrapper.props().cancelText).toBe('')
    expect(wrapper.props().extraKey).toBeUndefined()
    expect(wrapper.props().carLang).toBeUndefined()
    expect(Object.keys(WdPopup.props)).not.toContain('safeAreaInsetBottom')
  })

  it('visible 镜像到 Popup；外部改值同步，内部关闭只发事件', async () => {
    const wrapper = await mountKeyboard({ visible: false })
    expect(wrapper.findComponent(WdPopup).props('modelValue')).toBe(false)
    await wrapper.setProps({ visible: true })
    await flush()
    expect(wrapper.findComponent(WdPopup).props('modelValue')).toBe(true)
    expect(wrapper.find('.wd-keyboard').exists()).toBe(true)
  })

  it('customClass/customStyle 应用到键盘内容根', async () => {
    const wrapper = await mountKeyboard({ customClass: 'my-keyboard', customStyle: 'margin-top:6px;' })
    const root = wrapper.get('.wd-keyboard')
    expect(root.classes()).toContain('my-keyboard')
    expect((root.element as HTMLElement).style.marginTop).toBe('6px')
  })
})

describe('Keyboard 模式与按键布局（12/13/14/38/36）', () => {
  it('default：1-9、额外键、0、删除键共 12 个', async () => {
    const wrapper = await mountKeyboard({ extraKey: '.' })
    expect(keyList(wrapper)).toHaveLength(12)
    expect(keyList(wrapper).map((item) => item.props('text'))).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, '.', 0, ''])
    expect(keyList(wrapper)[11].props('type')).toBe('delete')
  })

  it('custom 单额外键 13 个；双额外键 14 个', async () => {
    const single = await mountKeyboard({ mode: 'custom', extraKey: '.', closeText: '完成' })
    expect(keyList(single)).toHaveLength(13)
    expect(keyList(single).filter((item) => item.props('type') === 'extra')).toHaveLength(1)
    expect(keyList(single).filter((item) => item.props('wider') === true)).toHaveLength(1)

    const double = await mountKeyboard({ mode: 'custom', extraKey: ['00', '.'], closeText: '完成' })
    expect(keyList(double)).toHaveLength(14)
    expect(keyList(double).filter((item) => item.props('type') === 'extra')).toHaveLength(2)
  })

  it('custom 额外键数组长度非法时沿用旧布局：只有 1-9 与右侧栏', async () => {
    const empty = await mountKeyboard({ mode: 'custom', extraKey: [], closeText: '完成' })
    expect(keyList(empty)).toHaveLength(11)
    expect(keyList(empty).filter((item) => item.props('type') === 'extra')).toHaveLength(0)

    const three = await mountKeyboard({ mode: 'custom', extraKey: ['a', 'b', 'c'], closeText: '完成' })
    expect(keyList(three)).toHaveLength(11)
  })

  it('car 中文 38 键、英文 36 键；语言键文案随模式变化', async () => {
    const zh = await mountKeyboard({ mode: 'car' })
    expect(keyList(zh)).toHaveLength(38)
    expect(keyList(zh).some((item) => item.props('text') === 'ABC' && item.props('type') === 'extra')).toBe(true)

    const en = await mountKeyboard({ mode: 'car', carLang: 'en' })
    expect(keyList(en)).toHaveLength(36)
    expect(keyList(en).some((item) => item.props('text') === '省份' && item.props('type') === 'extra')).toBe(true)
  })

  it('showDeleteKey=false 时 default 第 4 行删除位退化为空普通键', async () => {
    const wrapper = await mountKeyboard({ showDeleteKey: false })
    const last = keyList(wrapper)[11]
    expect(last.props('type')).toBe('')
    expect(last.props('text')).toBe('')
  })
})

describe('Keyboard 事件顺序、受控更新与边界', () => {
  it('普通键先 input(text) 后 update:modelValue；数字载荷保持 number', async () => {
    const f = eventFixture({ modelValue: '123' })
    await flush()
    f.keyboard().findAllComponents(WdKey)[3].vm.$emit('press', 4, '')
    expect(f.log).toEqual(['input:4', 'model:1234'])
  })

  it('删除键先 delete 后 update；空值仍可 delete', async () => {
    const f = eventFixture({ modelValue: '12' })
    await flush()
    press(f.keyboard(), undefined, 'delete')
    expect(f.log).toEqual(['delete', 'model:1'])

    const empty = eventFixture({ modelValue: '' })
    await flush()
    press(empty.keyboard(), undefined, 'delete')
    expect(empty.log).toEqual(['delete', 'model:'])
  })

  it('关闭先 close 后 update:visible(false)；父级拒绝时不改本地显隐', async () => {
    const accepted = eventFixture({ modelValue: '', closeText: '完成', title: '标题' }, false)
    await flush()
    await accepted.keyboard().get('.wd-keyboard__close').trigger('click')
    expect(accepted.log).toEqual(['close', 'visible:false'])
    expect(accepted.keyboard().find('.wd-keyboard').exists()).toBe(true)
  })

  it('close 键（右侧栏）同样只发一次关闭请求', async () => {
    const f = eventFixture({ mode: 'custom', extraKey: '.', closeText: '完成' })
    await flush()
    const closeKey = f
      .keyboard()
      .findAllComponents(WdKey)
      .find((item) => item.props('type') === 'close')
    closeKey!.vm.$emit('press', '完成', 'close')
    expect(f.log).toEqual(['close', 'visible:false'])
  })

  it('maxlength 使用追加前比较：达到上限拒绝输入，删除始终有效', async () => {
    const full = eventFixture({ modelValue: '123', maxlength: 3 })
    await flush()
    full.keyboard().findAllComponents(WdKey)[3].vm.$emit('press', 4, '')
    expect(full.log).toEqual([])

    const del = eventFixture({ modelValue: '123', maxlength: 3 })
    await flush()
    press(del.keyboard(), undefined, 'delete')
    expect(del.log).toEqual(['delete', 'model:12'])
  })

  it('maxlength 为 Infinity 时默认不限长', async () => {
    const f = eventFixture({ modelValue: '12345678901234567890' })
    await flush()
    f.keyboard().findAllComponents(WdKey)[3].vm.$emit('press', 4, '')
    expect(f.log).toEqual(['input:4', 'model:123456789012345678904'])
  })

  it('extraKey 为 00 时可超过一位：旧版软上限语义保留', async () => {
    const f = eventFixture({ modelValue: '12', maxlength: 3, mode: 'custom', extraKey: ['00', '.'] })
    await flush()
    const extra = f
      .keyboard()
      .findAllComponents(WdKey)
      .find((item) => item.props('text') === '00')
    extra!.vm.$emit('press', '00', 'extra')
    expect(f.log).toEqual(['input:00', 'model:1200'])
  })
})

describe('Keyboard 车牌语言控制与自动切换', () => {
  it('受控手动切换只发 update:carLang，不擅自改外部值；父级接受后才换布局', async () => {
    const wrapper = await mountKeyboard({ mode: 'car', carLang: 'en' })
    // 英文模式的切换键文案是“省份”。
    press(wrapper, '省份', 'extra')
    expect(wrapper.emitted('update:carLang')).toEqual([['zh']])
    expect(keyList(wrapper)).toHaveLength(36)
    await wrapper.setProps({ carLang: 'zh' })
    await flush()
    expect(keyList(wrapper)).toHaveLength(38)
  })

  it('非受控手动切换在内部完成 zh → en → zh', async () => {
    const wrapper = await mountKeyboard({ mode: 'car' })
    expect(keyList(wrapper)).toHaveLength(38)
    press(wrapper, 'ABC', 'extra')
    await flush()
    expect(wrapper.emitted('update:carLang')).toBeUndefined()
    expect(keyList(wrapper)).toHaveLength(36)
    press(wrapper, '省份', 'extra')
    await flush()
    expect(keyList(wrapper)).toHaveLength(38)
  })

  it('非受控 autoSwitchLang：首位输入切英文，删空回到中文', async () => {
    const wrapper = await mountKeyboard({ mode: 'car', autoSwitchLang: true })
    press(wrapper, '粤', '')
    expect(wrapper.emitted('input')).toEqual([['粤']])
    expect(wrapper.emitted('update:modelValue')).toEqual([['粤']])
    await wrapper.setProps({ modelValue: '粤' })
    await flush()
    expect(keyList(wrapper)).toHaveLength(36)

    press(wrapper, undefined, 'delete')
    expect(wrapper.emitted('update:modelValue')?.[1]).toEqual([''])
    await wrapper.setProps({ modelValue: '' })
    await flush()
    expect(keyList(wrapper)).toHaveLength(38)
  })

  it('受控 carLang 下自动切换只写内部值：布局仍按 prop，且不发 update:carLang', async () => {
    const wrapper = await mountKeyboard({ mode: 'car', carLang: 'zh', autoSwitchLang: true })
    press(wrapper, '粤', '')
    await flush()
    expect(wrapper.emitted('input')).toEqual([['粤']])
    expect(wrapper.emitted('update:carLang')).toBeUndefined()
    expect(keyList(wrapper)).toHaveLength(38)
  })
})

describe('Keyboard 随机顺序、标题与关闭条件', () => {
  it('只打乱 1-9，0 与删除键固定；改值不重洗', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.5)
    const wrapper = await mountKeyboard({ randomKeyOrder: true, extraKey: '.' })
    const digits = keyList(wrapper)
      .slice(0, 9)
      .map((item) => item.props('text'))
    expect([...digits].sort()).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9])
    expect(keyList(wrapper)[9].props('text')).toBe('.')
    expect(keyList(wrapper)[10].props('text')).toBe(0)
    expect(keyList(wrapper)[11].props('type')).toBe('delete')
    const before = keyList(wrapper).map((item) => item.props('text'))
    await wrapper.setProps({ modelValue: '1' })
    await flush()
    expect(keyList(wrapper).map((item) => item.props('text'))).toEqual(before)
  })

  it('title 与 title slot 决定头部；custom 模式头部不显示关闭', async () => {
    const plain = await mountKeyboard({})
    expect(plain.find('.wd-keyboard__header').exists()).toBe(false)

    const titled = await mountKeyboard({ title: '输入密码' })
    expect(titled.get('.wd-keyboard__title').text()).toBe('输入密码')

    const withSlot = mount(WdKeyboard, {
      props: { visible: true },
      slots: { title: '<text class="custom-title">自定义标题</text>' },
      attachTo: document.body
    })
    await flush()
    expect(withSlot.find('.custom-title').exists()).toBe(true)

    const custom = await mountKeyboard({ mode: 'custom', extraKey: '.', title: '标题', closeText: '完成' })
    expect(custom.find('.wd-keyboard__title').exists()).toBe(true)
    expect(custom.find('.wd-keyboard__close').exists()).toBe(false)
  })

  it('closeText 只在 default/car 头部显示关闭；关闭按钮加载状态传给 close 键', async () => {
    const defaultMode = await mountKeyboard({ closeText: '完成' })
    expect(defaultMode.find('.wd-keyboard__close').exists()).toBe(true)

    const custom = await mountKeyboard({ mode: 'custom', extraKey: '.', closeText: '完成', closeButtonLoading: true })
    const closeKey = keyList(custom).find((item) => item.props('type') === 'close')
    expect(closeKey!.props('loading')).toBe(true)
  })
})

describe('Keyboard Popup 映射、透明遮罩与安全区', () => {
  it('旧 modal 实际取 hideOnClickOutside；modal=false 只是遮罩透明', async () => {
    const transparent = await mountKeyboard({ modal: false, hideOnClickOutside: true })
    const popup = transparent.findComponent(WdPopup)
    expect(popup.props('modal')).toBe(true)
    expect(popup.props('modalStyle')).toBe('background-color:transparent;')
    expect((transparent.get('.wd-overlay').element as HTMLElement).style.backgroundColor).toBe('transparent')
    expect((transparent.get('.wd-overlay').element as HTMLElement).style.pointerEvents).toBe('auto')
    expect(popup.props('closeOnClickModal')).toBe(false)
    expect(popup.props('position')).toBe('bottom')

    const hiddenOutside = await mountKeyboard({ hideOnClickOutside: false })
    expect(hiddenOutside.findComponent(WdPopup).props('modal')).toBe(false)

    const dark = await mountKeyboard({ modal: true })
    expect(dark.findComponent(WdPopup).props('modalStyle')).toBe('')
    expect((dark.get('.wd-overlay').element as HTMLElement).style.backgroundColor).not.toBe('transparent')
  })

  it('zIndex / lockScroll / rootPortal 透传到 Popup', async () => {
    const wrapper = await mountKeyboard({ zIndex: 120, lockScroll: false, rootPortal: true })
    const popup = wrapper.findComponent(WdPopup)
    expect(popup.props('zIndex')).toBe(120)
    expect(popup.props('lockScroll')).toBe(false)
    expect(popup.props('rootPortal')).toBe(true)
  })

  it('点击遮罩发 close + update:visible(false)，只发一次', async () => {
    const f = eventFixture({})
    await flush()
    f.keyboard().findComponent(WdPopup).vm.$emit('click-modal')
    expect(f.log).toEqual(['close', 'visible:false'])
  })

  it('实际遮罩点击在父级拒绝时保持可见，不绕过受控值', async () => {
    const f = eventFixture({}, false)
    await flush()
    await f.keyboard().get('.wd-overlay').trigger('click')
    await flush()
    expect(f.log).toEqual(['close', 'visible:false'])
    expect(f.keyboard().findComponent(WdPopup).props('modelValue')).toBe(true)
  })

  it('safeAreaInsetBottom 由键盘根节点补一次 inset，Popup 不重复', async () => {
    vi.stubGlobal('uni', { getWindowInfo: () => ({ safeAreaInsets: { bottom: 34 } }) })
    const wrapper = await mountKeyboard({})
    expect((wrapper.get('.wd-keyboard').element as HTMLElement).style.paddingBottom).toBe('34px')
    await wrapper.setProps({ safeAreaInsetBottom: false })
    await flush()
    expect((wrapper.get('.wd-keyboard').element as HTMLElement).style.paddingBottom).toBe('0px')
    expect(wrapper.findComponent(WdPopup).props('customStyle')).toBe('')
  })

  it('只提供 safeArea/screenHeight 时仅微信按旧 Popup 公式换算', async () => {
    vi.stubGlobal('uni', { getWindowInfo: () => ({ screenHeight: 812, safeArea: { bottom: 778 } }) })
    const wrapper = await mountKeyboard({})
    const isWeixin = (process.env.WOT_X_TEST_PLATFORM || 'mp-weixin') === 'mp-weixin'
    expect((wrapper.get('.wd-keyboard').element as HTMLElement).style.paddingBottom).toBe(isWeixin ? '34px' : '0px')
  })

  it('窗口 API 缺失或抛错时安全区回退 0', async () => {
    vi.stubGlobal('uni', {
      getWindowInfo: () => {
        throw new Error('no window')
      }
    })
    const wrapper = await mountKeyboard({})
    expect((wrapper.get('.wd-keyboard').element as HTMLElement).style.paddingBottom).toBe('0px')
  })
})

describe('Keyboard cancelText 可选取消入口', () => {
  it('cancelText 默认空字符串，不渲染取消入口也不产生头部', async () => {
    const wrapper = await mountKeyboard({})
    expect(wrapper.props('cancelText')).toBe('')
    expect(wrapper.find('.wd-keyboard__cancel').exists()).toBe(false)
    expect(wrapper.find('.wd-keyboard__header').exists()).toBe(false)
  })

  it('三种模式可按 dynamic cancelText 显示取消入口，不依赖标题或完成文案', async () => {
    for (const mode of ['default', 'custom', 'car'] as const) {
      const wrapper = await mountKeyboard({
        mode,
        ...(mode === 'custom' ? { extraKey: '.' } : {}),
        cancelText: '取消'
      })
      expect(wrapper.find('.wd-keyboard__header').exists()).toBe(true)
      expect(wrapper.find('.wd-keyboard__title').exists()).toBe(false)
      expect(wrapper.find('.wd-keyboard__close').exists()).toBe(false)
      expect(wrapper.get('.wd-keyboard__cancel').text()).toBe('取消')

      await wrapper.setProps({ cancelText: '' })
      await flush()
      expect(wrapper.find('.wd-keyboard__cancel').exists()).toBe(false)
      expect(wrapper.find('.wd-keyboard__header').exists()).toBe(false)

      await wrapper.setProps({ cancelText: 'Cancel' })
      await flush()
      expect(wrapper.get('.wd-keyboard__cancel').text()).toBe('Cancel')
    }
  })

  it('三种模式中标题、取消与右侧完成按钮共存；custom 头部无完成而侧栏完成键保留加载态', async () => {
    for (const mode of ['default', 'custom', 'car'] as const) {
      const wrapper = await mountKeyboard({
        mode,
        ...(mode === 'custom' ? { extraKey: '.', closeButtonLoading: true } : {}),
        title: '输入密码',
        closeText: '完成',
        cancelText: '取消'
      })
      expect(wrapper.get('.wd-keyboard__title').text()).toBe('输入密码')
      expect(wrapper.get('.wd-keyboard__cancel').text()).toBe('取消')
      expect(wrapper.find('.wd-keyboard__close').exists()).toBe(mode !== 'custom')
      if (mode === 'custom') {
        const closeKey = keyList(wrapper).find((item) => item.props('type') === 'close')
        expect(closeKey?.props('text')).toBe('完成')
        expect(closeKey?.props('loading')).toBe(true)
      }
    }
  })

  it.each(['default', 'custom', 'car'] as const)('%s 模式动态切换取消文案保留多根标题及其状态', async (mode) => {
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
      slots: { title: () => [h(TitleField), h('text', { class: 'title-end' }, '补充')] },
      attachTo: document.body
    })
    await flush()

    const header = wrapper.get('.wd-keyboard__header')
    const expectHeader = (withCancel: boolean) => {
      const children = Array.from(header.element.children)
      const expected = [
        ...(withCancel ? ['wd-keyboard__cancel'] : []),
        'title-start',
        'title-end',
        ...(mode === 'custom' ? [] : ['wd-keyboard__close'])
      ]
      expect(children).toHaveLength(expected.length)
      expected.forEach((className, index) => expect(children[index].classList.contains(className)).toBe(true))
      expect(header.classes().includes('wd-keyboard__header--with-cancel')).toBe(withCancel)
    }
    const pressRightAction = async () => {
      if (mode === 'custom') {
        const closeKey = keyList(wrapper).find((item) => item.props('type') === 'close')!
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

  it('取消点击沿用 close → update:visible(false)，不输入、不删除、不清值、不触发完成键', async () => {
    const f = eventFixture(
      {
        modelValue: '12',
        mode: 'custom',
        extraKey: '.',
        closeText: '完成',
        closeButtonLoading: true,
        title: '标题',
        cancelText: '取消'
      },
      false
    )
    await flush()
    press(f.keyboard(), 3, '')
    expect(f.model.value).toBe('123')
    expect(f.log).toEqual(['input:3', 'model:123'])
    const closeKey = f
      .keyboard()
      .findAllComponents(WdKey)
      .find((item) => item.props('type') === 'close')
    expect(closeKey?.props('loading')).toBe(true)
    f.log.length = 0

    await f.keyboard().get('.wd-keyboard__cancel').trigger('click')
    expect(f.log).toEqual(['close', 'visible:false'])
    expect(f.model.value).toBe('123')
    expect(f.show.value).toBe(true)
    expect(f.keyboard().findComponent(WdPopup).props('modelValue')).toBe(true)
    expect(closeKey?.props('loading')).toBe(true)
  })

  it('三种模式下父级接受时取消只收起键盘，已输入值不变', async () => {
    for (const mode of ['default', 'custom', 'car'] as const) {
      const f = eventFixture({
        modelValue: '12',
        mode,
        ...(mode === 'custom' ? { extraKey: '.', closeText: '完成' } : {}),
        cancelText: '取消'
      })
      await flush()
      await f.keyboard().get('.wd-keyboard__cancel').trigger('click')
      expect(f.log).toEqual(['close', 'visible:false'])
      expect(f.show.value).toBe(false)
      expect(f.keyboard().findComponent(WdPopup).props('modelValue')).toBe(false)
      expect(f.model.value).toBe('12')
      f.wrapper.unmount()
    }
  })

  it('父级异步决定收起时仍保持可见且值不变，完成结算后收起', async () => {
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
      { attachTo: document.body }
    )
    await flush()
    await wrapper.get('.wd-keyboard__cancel').trigger('click')
    await flush()
    expect(log).toEqual(['close', 'visible:false'])
    expect(show.value).toBe(true)
    expect(wrapper.findComponent(WdPopup).props('modelValue')).toBe(true)
    expect(value.value).toBe('12')

    settle?.()
    await flush()
    expect(log).toEqual(['close', 'visible:false', 'settled'])
    expect(show.value).toBe(false)
    expect(value.value).toBe('12')
  })

  it('未提供取消文案时完成与遮罩仍按旧契约触发一次 close', async () => {
    const closeFixture = eventFixture({ closeText: '完成', title: '标题' })
    await flush()
    await closeFixture.keyboard().get('.wd-keyboard__close').trigger('click')
    expect(closeFixture.log).toEqual(['close', 'visible:false'])

    const maskFixture = eventFixture({ cancelText: '' })
    await flush()
    maskFixture.keyboard().findComponent(WdPopup).vm.$emit('click-modal')
    expect(maskFixture.log).toEqual(['close', 'visible:false'])
  })

  it('取消入口与关闭入口共存时 close 仍只发一次关闭请求', async () => {
    const f = eventFixture({ cancelText: '取消', closeText: '完成', title: '标题' })
    await flush()
    await f.keyboard().get('.wd-keyboard__close').trigger('click')
    expect(f.log).toEqual(['close', 'visible:false'])
    expect(f.model.value).toBe('')
  })

  it('取消按下后卸载不触发额外事件，触摸态随节点销毁', async () => {
    const f = eventFixture({ cancelText: '取消' }, false)
    await flush()
    const cancel = f.keyboard().get('.wd-keyboard__cancel')
    await cancel.trigger('touchstart')
    await cancel.trigger('touchend')
    expect(f.log).toEqual([])
    f.wrapper.unmount()
    await flush()
    expect(f.log).toEqual([])
    expect(document.querySelector('.wd-keyboard')).toBeNull()
  })

  it.runIf(process.env.WOT_X_TEST_PLATFORM === 'h5')('Web 取消入口可聚焦，Enter 与 Space 激活一次并阻止默认行为和冒泡', async () => {
    for (const key of ['Enter', ' ']) {
      const f = eventFixture({ modelValue: '12', cancelText: '取消' })
      await flush()
      const cancel = f.keyboard().get<HTMLElement>('.wd-keyboard__cancel')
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
      expect(f.log).toEqual(['close', 'visible:false'])
      expect(f.model.value).toBe('12')
      f.wrapper.unmount()
    }
  })

  it.runIf(process.env.WOT_X_TEST_PLATFORM === 'h5')('Web 取消入口忽略输入法组合、重复、修饰键和非激活键', async () => {
    const f = eventFixture({ cancelText: '取消' }, false)
    await flush()
    const cancel = f.keyboard().get<HTMLElement>('.wd-keyboard__cancel')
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
    await flush()
    expect(f.log).toEqual([])
  })

  it.runIf(process.env.WOT_X_TEST_PLATFORM !== 'h5')('非 Web 取消入口不输出 ARIA/tabindex 与键盘处理', async () => {
    const f = eventFixture({ cancelText: '取消' }, false)
    await flush()
    const cancel = f.keyboard().get<HTMLElement>('.wd-keyboard__cancel')
    expect(cancel.attributes('role')).toBeUndefined()
    expect(cancel.attributes('tabindex')).toBeUndefined()
    expect(cancel.attributes('aria-label')).toBeUndefined()
    await cancel.trigger('keydown', { key: 'Enter' })
    await flush()
    expect(f.log).toEqual([])
    await cancel.trigger('click')
    expect(f.log).toEqual(['close', 'visible:false'])
  })
})

describe('Keyboard 生成令牌的实际消费', () => {
  it('取消与完成动态复用完整 padding 简写，保留 calc 内部空格', async () => {
    const wrapper = mount(WdConfigProvider, {
      slots: { default: () => h(WdKeyboard, { visible: true, closeText: '完成', cancelText: '取消' }) }
    })
    for (const padding of ['4px 10px', 'calc(2px + 2px) 10px', '1px 2px 3px 4px', '2px calc(3px + 7px)']) {
      await wrapper.setProps({ themeVars: { keyboardClosePadding: padding } })
      await flush()
      const expected = document.createElement('div')
      expected.style.padding = padding
      expect(expected.style.padding).not.toBe('')
      const close = wrapper.get<HTMLElement>('.wd-keyboard__close').element.style
      const cancel = wrapper.get<HTMLElement>('.wd-keyboard__cancel').element.style
      expect(close.padding).toBe(expected.style.padding)
      expect([cancel.paddingTop, cancel.paddingRight, cancel.paddingBottom, cancel.paddingLeft]).toEqual([
        close.paddingTop,
        close.paddingRight,
        close.paddingBottom,
        close.paddingLeft
      ])
    }
  })

  it('局部组件覆盖优先，基础依赖仍传递，四值 padding 不截断', async () => {
    const wrapper = mount(WdConfigProvider, {
      props: {
        themeVars: {
          keyboardBg: '#112233',
          keyboardColor: '#223344',
          keyboardClosePadding: '1px 2px 3px 4px',
          keyboardCloseFontSize: '19px',
          keyboardCloseOpacityHover: '0.25',
          keyboardKeyHeight: '60px',
          keyboardKeyBgActive: '#334455'
        }
      },
      slots: { default: () => h(WdKeyboard, { visible: true, closeText: '完成', cancelText: '取消', title: '标题' }) }
    })
    await flush()
    expectThemeBackground((wrapper.get('.wd-keyboard').element as HTMLElement).style.backgroundColor, 'keyboard-bg', 'rgb(17, 34, 51)')
    const close = wrapper.get('.wd-keyboard__close')
    const cancel = wrapper.get('.wd-keyboard__cancel')
    expect((close.element as HTMLElement).style.padding).toBe('1px 2px 3px 4px')
    expect((cancel.element as HTMLElement).style.padding).toBe('1px 2px 3px 4px')
    expect((cancel.element as HTMLElement).style.color).toBe((close.element as HTMLElement).style.color)
    expect(cancel.get<HTMLElement>('text').element.style.fontSize).toBe('19px')
    expect(close.get<HTMLElement>('text').element.style.fontSize).toBe('19px')
    await close.trigger('touchstart')
    expect((close.element as HTMLElement).style.opacity).toBe('0.25')
    await cancel.trigger('touchstart')
    expect((cancel.element as HTMLElement).style.opacity).toBe('0.25')
    await cancel.trigger('touchcancel')
    expect((cancel.element as HTMLElement).style.opacity).toBe('1')
    const key = wrapper.findComponent(WdKey)
    expect((key.get('.wd-key').element as HTMLElement).style.height).toBe('60px')
    expect(key.get<HTMLElement>('text').element.style.color).toBe('rgb(34, 51, 68)')
    await key.get('.wd-key-wrapper').trigger('touchstart', { touches: [{ pageX: 1, pageY: 1 }] })
    expect((key.get('.wd-key').element as HTMLElement).style.backgroundColor).toBe('rgb(51, 68, 85)')
    await wrapper.setProps({ theme: 'dark', themeVars: { primary6: '#445566' } })
    await flush()
    expect((close.element as HTMLElement).style.color).toBe('rgb(68, 85, 102)')
    expect((cancel.element as HTMLElement).style.color).toBe('rgb(68, 85, 102)')
    expect(cancel.get<HTMLElement>('text').element.style.color).toBe('rgb(68, 85, 102)')
    const dark = resolveTheme('dark')
    const expected = document.createElement('div')
    expected.style.backgroundColor = dark['keyboard-bg']
    expectThemeBackground((wrapper.get('.wd-keyboard').element as HTMLElement).style.backgroundColor, 'keyboard-bg', expected.style.backgroundColor)
  })
})
