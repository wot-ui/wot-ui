<template>
  <wd-select-picker />
  <wd-select-picker type="radio" :before-confirm="beforeConfirm" />
  <wd-select-picker type="radio" v-model="value" :before-confirm="beforeConfirm" />
  <wd-select-picker v-model="values" />
</template>

<script setup lang="ts">
import { ref } from 'vue'
import WdSelectPicker from '../../uni_modules/wot-ui-x/components/wd-select-picker/wd-select-picker.vue'
import type { SelectPickerBeforeConfirm, SelectPickerValue } from '../../uni_modules/wot-ui-x/components/wd-select-picker/types'

const value = ref<SelectPickerValue>(undefined)
const values = ref<string[] | undefined>(undefined)
const beforeConfirm: SelectPickerBeforeConfirm = (value) => value === undefined || Array.isArray(value)
</script>
