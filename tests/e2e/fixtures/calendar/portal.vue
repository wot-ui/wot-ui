<template>
  <view class="calendar-portal-fixture">
    <text id="test-ready" class="calendar-portal-fixture__text">ready:calendar-portal</text>
    <button id="portal" @click="rootPortal = !rootPortal">Portal {{ rootPortal }}</button>
    <button id="theme" @click="dark = !dark">主题 {{ dark ? 'dark' : 'light' }}</button>
    <button id="gap" @click="gapMode = (gapMode + 1) % 5">间距 {{ gapMode }}</button>
    <button id="count" @click="single = !single">快捷项 {{ single ? 1 : 3 }}</button>
    <button id="show" @click="open = true">打开日历</button>
    <text id="state" class="calendar-portal-fixture__text">
      portal:{{ rootPortal }};theme:{{ dark ? 'dark' : 'light' }};gap:{{ gapMode }};open:{{ open }};confirmed:{{ confirmed }}
    </text>
    <text id="selection" class="calendar-portal-fixture__text">selected:{{ value.join(',') }}</text>
    <wd-config-provider :theme="dark ? 'dark' : 'light'" :theme-vars="themeVars">
      <wd-calendar
        v-model="value"
        v-model:visible="open"
        type="daterange"
        :root-portal="rootPortal"
        :min-date="minDate"
        :max-date="maxDate"
        :panel-height="216"
        :shortcuts="shortcuts"
        :on-shortcuts-click="onShortcutsClick"
        @confirm="confirmed++"
      >
        <template #confirm-left>
          <view class="calendar-portal-fixture__controls">
            <button id="live-theme" class="calendar-portal-fixture__control" @click="dark = !dark">主题 {{ dark ? 'dark' : 'light' }}</button>
            <button id="live-gap" class="calendar-portal-fixture__control" @click="gapMode = (gapMode + 1) % 5">间距 {{ gapMode }}</button>
            <button id="close" class="calendar-portal-fixture__control" @click="open = false">关闭</button>
          </view>
        </template>
      </wd-calendar>
    </wd-config-provider>
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import WdCalendar from '../../../../uni-app/src/uni_modules/wot-ui/components/wd-calendar/wd-calendar.vue'
import WdConfigProvider from '../../../../uni-app/src/uni_modules/wot-ui/components/wd-config-provider/wd-config-provider.vue'
import type { CalendarOnShortcutsClickOption } from '../../../../uni-app/src/uni_modules/wot-ui/components/wd-calendar/types'
import type { ConfigProviderThemeVars } from '../../../../uni-app/src/uni_modules/wot-ui/components/wd-config-provider/types'

const rootPortal = ref(true)
const dark = ref(false)
const gapMode = ref(0)
const single = ref(false)
const open = ref(false)
const confirmed = ref(0)
const value = ref<number[]>([])
const minDate = new Date(2026, 11, 1).getTime()
const maxDate = new Date(2026, 11, 31).getTime()
const allShortcuts = [
  { text: '近7天', id: 7 },
  { text: '近15天', id: 15 },
  { text: '近30天', id: 30 }
]
const shortcuts = computed(() => (single.value ? allShortcuts.slice(0, 1) : allShortcuts))
const themeVars = computed<ConfigProviderThemeVars>(() => {
  if (gapMode.value === 1) return { calendarTagSpacingRight: '24px', spacingExtraLoose: '20px', n16: '12px' }
  if (gapMode.value === 2) return { spacingExtraLoose: '20px', n16: '12px' }
  if (gapMode.value === 3) return { n16: '12px' }
  if (gapMode.value === 4) return { calendarTagSpacingRight: '0px' }
  return {}
})

function onShortcutsClick({ item }: CalendarOnShortcutsClickOption): number[] {
  return [new Date(2026, 11, 32 - Number(item.id)).getTime(), maxDate]
}
</script>

<style>
.calendar-portal-fixture {
  display: flex;
  flex-direction: column;
  width: 100%;
  min-height: 100vh;
  background-color: #ffffff;
}
.calendar-portal-fixture__text {
  font-size: 14px;
  color: #111111;
}
.calendar-portal-fixture__controls {
  display: flex;
  flex-direction: column;
}
.calendar-portal-fixture__control {
  width: 90px;
  height: 28px;
  margin: 0;
  font-size: 12px;
  line-height: 28px;
}
</style>
