<template>
  <view :class="['wd-upload', props.customClass]" :style="props.customStyle">
    <!-- 0×0 探针：只有真实渲染的图标才建立主题读取，未显示时不计算 revision。
         按真实基础类分成互斥分支，每个 Resolver 只承担一个落点。 -->
    <WotStyleResolver
      v-for="probe in fileIconProbes"
      :key="probe.key"
      class="wd-upload__file-icon"
      :class="probe.className"
      :properties="probe.properties"
      :revision="probe.revision"
      @resolved="probe.onResolved"
    />
    <WotStyleResolver
      v-for="probe in coverIconProbes"
      :key="probe.key"
      class="wd-upload__cover-icon"
      :class="probe.className"
      :properties="probe.properties"
      :revision="probe.revision"
      @resolved="probe.onResolved"
    />
    <WotStyleResolver
      v-for="probe in videoIconProbes"
      :key="probe.key"
      class="wd-upload__video-icon"
      :class="probe.className"
      :properties="probe.properties"
      :revision="probe.revision"
      @resolved="probe.onResolved"
    />
    <WotStyleResolver
      v-for="probe in previewIconProbes"
      :key="probe.key"
      class="wd-upload__preview-icon"
      :class="probe.className"
      :properties="probe.properties"
      :revision="probe.revision"
      @resolved="probe.onResolved"
    />
    <WotStyleResolver
      v-for="probe in closeIconProbes"
      :key="probe.key"
      class="wd-upload__close-icon"
      :class="probe.className"
      :properties="probe.properties"
      :revision="probe.revision"
      @resolved="probe.onResolved"
    />
    <WotStyleResolver
      v-for="probe in evokeIconProbes"
      :key="probe.key"
      class="wd-upload__evoke-icon"
      :class="probe.className"
      :properties="probe.properties"
      :revision="probe.revision"
      @resolved="probe.onResolved"
    />
    <view
      v-for="(file, index) in files"
      :key="file.uid"
      :class="['wd-upload__preview', 'wd-upload__tile', ...tileTokenClasses, previewMarginClass, props.customPreviewClass]"
      :style="previewStyle"
    >
      <image v-if="mediaType(file) === 'image'" class="wd-upload__picture" :src="file.url" :mode="props.imageMode" @click="preview(file)" />
      <view v-else-if="mediaType(file) === 'video'" :class="['wd-upload__media', mediaBgClass]" :style="mediaStyle" @click="preview(file)">
        <image v-if="file.thumb" class="wd-upload__picture" :src="file.thumb" :mode="props.imageMode" />
        <wd-icon v-else class="wd-upload__cover-icon" name="video-camera" :size="coverIconSize" :color="fileColor" />
        <view class="wd-upload__play">
          <wd-icon class="wd-upload__video-icon" name="play-circle-fill" :size="videoIconSize" :color="videoIconColor" />
        </view>
      </view>
      <view v-else :class="['wd-upload__media', mediaBgClass]" :style="mediaStyle" @click="preview(file)">
        <wd-icon class="wd-upload__cover-icon" name="file" :size="coverIconSize" :color="fileColor" />
        <text :class="['wd-upload__file-name', fileTokenClasses]" :style="fileStyle">{{ file.name || file.url }}</text>
      </view>
      <view
        v-if="file[props.statusKey] === 'loading' || file[props.statusKey] === 'fail'"
        :class="['wd-upload__mask', maskBgClass]"
        :style="maskStyle"
        @click.stop="retry(file)"
      >
        <wd-loading v-if="file[props.statusKey] === 'loading'" :type="props.loadingType" :size="props.loadingSize" :color="props.loadingColor" />
        <wd-icon v-else class="wd-upload__preview-icon" name="close-circle" :size="previewIconSize" :color="previewIconColor" />
        <text :class="['wd-upload__progress', progressTokenClasses]" :style="progressStyle">
          {{ file[props.statusKey] === 'loading' ? (file.percent ?? 0) + '%' : file.error || translate('error') }}
        </text>
      </view>
      <view
        v-if="file[props.statusKey] !== 'loading' && !effectiveDisabled"
        :class="['wd-upload__close', ...closeTokenClasses]"
        :style="closeStyle"
        @click.stop="controller.remove(file)"
      >
        <wd-icon class="wd-upload__close-icon" name="close" :size="closeIconSize" :color="closeIconColor" />
      </view>
      <slot name="preview-cover" :file="file" :index="index" />
    </view>
    <view
      v-if="showUpload"
      :class="[
        'wd-upload__evoke',
        'wd-upload__tile',
        ...tileTokenClasses,
        evokeRowSpacingClass,
        props.customEvokeClass,
        effectiveDisabled ? 'wd-upload__evoke--disabled' : ''
      ]"
      :style="slots.default ? '' : evokeStyle"
      @click="controller.choose()"
    >
      <slot>
        <wd-icon class="wd-upload__evoke-icon" name="camera-fill" :size="evokeIconSize" :color="evokeIconColor" />
        <text v-if="props.limit !== undefined && props.showLimitNum" :class="['wd-upload__count', countTokenClasses]" :style="countStyle">
          （{{ files.length }}/{{ props.limit }}）
        </text>
      </slot>
    </view>
  </view>
  <wd-video-preview ref="videoPreview" @error="previewError" />
