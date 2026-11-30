<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useData, useRouter, withBase } from 'vitepress'
import { data as pairedPages } from './platform-pages.data'

const { page, site } = useData()
const router = useRouter()
const preferenceKey = 'wot-ui-docs-platform'
const preferredIsX = ref<boolean>()
const preferenceReady = ref(false)
const trackRevision = ref(0)
const isEnglish = computed(() => page.value.relativePath.startsWith('en-US/'))
const localeRelativePath = computed(() => page.value.relativePath.replace(/^en-US\//, ''))
const visible = computed(() => /^(x\/)?(guide|component)\//.test(localeRelativePath.value))
const isX = computed(() => localeRelativePath.value.startsWith('x/'))
const suffix = computed(() => (site.value.cleanUrls ? '' : '.html'))
const localeRoot = computed(() => (isEnglish.value ? '/en-US' : ''))
const topic = computed(() => localeRoot.value + '/' + localeRelativePath.value.replace(/^x\//, '').replace(/\.md$/, suffix.value))
const paired = computed(() => pairedPages.includes(topic.value))
const checked = computed(() => (paired.value ? preferredIsX.value ?? isX.value : isX.value))
const switchLabel = computed(() => (isEnglish.value ? 'uni-app x documentation' : 'uni-app x 文档'))
const destinationLabel = computed(() => {
  if (isEnglish.value) return `Switch to the ${isX.value ? 'uni-app' : 'uni-app x'} Quick Start`
  return `切换后进入${isX.value ? '经典版' : ' X 版'}安装指南`
})
function platformTarget(targetIsX: boolean) {
  const platformRoot = `${localeRoot.value}${targetIsX ? '/x' : ''}`
  const pagePath = paired.value ? topic.value.slice(localeRoot.value.length) : `/guide/quick-use${suffix.value}`
  return withBase(platformRoot + pagePath)
}

function restorePlatform() {
  if (!visible.value) return

  let savedPlatform: string | null
  try {
    savedPlatform = window.localStorage.getItem(preferenceKey)
  } catch {
    return
  }

  const wasChecked = checked.value
  preferredIsX.value = savedPlatform === 'uni-app-x' ? true : savedPlatform === 'uni-app' ? false : undefined
  // 自动恢复时重建滑块，手动切换继续在原节点上播放过渡。
  if (checked.value !== wasChecked) trackRevision.value++
  if (!paired.value || preferredIsX.value === undefined || preferredIsX.value === isX.value) return

  const { search, hash } = window.location
  // 替换当前历史条目，让返回键能跳过自动切换前的地址。
  void router.go(platformTarget(preferredIsX.value) + search + hash, { replace: true })
}

function switchPlatform() {
  const targetIsX = !checked.value
  try {
    window.localStorage.setItem(preferenceKey, targetIsX ? 'uni-app-x' : 'uni-app')
    preferredIsX.value = targetIsX
  } catch {
    // 存储不可用时仍可切换版本。
  }
  void router.go(platformTarget(targetIsX), { replace: paired.value })
}

function restoreCachedPlatform(event: PageTransitionEvent) {
  if (event.persisted) restorePlatform()
}

onMounted(() => {
  restorePlatform()
  preferenceReady.value = true
  window.addEventListener('pageshow', restoreCachedPlatform)
})
onUnmounted(() => window.removeEventListener('pageshow', restoreCachedPlatform))
watch(() => page.value.relativePath, restorePlatform)
</script>

<template>
  <div v-if="visible" class="platform-preference" :style="{ visibility: paired && !preferenceReady ? 'hidden' : undefined }">
    <button
      type="button"
      role="switch"
      :aria-label="switchLabel"
      :aria-checked="checked"
      :aria-describedby="paired ? undefined : 'platform-destination'"
      class="platform-switch"
      @click="switchPlatform"
    >
      <span class="platform-label" :class="{ active: !checked }">uni-app</span>
      <span :key="`${topic}:${trackRevision}`" class="track" aria-hidden="true"><span class="thumb" /></span>
      <span class="platform-label" :class="{ active: checked }">uni-app x</span>
    </button>
    <p v-if="!paired" id="platform-destination">{{ destinationLabel }}</p>
  </div>
</template>

<style scoped>
.platform-preference {
  padding: 12px 0 16px;
  border-bottom: 1px solid var(--vp-c-divider);
}

.platform-switch:focus-visible {
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: 2px;
}

.platform-switch {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  width: 100%;
  min-height: 40px;
  padding: 0 12px;
  border: 0;
  border-radius: 8px;
  background: var(--vp-c-default-soft);
  cursor: pointer;
}

.platform-label {
  color: var(--vp-c-text-3);
  font-size: 13px;
  font-weight: 600;
  line-height: 24px;
  transition: color 0.2s ease;
}

.platform-label.active {
  color: var(--vp-c-text-1);
}

.platform-switch:hover .platform-label:not(.active) {
  color: var(--vp-c-text-2);
}

.track {
  display: flex;
  align-items: center;
  width: 32px;
  height: 18px;
  padding: 1px;
  box-sizing: border-box;
  border: 1px solid var(--vp-c-border);
  border-radius: 11px;
  background: var(--vp-c-default-soft);
  transition: border-color 0.2s ease, background-color 0.2s ease;
}

.thumb {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: var(--vp-c-bg);
  box-shadow: 0 1px 2px rgb(0 0 0 / 8%), 0 1px 2px rgb(0 0 0 / 6%);
  transition: transform 0.2s ease, background-color 0.2s ease;
}

[aria-checked='true'] .thumb {
  transform: translateX(14px);
  background: var(--vp-c-white);
}

[aria-checked='true'] .track {
  border-color: var(--vp-c-brand-1);
  background: var(--vp-c-brand-1);
}

@media (prefers-reduced-motion: reduce) {
  .platform-label,
  .track,
  .thumb {
    transition: none;
  }
}

.platform-preference p {
  margin: 6px 0 0;
  font-size: 12px;
  line-height: 18px;
  text-align: center;
  color: var(--vp-c-text-2);
}
</style>
