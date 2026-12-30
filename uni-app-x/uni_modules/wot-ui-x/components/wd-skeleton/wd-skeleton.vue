<template>
  <view class="wd-skeleton" :class="rootClass" :style="rootStyle">
    <view v-if="showSkeleton" class="wd-skeleton__content">
      <view v-for="(row, rowIndex) in rows" :key="`row-${rowIndex}`" class="wd-skeleton__row" :style="rowStyle(rowIndex)">
        <view
          v-for="(col, colIndex) in row"
          :key="`col-${colIndex}`"
          class="wd-skeleton__col"
          :class="colClass(col, colIndex, row.length)"
          :style="col.style"
        >
          <!-- 旧版渐变高亮来自伪元素；原生端改为真实子节点 + keyframes 位移。 -->
          <view v-if="props.animation === 'gradient'" class="wd-skeleton__gradient" :style="gradientStyle" />
          <!-- flashed 同样落在真实子节点上，由 keyframes 控制叠加层透明度。 -->
          <view v-else-if="props.animation === 'flashed'" class="wd-skeleton__flashed-layer" :style="flashedOpacityStyle">
            <view class="wd-skeleton__flashed" :style="flashedStyle" />
          </view>
        </view>
      </view>
    </view>
    <view v-else class="wd-skeleton__slot">
      <slot />
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, ref, shallowRef, watch } from 'vue'
import { skeletonProps } from './types'
import type { ParsedSkeletonCol, ParsedSkeletonRow, SkeletonTokenValues } from './parse'
import { normalizeClass, normalizeCustomStyle, parseSkeletonRows, resolveRowCol } from './parse'
import { styleToString } from '../../common/props'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { useWebThemeScope } from '../../composables/use-web-theme-scope'
import { resolveWebSkeletonTheme } from '../../styles/generated/theme-web-skeleton.generated'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { useGlobalConfig } from '../../composables/use-global-config'
// #endif
import { componentBackground } from '../../styles/theme-value'
import { useThemeRoles } from '../../styles/theme-role-core'
import { skeletonTheme } from './theme.generated'

defineOptions({ name: 'wd-skeleton', styleIsolation: 'isolated', externalClasses: ['custom-class'] })
const props = defineProps(skeletonProps)
let themeConfigContext: ReturnType<typeof useWebThemeScope<keyof ReturnType<typeof resolveWebSkeletonTheme>>> | ReturnType<typeof useGlobalConfig>
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useWebThemeScope(resolveWebSkeletonTheme)
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useGlobalConfig()
// #endif
const { tokens } = themeConfigContext
const theme = useThemeRoles(skeletonTheme, tokens)

/** Provider 切换或局部覆盖时，组件令牌会重新解析并更新占位节点样式。 */
const tokenValues = computed<SkeletonTokenValues>(() => {
  const roleBackground = theme.style('col-bg').value
  const legacyBackground = componentBackground(tokens.value, 'skeleton-col-bg')
  return {
    rowMarginBottom: theme.style('row-margin-bottom').value['margin-bottom'] ?? '',
    colBackground: roleBackground['background-color']
      ? legacyBackground.startsWith('var(')
        ? legacyBackground
        : roleBackground['background-color']
      : '',
    textHeight: theme.style('text-height').value.height ?? '',
    rectHeight: theme.style('rect-height').value.height ?? '',
    circleSize: theme.style('circle-height').value.height ?? '',
    textBorderRadius: theme.style('text-border-radius').value['border-radius'] ?? '',
    rectBorderRadius: theme.style('rect-border-radius').value['border-radius'] ?? '',
    circleBorderRadius: theme.style('circle-border-radius').value['border-radius'] ?? '',
    gradient: theme.style('animation-gradient').value['background-color'] ?? '',
    flashed: theme.style('animation-flashed').value['background-color'] ?? '',
    zero: tokens.value['spacing-zero']
  }
})

const rows = shallowRef<ParsedSkeletonRow[]>([])

/**
 * 解析结果只保存最终样式串。deep watch 兼容原地数组/对象修改；
 * 同时监听 theme 与令牌，修复旧版只 watch rowCol、切主题不更新的问题。
 * 解析只读用户对象，不写入 class/style 等字段。
 */
watch(
  [() => props.rowCol, () => props.theme, tokenValues],
  () => {
    rows.value = parseSkeletonRows(resolveRowCol(props.rowCol, props.theme), tokenValues.value)
  },
  { deep: true, immediate: true }
)

/** 旧版 undefined 与 true 都显示骨架图，其余值显示插槽，不额外派发事件。 */
const showSkeleton = computed(() => props.loading === undefined || props.loading === true)

const rootClass = computed(() => ['wd-skeleton', normalizeClass(props.customClass)].filter(Boolean).join(' '))

const customStyleVersion = ref(0)
// 对象形态的 customStyle 可能被原地修改；深度 watch 只用于触发根样式重算。
watch(
  () => props.customStyle,
  () => {
    customStyleVersion.value += 1
  },
  { deep: true }
)

const rootStyle = computed(() => {
  void customStyleVersion.value
  return normalizeCustomStyle(props.customStyle)
})

/** 已验收落点返回空串时不写无效声明，交给 SCSS 的单层变量。 */
function styleFrom(style: Record<string, string>) {
  const filtered: Record<string, string> = {}
  for (const [property, value] of Object.entries(style)) if (value) filtered[property] = value
  return styleToString(filtered)
}

const gradientStyle = computed(() => styleFrom({ 'background-color': tokenValues.value.gradient }))
const flashedStyle = computed(() => styleFrom({ 'background-color': tokenValues.value.flashed }))
// 外层透明度与内层 0→1 动画相乘，使原生关键帧也能使用运行时主题覆盖。
const flashedOpacityStyle = computed(() => styleFrom({ opacity: theme.style('animation-flashed-opacity').value.opacity }))

/** 最后一行显式归零下边距，不使用 :last-child/only-child 关系选择器。 */
function rowStyle(index: number): string {
  const isLast = index === rows.value.length - 1
  return styleFrom({ 'margin-bottom': isLast ? tokenValues.value.zero : tokenValues.value.rowMarginBottom })
}

/** 类型/动画/末列 class 显式拼接；末列右间距由 class 归零，内联 marginRight 仍保留优先。 */
function colClass(col: ParsedSkeletonCol, index: number, total: number): string {
  const classes = ['wd-skeleton__col', `wd-skeleton--type-${col.type}`]
  if (props.animation) classes.push(`wd-skeleton--animation-${props.animation}`)
  if (index === total - 1) classes.push('wd-skeleton__col--last')
  return classes.join(' ')
}
</script>

<style lang="scss">
@use './index.scss';
</style>