</template>
<script setup lang="ts">
import { useFormDisabled } from '../wd-form/use-form-disabled'
import { computed, onBeforeUnmount, ref, watch, useSlots } from 'vue'
import WdIcon from '../wd-icon/wd-icon.vue'
import WdLoading from '../wd-loading/wd-loading.vue'
import WdVideoPreview from '../wd-video-preview/wd-video-preview.vue'
import type { VideoPreviewExpose } from '../wd-video-preview/types'
import { uploadProps, type UploadExpose, type UploadFileItem } from './types'
import { createUploadController } from './controller'
import { mediaType, getUploadApi, type UploadPlatform } from './platform'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { useWebThemeScope } from '../../composables/use-web-theme-scope'
import { resolveWebUploadTheme } from '../../styles/generated/theme-web-upload.generated'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { useGlobalConfig } from '../../composables/use-global-config'
// #endif
import type { ComponentCssToken } from '../../styles/theme'
import { componentBackground, readThemeToken } from '../../styles/theme-value'
import { useThemeRoles } from '../../styles/theme-role-core'
import { uploadTheme } from './theme.generated'
import WotStyleResolver from '../../styles/style-resolver.vue'
import { styleToString } from '../../common/props'
import { useResolvedStyleProperty } from '../../styles/use-resolved-style'
import { useTranslate } from '../../composables/use-translate'

const { translate } = useTranslate('upload')

defineOptions({ name: 'wd-upload', styleIsolation: 'isolated', externalClasses: ['custom-class', 'custom-evoke-class', 'custom-preview-class'] })
const props = defineProps(uploadProps)
const effectiveDisabled = useFormDisabled(props)
const emit = defineEmits(['fail', 'change', 'success', 'progress', 'oversize', 'chooseerror', 'remove', 'update:fileList'])
const slots = useSlots()
let platform: UploadPlatform = 'h5'
// #ifdef APP
platform = 'app'
// #endif
// #ifdef MP-WEIXIN
platform = 'mp-weixin'
// #endif
const controller = createUploadController(
  () => ({ ...props, disabled: effectiveDisabled.value }),
  (name, value) => emit(name as 'change', value),
  platform
)
const { files } = controller
const videoPreview = ref<VideoPreviewExpose>()
let themeConfigContext: ReturnType<typeof useWebThemeScope<keyof ReturnType<typeof resolveWebUploadTheme>>> | ReturnType<typeof useGlobalConfig>
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useWebThemeScope(resolveWebUploadTheme)
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useGlobalConfig()
// #endif
const { tokens: themeTokens } = themeConfigContext
const theme = useThemeRoles(uploadTheme, themeTokens)
const roleBySignature = new Map(
  Object.entries(uploadTheme).map(([role, definition]) => [
    [definition.token, definition.consumer, definition.property, definition.selector].join('|'),
    role as keyof typeof uploadTheme
  ])
)
function roleFor(name: ComponentCssToken, consumer: string, property: string, selector: string) {
  return roleBySignature.get([name, consumer, property, selector].join('|'))
}
function tokenClass(name: ComponentCssToken, consumer: string, property: string, selector: string) {
  const role = roleFor(name, consumer, property, selector)
  return role ? theme.class(role).value : ''
}
function fallback(name: ComponentCssToken, consumer: string, property: string, selector: string) {
  const role = roleFor(name, consumer, property, selector)
  return role ? theme.style(role).value : {}
}
function enabled(name: ComponentCssToken, consumer: string, property: string, selector: string) {
  const role = roleFor(name, consumer, property, selector)
  return role ? theme.enabled(role).value : false
}

