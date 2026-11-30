import { expectThemeBackground } from './theme-pilot/platform'
import { afterEach, describe, expect, it } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import { h, nextTick, reactive } from 'vue'
import type { CSSProperties } from 'vue'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import WdSkeleton from '../uni_modules/wot-ui-x/components/wd-skeleton/wd-skeleton.vue'
import WdConfigProvider from '../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue'
import type { SkeletonRowCol } from '../uni_modules/wot-ui-x/components/wd-skeleton/types'
import { resolveTheme } from '../uni_modules/wot-ui-x/styles/theme'

enableAutoUnmount(afterEach)

const lightTokens = resolveTheme('light')
const darkTokens = resolveTheme('dark')
/** 关键帧契约直接读组件样式源文件；CSS 在 jsdom 中不参与渲染。 */
const skeletonScss = readFileSync(
  [
    resolve(process.cwd(), 'uni-app-x/uni_modules/wot-ui-x/components/wd-skeleton/index.scss'),
    resolve(process.cwd(), 'uni_modules/wot-ui-x/components/wd-skeleton/index.scss')
  ].find((file) => existsSync(file)) || '',
  'utf8'
)

/** jsdom 把内联样式解析进 CSSOM，按属性读取可避开格式归一化。 */
function css(target: { element: Element }, property: string): string {
  return (target.element as HTMLElement).style.getPropertyValue(property)
}

/** 交给 CSSOM 归一化期望值，使十六进制颜色与 rgb()/rgba() 可直接比较。 */
function normalize(property: string, value: string): string {
  const probe = document.createElement('div')
  probe.style.setProperty(property, value)
  return probe.style.getPropertyValue(property)
}

function colStyles(wrapper: VueWrapper<any>): string[] {
  return wrapper.findAll('.wd-skeleton__col').map((col) => col.attributes('style') || '')
}

function expectSafeStyle(wrapper: VueWrapper<any>) {
  for (const style of colStyles(wrapper)) {
    expect(style).not.toMatch(/NaN|Infinity|undefined/)
    expect(style).not.toMatch(/:\s*;/)
  }
}

