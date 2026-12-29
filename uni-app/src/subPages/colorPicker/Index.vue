<template>
  <page-wraper>
    <view class="page-color-picker">
      <demo-group :title="$t('zu-jian-lei-xing')">
        <demo-group-item :title="$t('ji-chu-mo-shi')">
          <wd-color-picker v-model="basicColor" mode="basic" format="rgba" />
          <view class="page-color-picker__value">{{ $t('dang-qian-yan-se') }}: {{ basicColor }}</view>
        </demo-group-item>

        <demo-group-item :title="$t('gao-ji-mo-shi')">
          <wd-color-picker v-model="advancedColor" mode="advanced" format="rgba" @copy="handleCopy" />
          <view class="page-color-picker__value">{{ $t('dang-qian-yan-se') }}: {{ advancedColor }}</view>
        </demo-group-item>

        <demo-group-item :title="$t('dan-chuang-mo-shi')">
          <wd-color-picker
            v-model="popupColor"
            v-model:visible="popupVisible"
            popup
            format="rgba"
            :title="$t('xuan-ze-yan-se')"
            @confirm="handlePopupConfirm"
            @cancel="handlePopupCancel"
          >
            <view class="page-color-picker__trigger">
              <view class="page-color-picker__trigger-color" :style="{ backgroundColor: popupColor }"></view>
              <view class="page-color-picker__trigger-text">{{ popupColor }}</view>
            </view>
          </wd-color-picker>
          <view class="page-color-picker__value">{{ $t('dang-qian-yan-se') }}: {{ popupColor }}</view>
        </demo-group-item>

        <demo-group-item :title="$t('yu-she-se-ban')">
          <wd-color-picker v-model="presetOnlyColor" mode="basic" :show-custom="false" :presets="customPresets" />
          <view class="page-color-picker__value">{{ $t('dang-qian-yan-se') }}: {{ presetOnlyColor }}</view>
        </demo-group-item>
      </demo-group>

      <demo-group :title="$t('zu-jian-zhuang-tai')">
        <demo-group-item :title="$t('jin-yong-zhuang-tai')">
          <wd-color-picker v-model="disabledColor" disabled />
        </demo-group-item>

        <demo-group-item :title="$t('zhi-du-zhuang-tai')">
          <wd-color-picker v-model="readonlyColor" readonly />
        </demo-group-item>
      </demo-group>

      <demo-group :title="$t('zu-jian-yang-shi')">
        <demo-group-item :title="$t('wu-tou-ming-du')">
          <wd-color-picker v-model="opaqueColor" :show-alpha="false" />
          <view class="page-color-picker__value">{{ $t('dang-qian-yan-se') }}: {{ opaqueColor }}</view>
        </demo-group-item>

        <demo-group-item :title="$t('se-kuai-xing-zhuang')">
          <wd-color-picker v-model="circleColor" mode="basic" preset-shape="circle" />
          <view class="page-color-picker__value">{{ $t('dang-qian-yan-se') }}: {{ circleColor }}</view>
        </demo-group-item>
      </demo-group>
    </view>
  </page-wraper>
</template>

<script lang="ts" setup>
import { ref } from 'vue'
import { useToast } from '@/uni_modules/wot-ui'

const toast = useToast()

const basicColor = ref('rgba(255, 122, 0, 0.88)')
const advancedColor = ref('rgba(47, 101, 246, 0.92)')
const popupColor = ref('rgba(138, 43, 226, 0.9)')
const popupVisible = ref(false)
const presetOnlyColor = ref('#2f65f6')
const disabledColor = ref('#8a2be2')
const readonlyColor = ref('#28c76f')
const opaqueColor = ref('#f45ca8')
const circleColor = ref('#24c6dc')

const customPresets = [
  { label: '品牌蓝', value: '#2f65f6' },
  { label: '活力橙', value: '#ff7a00' },
  { label: '薄荷绿', value: '#28c76f' },
  { label: '樱花粉', value: '#f45ca8' },
  { label: '紫罗兰', value: '#8a2be2' },
  { label: '朱砂红', value: '#ff4757' }
]

function handleCopy(value: string) {
  toast.show(`已复制: ${value}`)
}

function handlePopupConfirm(value: string) {
  toast.show(`已选择: ${value}`)
}

function handlePopupCancel() {
  toast.show('已取消')
}
</script>

<style lang="scss" scoped>
.page-color-picker {
  &__trigger {
    display: flex;
    align-items: center;
    gap: $spacing-tight;
    width: fit-content;
    padding: $padding-tight $padding-loose;
    background: $filled-oppo;
    border: $stroke-light solid $border-main;
    border-radius: $radius-main;
  }

  &__trigger-color {
    width: $n-24;
    height: $n-24;
    border-radius: $radius-full;
    border: $stroke-light solid $border-light;
    box-sizing: border-box;
  }

  &__trigger-text {
    color: $text-main;
    font-size: $typography-body-size-main;
    line-height: $typography-body-line-height-size-main;
  }

  &__value {
    margin-top: $spacing-main;
    color: $text-secondary;
    font-size: $typography-body-size-main;
    line-height: $typography-body-line-height-size-main;
  }
}
</style>