/** 预览块与上传入口共用同一格尺寸令牌，统一落在 wd-upload__tile 上。 */
const tileSelectors = {
  width: '.wd-upload__tile--width',
  height: '.wd-upload__tile--height',
  radius: '.wd-upload__tile--radius',
  borderColor: '.wd-upload__tile--border-color'
} as const
const tileTokenClasses = computed(() => [
  tokenClass('upload-size', 'upload.tile', 'width', tileSelectors.width),
  tokenClass('upload-size', 'upload.tile', 'height', tileSelectors.height),
  tokenClass('upload-radius', 'upload.tile', 'border-radius', tileSelectors.radius),
  tokenClass('upload-border-color', 'upload.tile', 'border-color', tileSelectors.borderColor)
])
const tileStyle = computed(() =>
  styleToString({
    ...fallback('upload-size', 'upload.tile', 'width', tileSelectors.width),
    ...fallback('upload-size', 'upload.tile', 'height', tileSelectors.height),
    ...fallback('upload-radius', 'upload.tile', 'border-radius', tileSelectors.radius),
    ...fallback('upload-border-color', 'upload.tile', 'border-color', tileSelectors.borderColor)
  })
)
const previewMarginClass = computed(() => tokenClass('upload-preview-margin', 'upload.preview', 'margin', '.wd-upload__preview--margin'))
const previewStyle = computed(
  () => tileStyle.value + styleToString(fallback('upload-preview-margin', 'upload.preview', 'margin', '.wd-upload__preview--margin'))
)
const evokeRowSpacingClass = computed(() => tokenClass('upload-row-spacing', 'upload.evoke', 'margin-bottom', '.wd-upload__evoke--row-spacing'))
const evokeBackground = computed(() => componentBackground(themeTokens.value, 'upload-evoke-bg'))
const evokeStyle = computed(
  () =>
    tileStyle.value +
    `background-color:${evokeBackground.value};` +
    styleToString(fallback('upload-row-spacing', 'upload.evoke', 'margin-bottom', '.wd-upload__evoke--row-spacing'))
)
const mediaBgClass = computed(() => tokenClass('upload-evoke-bg', 'upload.media', 'background-color', '.wd-upload__media--bg'))
const mediaStyle = computed(() => styleToString(fallback('upload-evoke-bg', 'upload.media', 'background-color', '.wd-upload__media--bg')))
const maskBgClass = computed(() => tokenClass('upload-mask-bg', 'upload.mask', 'background-color', '.wd-upload__mask--bg'))
const maskStyle = computed(() => styleToString(fallback('upload-mask-bg', 'upload.mask', 'background-color', '.wd-upload__mask--bg')))
const closeTokenClasses = computed(() => [
  tokenClass('upload-close-padding', 'upload.close', 'padding', '.wd-upload__close--padding'),
  tokenClass('upload-close-radius', 'upload.close', 'border-radius', '.wd-upload__close--radius'),
  tokenClass('upload-close-bg', 'upload.close', 'background-color', '.wd-upload__close--bg')
])
const closeStyle = computed(() =>
  styleToString({
    ...fallback('upload-close-padding', 'upload.close', 'padding', '.wd-upload__close--padding'),
    ...fallback('upload-close-radius', 'upload.close', 'border-radius', '.wd-upload__close--radius'),
    ...fallback('upload-close-bg', 'upload.close', 'background-color', '.wd-upload__close--bg')
  })
)
/** 禁用时文字色切换到禁用令牌，落点同样只有平坦 BEM 类。 */
const countColorToken = computed<ComponentCssToken>(() => (effectiveDisabled.value ? 'upload-evoke-color-disabled' : 'upload-evoke-color'))
const countColorSelector = computed(() => (effectiveDisabled.value ? '.wd-upload__count--disabled' : '.wd-upload__count--normal'))
const countTokenClasses = computed(() => [
  'wd-upload__count',
  tokenClass(countColorToken.value, 'upload.count', 'color', countColorSelector.value),
  tokenClass('upload-evoke-font-size', 'upload.count', 'font-size', '.wd-upload__count--font-size'),
  tokenClass('upload-evoke-line-height', 'upload.count', 'line-height', '.wd-upload__count--line-height')
])
const countStyle = computed(() =>
  styleToString({
    ...fallback(countColorToken.value, 'upload.count', 'color', countColorSelector.value),
    ...fallback('upload-evoke-font-size', 'upload.count', 'font-size', '.wd-upload__count--font-size'),
    ...fallback('upload-evoke-line-height', 'upload.count', 'line-height', '.wd-upload__count--line-height')
  })
)
const progressTokenClasses = computed(() => [
  'wd-upload__progress',
  tokenClass('upload-progress-color', 'upload.progress', 'color', '.wd-upload__progress--color'),
  tokenClass('upload-progress-font-size', 'upload.progress', 'font-size', '.wd-upload__progress--font-size'),
  tokenClass('upload-progress-line-height', 'upload.progress', 'line-height', '.wd-upload__progress--line-height')
])
const progressStyle = computed(() =>
  styleToString({
    ...fallback('upload-progress-color', 'upload.progress', 'color', '.wd-upload__progress--color'),
    ...fallback('upload-progress-font-size', 'upload.progress', 'font-size', '.wd-upload__progress--font-size'),
    ...fallback('upload-progress-line-height', 'upload.progress', 'line-height', '.wd-upload__progress--line-height')
  })
)
const fileTokenClasses = computed(() => [
  'wd-upload__file-name',
  tokenClass('upload-file-color', 'upload.file', 'color', '.wd-upload__file-name--color'),
  tokenClass('upload-file-font-size', 'upload.file', 'font-size', '.wd-upload__file-name--font-size'),
  tokenClass('upload-file-line-height', 'upload.file', 'line-height', '.wd-upload__file-name--line-height'),
  tokenClass('upload-file-padding', 'upload.file', 'padding', '.wd-upload__file-name--padding')
])
const fileStyle = computed(() =>
  styleToString({
    ...fallback('upload-file-color', 'upload.file', 'color', '.wd-upload__file-name--color'),
    ...fallback('upload-file-font-size', 'upload.file', 'font-size', '.wd-upload__file-name--font-size'),
    ...fallback('upload-file-line-height', 'upload.file', 'line-height', '.wd-upload__file-name--line-height'),
    ...fallback('upload-file-padding', 'upload.file', 'padding', '.wd-upload__file-name--padding')
  })
)

