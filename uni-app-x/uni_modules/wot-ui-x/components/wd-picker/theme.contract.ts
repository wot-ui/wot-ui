import { defineThemeContract } from '../../styles/theme-contract'

export default defineThemeContract({
  roles: {
    bg: { token: 'picker-bg', property: 'background-color', consumer: 'picker.wraper' },
    'toolbar-height': { token: 'picker-toolbar-height', property: 'height', consumer: 'picker.toolbar' },
    'action-height': { token: 'picker-toolbar-height', property: 'height', consumer: 'picker.action' },
    'cancel-line-height': {
      token: 'picker-toolbar-height',
      property: 'line-height',
      consumer: 'picker.action-cancel-text'
    },
    'confirm-line-height': {
      token: 'picker-toolbar-height',
      property: 'line-height',
      consumer: 'picker.action-confirm-text'
    },
    'cancel-font-size': {
      token: 'picker-action-font-size',
      property: 'font-size',
      consumer: 'picker.action-cancel-text'
    },
    'confirm-font-size': {
      token: 'picker-action-font-size',
      property: 'font-size',
      consumer: 'picker.action-confirm-text'
    },
    'cancel-color': {
      token: 'picker-action-color-cancel',
      property: 'color',
      consumer: 'picker.action-cancel-text'
    },
    'confirm-color': {
      token: 'picker-action-color-confirm',
      property: 'color',
      consumer: 'picker.action-confirm-text'
    }
  }
})