describe('Skeleton 有限原型（jsdom 仅验证逻辑、结构与样式串，不代表 Vapor 原生渲染）', () => {
  it('四种 theme 映射：avatar/image 64px、text 两行 24%/76%、paragraph 三整行加 55% 尾行', () => {
    const avatar = mount(WdSkeleton, { props: { theme: 'avatar' } })
    expect(avatar.findAll('.wd-skeleton__row')).toHaveLength(1)
    expect(avatar.findAll('.wd-skeleton__col')).toHaveLength(1)
    expect(avatar.get('.wd-skeleton__col').classes()).toContain('wd-skeleton--type-circle')
    expect(css(avatar.get('.wd-skeleton__col'), 'width')).toBe('64px')
    expect(css(avatar.get('.wd-skeleton__col'), 'height')).toBe('64px')
    expect(css(avatar.get('.wd-skeleton__col'), 'border-radius')).toBe(resolveTheme('light')['radius-full'])

    const image = mount(WdSkeleton, { props: { theme: 'image' } })
    expect(image.get('.wd-skeleton__col').classes()).toContain('wd-skeleton--type-rect')
    expect(css(image.get('.wd-skeleton__col'), 'width')).toBe('64px')
    expect(css(image.get('.wd-skeleton__col'), 'height')).toBe('64px')
    expect(css(image.get('.wd-skeleton__col'), 'border-radius')).toBe(lightTokens['radius-main'])

    const text = mount(WdSkeleton, { props: { theme: 'text' } })
    const textRows = text.findAll('.wd-skeleton__row')
    expect(textRows).toHaveLength(2)
    // 第一行是 number=1，实际只生成一列。
    expect(textRows[0].findAll('.wd-skeleton__col')).toHaveLength(1)
    const textCols = textRows[1].findAll('.wd-skeleton__col')
    expect(textCols).toHaveLength(2)
    expect(css(textCols[0], 'width')).toBe('24%')
    expect(css(textCols[0], 'height')).toBe('16px')
    expect(css(textCols[0], 'margin-right')).toBe('16px')
    expect(css(textCols[1], 'width')).toBe('76%')
    expect(css(textCols[1], 'height')).toBe('16px')
    for (const col of text.findAll('.wd-skeleton__col')) expect(col.classes()).toContain('wd-skeleton--type-text')

    const paragraph = mount(WdSkeleton, { props: { theme: 'paragraph' } })
    const paragraphRows = paragraph.findAll('.wd-skeleton__row')
    expect(paragraphRows).toHaveLength(4)
    expect(paragraphRows.map((row) => row.findAll('.wd-skeleton__col').length)).toEqual([1, 1, 1, 1])
    const paragraphCols = paragraph.findAll('.wd-skeleton__col')
    expect(paragraphCols.slice(0, 3).map((col) => css(col, 'width'))).toEqual(['100%', '100%', '100%'])
    expect(css(paragraphCols[3], 'width')).toBe('55%')
    expect(css(paragraphCols[3], 'height')).toBe('16px')
  })

  it('rowCol 三种形态：number 只生成一列、对象一行一列、数组一行多列，非空时优先 theme', () => {
    const numbers = mount(WdSkeleton, { props: { rowCol: [2, 3] } })
    const numberRows = numbers.findAll('.wd-skeleton__row')
    expect(numberRows).toHaveLength(2)
    expect(numberRows.map((row) => row.findAll('.wd-skeleton__col').length)).toEqual([1, 1])
    for (const col of numbers.findAll('.wd-skeleton__col')) {
      expect(col.classes()).toContain('wd-skeleton--type-text')
      expect(css(col, 'width')).toBe('100%')
      expect(css(col, 'height')).toBe('16px')
    }

    const objectRow = mount(WdSkeleton, { props: { rowCol: [{ width: '100px', height: 20 }] } })
    expect(objectRow.findAll('.wd-skeleton__row')).toHaveLength(1)
    expect(objectRow.findAll('.wd-skeleton__col')).toHaveLength(1)
    expect(css(objectRow.get('.wd-skeleton__col'), 'width')).toBe('100px')
    expect(css(objectRow.get('.wd-skeleton__col'), 'height')).toBe('20px')

    const arrayRow = mount(WdSkeleton, { props: { rowCol: [[{ width: '50%' }, { width: '50%', marginRight: '10px' }]] } })
    const arrayCols = arrayRow.findAll('.wd-skeleton__col')
    expect(arrayRow.findAll('.wd-skeleton__row')).toHaveLength(1)
    expect(arrayCols).toHaveLength(2)
    expect(css(arrayCols[1], 'margin-right')).toBe('10px')
    // 最后一列带显式 class；用户 marginRight 仍由内联样式保留。
    expect(arrayCols[1].classes()).toContain('wd-skeleton__col--last')

    const override = mount(WdSkeleton, { props: { theme: 'avatar', rowCol: [{ size: '48px', type: 'circle' }] } })
    expect(override.findAll('.wd-skeleton__col')).toHaveLength(1)
    expect(override.get('.wd-skeleton__col').classes()).toContain('wd-skeleton--type-circle')
    expect(css(override.get('.wd-skeleton__col'), 'width')).toBe('48px')
    expect(css(override.get('.wd-skeleton__col'), 'height')).toBe('48px')
  })

  it('size 同时设置宽高，width/height/margin 覆盖，颜色字段不 addUnit，backgroundColor 覆盖 background', () => {
    const wrapper = mount(WdSkeleton, {
      props: {
        rowCol: [
          {
            size: 32,
            width: '40px',
            height: 20,
            margin: '1px 2px',
            marginLeft: '3px',
            marginRight: '4px',
            background: 'linear-gradient(90deg, #ff0000, #00ff00)',
            backgroundColor: '#00ff00',
            borderRadius: 8
          }
        ]
      }
    })
    const col = wrapper.get('.wd-skeleton__col')
    expect(css(col, 'width')).toBe('40px')
    expect(css(col, 'height')).toBe('20px')
    expect(css(col, 'margin-left')).toBe('3px')
    expect(css(col, 'margin-right')).toBe('4px')
    expect(css(col, 'border-radius')).toBe('8px')
    expect(css(col, 'background-image')).toContain('linear-gradient')
    expect(css(col, 'background-color')).toBe(normalize('background-color', '#00ff00'))
    expect(col.attributes('style')).not.toContain('#00ff00px')
    expectSafeStyle(wrapper)

    const shorthand = mount(WdSkeleton, { props: { rowCol: [{ margin: '1px 2px' }] } })
    expect(css(shorthand.get('.wd-skeleton__col'), 'margin')).toBe('1px 2px')
  })

  it('customClass 支持 string/array/object 三种形态，动态替换后重新归一', async () => {
    const text = mount(WdSkeleton, { props: { customClass: 'my-skeleton' } })
    expect(text.classes()).toContain('my-skeleton')

    const array = mount(WdSkeleton, {
      props: { customClass: ['array-a', { 'array-b': true, 'array-c': false }, ['array-d']] }
    })
    expect(array.classes()).toEqual(expect.arrayContaining(['array-a', 'array-b', 'array-d']))
    expect(array.classes()).not.toContain('array-c')

    const object = mount(WdSkeleton, { props: { customClass: { 'object-a': true, 'object-b': false } } })
    expect(object.classes()).toContain('object-a')
    expect(object.classes()).not.toContain('object-b')

    await object.setProps({ customClass: 'switched' })
    expect(object.classes()).toContain('switched')
    expect(object.classes()).not.toContain('object-a')
  })

  it('customStyle 保持对象形态：数值补 px、单位串原样、动态替换与原地修改都更新根样式', async () => {
    const wrapper = mount(WdSkeleton, {
      props: { customStyle: { margin: '16px', width: 80, opacity: 0.5 } }
    })
    expect(css(wrapper, 'margin-top')).toBe('16px')
    expect(css(wrapper, 'margin-bottom')).toBe('16px')
    expect(css(wrapper, 'width')).toBe('80px')
    expect(css(wrapper, 'opacity')).toBe('0.5')

    await wrapper.setProps({ customStyle: { padding: '4px 8px', height: '30px' } })
    expect(css(wrapper, 'padding')).toBe('4px 8px')
    expect(css(wrapper, 'height')).toBe('30px')
    expect(css(wrapper, 'margin-top')).toBe('')

    const liveStyle = reactive<CSSProperties>({ margin: '4px' })
    const live = mount(WdSkeleton, { props: { customStyle: liveStyle } })
    expect(css(live, 'margin')).toBe('4px')
    liveStyle.margin = '24px'
    await nextTick()
    expect(css(live, 'margin')).toBe('24px')
  })

  it('loading=true 渲染骨架行，loading=false 只渲染默认插槽，切换不产生额外节点', async () => {
    const wrapper = mount(WdSkeleton, {
      props: { loading: false },
      slots: { default: () => '已加载内容' }
    })
    expect(wrapper.find('.wd-skeleton__content').exists()).toBe(false)
    expect(wrapper.find('.wd-skeleton__slot').exists()).toBe(true)
    expect(wrapper.text()).toContain('已加载内容')
    expect(wrapper.findAll('.wd-skeleton__row')).toHaveLength(0)

    await wrapper.setProps({ loading: true })
    expect(wrapper.find('.wd-skeleton__content').exists()).toBe(true)
    expect(wrapper.find('.wd-skeleton__slot').exists()).toBe(false)
    expect(wrapper.findAll('.wd-skeleton__row')).toHaveLength(2)

    await wrapper.setProps({ loading: false })
    expect(wrapper.find('.wd-skeleton__content').exists()).toBe(false)
    expect(wrapper.find('.wd-skeleton__slot').exists()).toBe(true)
  })

  it('动态 theme 更新行列（旧版只 watch rowCol 的缺陷在本轮修正）', async () => {
    const wrapper = mount(WdSkeleton, { props: { theme: 'text' } })
    expect(wrapper.findAll('.wd-skeleton__row')).toHaveLength(2)
    await wrapper.setProps({ theme: 'avatar' })
    expect(wrapper.findAll('.wd-skeleton__row')).toHaveLength(1)
    expect(wrapper.get('.wd-skeleton__col').classes()).toContain('wd-skeleton--type-circle')
    expect(css(wrapper.get('.wd-skeleton__col'), 'width')).toBe('64px')
    await wrapper.setProps({ theme: 'paragraph' })
    expect(wrapper.findAll('.wd-skeleton__row')).toHaveLength(4)
  })

  it('动画切换渲染真实高亮子节点与 class，空值/未知值不产生动画节点', async () => {
    const wrapper = mount(WdSkeleton, { props: { theme: 'text' } })
    expect(wrapper.find('.wd-skeleton__gradient').exists()).toBe(false)
    expect(wrapper.find('.wd-skeleton__flashed').exists()).toBe(false)

    await wrapper.setProps({ animation: 'gradient' })
    expect(wrapper.findAll('.wd-skeleton__gradient')).toHaveLength(3)
    expect(wrapper.findAll('.wd-skeleton__flashed')).toHaveLength(0)
    expect(wrapper.findAll('.wd-skeleton--animation-gradient').length).toBeGreaterThan(0)

    await wrapper.setProps({ animation: 'flashed' })
    expect(wrapper.findAll('.wd-skeleton__gradient')).toHaveLength(0)
    expect(wrapper.findAll('.wd-skeleton__flashed')).toHaveLength(3)
    expect(wrapper.findAll('.wd-skeleton--animation-flashed').length).toBeGreaterThan(0)

    await wrapper.setProps({ animation: 'unknown' as never })
    expect(wrapper.findAll('.wd-skeleton__gradient')).toHaveLength(0)
    expect(wrapper.findAll('.wd-skeleton__flashed')).toHaveLength(0)

    await wrapper.setProps({ animation: '' })
    expect(wrapper.findAll('.wd-skeleton__gradient')).toHaveLength(0)
    expect(wrapper.findAll('.wd-skeleton__flashed')).toHaveLength(0)
    expect(
      wrapper
        .findAll('.wd-skeleton__col')[0]
        .classes()
        .some((name) => name.startsWith('wd-skeleton--animation-'))
    ).toBe(false)
  })

  it('渐变/flashed 关键帧契约真实存在，且不依赖伪元素、关系选择器或 deep', () => {
    const scss = skeletonScss
    expect(scss).toContain('@keyframes wd-skeleton-gradient')
    expect(scss).toContain('@keyframes wd-skeleton-flashed')
    expect(scss).toContain('animation-name: wd-skeleton-gradient')
    expect(scss).toContain('animation-name: wd-skeleton-flashed')
    expect(scss).toContain('animation-duration: 1.5s')
    expect(scss).toContain('animation-duration: 2s')
    expect(scss).toContain('translateX(-100%)')
    expect(scss).toContain('translateX(350%)')
    expect(scss).toContain('opacity: 1;')
    expect(scss).not.toMatch(/::after\s*\{/)
    expect(scss).not.toContain(':last-child')
    expect(scss).not.toContain('deep(')
  })

  it('用户传入对象、数组及其嵌套数据不被 mutate，也不注入 class/style 字段', () => {
    const object = { width: '50%', type: 'text' as const, extra: { nested: [1, 2] }, label: '用户字段' }
    const innerArray = [{ height: '20px' }, { size: 12 }]
    const rowCol = reactive<SkeletonRowCol[]>([object, innerArray])
    const before = JSON.stringify(rowCol)
    const wrapper = mount(WdSkeleton, { props: { theme: 'avatar', rowCol } })
    expect(wrapper.findAll('.wd-skeleton__row')).toHaveLength(2)
    expect(JSON.stringify(rowCol)).toBe(before)
    expect(object).not.toHaveProperty('class')
    expect(object).not.toHaveProperty('style')
    expect(innerArray[0]).not.toHaveProperty('class')
    expect(innerArray[0]).not.toHaveProperty('style')
    expect(object.extra).toEqual({ nested: [1, 2] })
  })

  it('原地修改 rowCol 数组/对象会重新解析，且仍不写回用户数据', async () => {
    const first = reactive({ width: '40%' })
    const rowCol = reactive<SkeletonRowCol[]>([first])
    const wrapper = mount(WdSkeleton, { props: { rowCol } })
    expect(css(wrapper.get('.wd-skeleton__col'), 'width')).toBe('40%')

    first.width = '70%'
    await nextTick()
    expect(css(wrapper.get('.wd-skeleton__col'), 'width')).toBe('70%')

    rowCol.push({ height: '24px' })
    await nextTick()
    expect(wrapper.findAll('.wd-skeleton__row')).toHaveLength(2)
    expect(css(wrapper.findAll('.wd-skeleton__col')[1], 'height')).toBe('24px')
    expect(rowCol[0]).toBe(first)
    expect(first).toEqual({ width: '70%' })
  })

  it('浅色/暗色 Provider 下颜色重新解析，尺寸与圆角保持不变', () => {
    const light = mount(WdConfigProvider, { props: { theme: 'light' }, slots: { default: () => h(WdSkeleton, { theme: 'text' }) } })
    const dark = mount(WdConfigProvider, { props: { theme: 'dark' }, slots: { default: () => h(WdSkeleton, { theme: 'text' }) } })

    expectThemeBackground(
      css(light.get('.wd-skeleton__col'), 'background-color'),
      'skeleton-col-bg',
      normalize('background-color', lightTokens['skeleton-col-bg'])
    )
    expectThemeBackground(
      css(dark.get('.wd-skeleton__col'), 'background-color'),
      'skeleton-col-bg',
      normalize('background-color', darkTokens['skeleton-col-bg'])
    )
    expect(css(dark.get('.wd-skeleton__col'), 'background-color')).not.toBe(css(light.get('.wd-skeleton__col'), 'background-color'))
    expect(css(dark.get('.wd-skeleton__col'), 'height')).toBe('16px')
    expect(css(dark.get('.wd-skeleton__col'), 'border-radius')).toBe(lightTokens['skeleton-text-border-radius'])
  })

  it('ConfigProvider 的 Skeleton 尺寸和颜色令牌覆盖更新列样式', () => {
    const wrapper = mount(WdConfigProvider, {
      props: { themeVars: { skeletonColBg: '#123456', skeletonTextHeight: '21px' } },
      slots: { default: () => h(WdSkeleton, { theme: 'text' }) }
    })
    expectThemeBackground(css(wrapper.get('.wd-skeleton__col'), 'background-color'), 'skeleton-col-bg', normalize('background-color', '#123456'))
    expect(css(wrapper.get('.wd-skeleton__col'), 'height')).toBe('21px')
  })

  it('闪烁透明度在外层接受动态 Provider 覆盖，不覆盖内部动画', async () => {
    const wrapper = mount(WdConfigProvider, {
      props: { themeVars: { skeletonAnimationFlashedOpacity: '0.6' } },
      slots: { default: () => h(WdSkeleton, { animation: 'flashed' }) }
    })
    expect(css(wrapper.get('.wd-skeleton__flashed-layer'), 'opacity')).toBe('0.6')
    expect(css(wrapper.get('.wd-skeleton__flashed'), 'opacity')).toBe('')
    await wrapper.setProps({ themeVars: { skeletonAnimationFlashedOpacity: '0.2' } })
    expect(css(wrapper.get('.wd-skeleton__flashed-layer'), 'opacity')).toBe('0.2')
  })

  it('非法尺寸不会输出 NaN/Infinity/undefined 或空声明', () => {
    const wrapper = mount(WdSkeleton, {
      props: {
        rowCol: [
          {
            size: Number.NaN,
            width: Number.POSITIVE_INFINITY,
            height: '',
            marginLeft: '-2.5',
            marginRight: 'Infinity',
            borderRadius: 'NaN',
            background: '#123456'
          }
        ]
      }
    })
    expectSafeStyle(wrapper)
    expect(wrapper.findAll('.wd-skeleton__col')).toHaveLength(1)
    expect(css(wrapper.get('.wd-skeleton__col'), 'margin-left')).toBe('-2.5px')
    expect(css(wrapper.get('.wd-skeleton__col'), 'margin-right')).toBe('')
    expect(css(wrapper.get('.wd-skeleton__col'), 'background-color')).toBe(normalize('background-color', '#123456'))
  })
})