/** 每个真实渲染的图标只建立一个读取探针；图标不出现时不计算 revision。 */
interface IconRead {
  key: string
  base: string
  selector: string
  property: string
  consumer: string
  token: ComponentCssToken
  rendered: ReturnType<typeof computed<boolean>>
}
const showUpload = computed(() => props.limit === undefined || files.value.length < Math.max(0, props.limit))
const hasCoverIcon = computed(() =>
  files.value.some((file) => {
    const type = mediaType(file)
    return type === 'file' || (type === 'video' && !file.thumb)
  })
)
/** play 图标在有无 thumb 时都渲染，读取条件与真实节点一致，不能要求 thumb。 */
const hasVideoIcon = computed(() => files.value.some((file) => mediaType(file) === 'video'))
const hasPreviewIcon = computed(() => files.value.some((file) => file[props.statusKey] === 'fail'))
const hasCloseIcon = computed(() => files.value.some((file) => file[props.statusKey] !== 'loading' && !effectiveDisabled.value))
const hasEvokeIcon = computed(() => showUpload.value && !slots.default)
const evokeIconColorToken = computed<ComponentCssToken>(() =>
  effectiveDisabled.value ? 'upload-evoke-icon-color-disabled' : 'upload-evoke-icon-color'
)
const evokeIconColorSelector = computed(() => (effectiveDisabled.value ? '.wd-upload__evoke-icon--disabled' : '.wd-upload__evoke-icon--normal'))
const iconReads: IconRead[] = [
  {
    key: 'cover-size',
    base: 'wd-upload__cover-icon',
    selector: '.wd-upload__cover-icon--font-size',
    property: 'font-size',
    consumer: 'upload.cover-icon',
    token: 'upload-cover-icon-size',
    rendered: hasCoverIcon
  },
  {
    key: 'cover-color',
    base: 'wd-upload__file-icon',
    selector: '.wd-upload__file-icon--color',
    property: 'color',
    consumer: 'upload.file-icon',
    token: 'upload-file-color',
    rendered: hasCoverIcon
  },
  {
    key: 'video-size',
    base: 'wd-upload__video-icon',
    selector: '.wd-upload__video-icon--font-size',
    property: 'font-size',
    consumer: 'upload.video-icon',
    token: 'upload-video-icon-size',
    rendered: hasVideoIcon
  },
  {
    key: 'video-color',
    base: 'wd-upload__video-icon',
    selector: '.wd-upload__video-icon--color',
    property: 'color',
    consumer: 'upload.video-icon',
    token: 'upload-video-icon-color',
    rendered: hasVideoIcon
  },
  {
    key: 'preview-size',
    base: 'wd-upload__preview-icon',
    selector: '.wd-upload__preview-icon--font-size',
    property: 'font-size',
    consumer: 'upload.preview-icon',
    token: 'upload-preview-icon-size',
    rendered: hasPreviewIcon
  },
  {
    key: 'preview-color',
    base: 'wd-upload__preview-icon',
    selector: '.wd-upload__preview-icon--color',
    property: 'color',
    consumer: 'upload.preview-icon',
    token: 'upload-preview-icon-color',
    rendered: hasPreviewIcon
  },
  {
    key: 'close-size',
    base: 'wd-upload__close-icon',
    selector: '.wd-upload__close-icon--font-size',
    property: 'font-size',
    consumer: 'upload.close-icon',
    token: 'upload-close-icon-size',
    rendered: hasCloseIcon
  },
  {
    key: 'close-color',
    base: 'wd-upload__close-icon',
    selector: '.wd-upload__close-icon--color',
    property: 'color',
    consumer: 'upload.close-icon',
    token: 'upload-close-icon-color',
    rendered: hasCloseIcon
  },
  {
    key: 'evoke-size',
    base: 'wd-upload__evoke-icon',
    selector: '.wd-upload__evoke-icon--font-size',
    property: 'font-size',
    consumer: 'upload.evoke-icon',
    token: 'upload-evoke-icon-size',
    rendered: hasEvokeIcon
  }
]
/** 探针项：一条读取对应一个真实落点；base 用于模板字面绑定，className 只放修饰类。 */
interface IconProbe {
  key: string
  base: string
  className: string
  properties: string[]
  revision: string
  onResolved: (values: Record<string, string>, revision?: string) => void
}
const iconBridges = iconReads.map((read) => {
  const revision = computed(() => (read.rendered.value ? JSON.stringify([readThemeToken(themeTokens.value, read.token), read.selector]) : ''))
  const bridge = useResolvedStyleProperty(
    read.property,
    revision,
    computed(() => readThemeToken(themeTokens.value, read.token)),
    computed(() => enabled(read.token, read.consumer, read.property, read.selector))
  )
  return { read, revision, bridge }
})
const evokeIconRevision = computed(() =>
  hasEvokeIcon.value ? JSON.stringify([readThemeToken(themeTokens.value, evokeIconColorToken.value), evokeIconColorSelector.value]) : ''
)
const evokeIconColorBridge = useResolvedStyleProperty(
  'color',
  evokeIconRevision,
  computed(() => readThemeToken(themeTokens.value, evokeIconColorToken.value)),
  computed(() => enabled(evokeIconColorToken.value, 'upload.evoke-icon', 'color', evokeIconColorSelector.value))
)
/** 图标真实渲染且该落点已被 CSS 接管时才建立探针；未验收平台不产生任何读取节点。 */
const iconProbes = computed<IconProbe[]>(() => {
  const probes: IconProbe[] = iconBridges
    .filter((item) => item.read.rendered.value && item.bridge.enabled.value)
    .map((item) => ({
      key: item.read.key,
      base: item.read.base,
      className: item.read.selector.slice(1),
      properties: [item.read.property],
      revision: item.revision.value,
      onResolved: item.bridge.onResolved
    }))
  if (hasEvokeIcon.value && evokeIconColorBridge.enabled.value) {
    probes.push({
      key: 'evoke-color',
      base: 'wd-upload__evoke-icon',
      className: evokeIconColorSelector.value.slice(1),
      properties: ['color'],
      revision: evokeIconRevision.value,
      onResolved: evokeIconColorBridge.onResolved
    })
  }
  return probes
})
/** 按真实基础类分组：模板里每个分支显式写自己的基础类，互斥渲染、不堆在同一个节点。 */
const probesByBase = (base: string) => iconProbes.value.filter((probe) => probe.base === base)
const fileIconProbes = computed(() => probesByBase('wd-upload__file-icon'))
const coverIconProbes = computed(() => probesByBase('wd-upload__cover-icon'))
const videoIconProbes = computed(() => probesByBase('wd-upload__video-icon'))
const previewIconProbes = computed(() => probesByBase('wd-upload__preview-icon'))
const closeIconProbes = computed(() => probesByBase('wd-upload__close-icon'))
const evokeIconProbes = computed(() => probesByBase('wd-upload__evoke-icon'))

/** 图标参数跨组件传递：CSS 已接管时读回计算值，未验收平台仍是当前主题值。 */
function bridgeValue(key: string): string {
  const item = iconBridges.find((entry) => entry.read.key === key)
  return item ? item.bridge.value.value : ''
}
const coverIconSize = computed(() => bridgeValue('cover-size'))
const fileColor = computed(() => bridgeValue('cover-color'))
const videoIconSize = computed(() => bridgeValue('video-size'))
const videoIconColor = computed(() => bridgeValue('video-color'))
const previewIconSize = computed(() => bridgeValue('preview-size'))
const previewIconColor = computed(() => bridgeValue('preview-color'))
const closeIconSize = computed(() => bridgeValue('close-size'))
const closeIconColor = computed(() => bridgeValue('close-color'))
const evokeIconSize = computed(() => bridgeValue('evoke-size'))
const evokeIconColor = computed(() => evokeIconColorBridge.value.value)
let previewVersion = 0
let disposed = false
let previewFailure: (() => void) | undefined
function previewError() {
  previewFailure?.()
}
function preview(file: UploadFileItem) {
  void controller.preview(file, (index, list) => {
    const version = ++previewVersion
    const type = mediaType(file)
    const matching = list.filter((item) => mediaType(item) === type)
    const current = matching.findIndex((item) => item.uid === file.uid)
    const urls = matching.map((item) => item.url)
    const fail = () => {
      if (disposed || version !== previewVersion || !files.value.some((item) => item.uid === file.uid && item.url === file.url)) return
      if (props.onPreviewFail) props.onPreviewFail({ index: type === 'file' ? index : current, imgList: type === 'image' ? urls : [] })
      else console.warn(`wd-upload: 预览${type}失败`)
    }
    previewFailure = fail
    try {
      if (type === 'image') getUploadApi().previewImage({ urls, current: urls[current], fail })
      else if (type === 'video') {
        if (platform === 'mp-weixin')
          getUploadApi().previewMedia({ current, sources: matching.map((item) => ({ url: item.url, type: 'video', poster: item.thumb })), fail })
        else videoPreview.value?.open({ url: file.url, poster: file.thumb, title: file.name })
      } else getUploadApi().openDocument({ filePath: file.url, showMenu: true, fail })
    } catch {
      fail()
    }
  })
}
function retry(file: UploadFileItem) {
  if (effectiveDisabled.value || file[props.statusKey] !== 'fail') return
  file[props.statusKey] = 'pending'
  controller.submit()
}
watch(() => props.fileList, controller.sync, { deep: true, immediate: true })
onBeforeUnmount(() => {
  disposed = true
  ++previewVersion
  controller.dispose()
})
defineExpose<UploadExpose>({ submit: controller.submit, abort: controller.abort })
</script>
<style lang="scss">
@use './index.scss';
</style>
