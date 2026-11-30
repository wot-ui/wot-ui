import { defineThemeContract } from '../../styles/theme-contract'

export default defineThemeContract({
  roles: {
    'icon-margin-bottom': {
      token: 'dialog-icon-margin-bottom',
      property: 'margin-bottom',
      consumer: 'dialog.icon',
      concreteOnly: true
    },
    'radius-top-left': {
      token: 'dialog-radius',
      property: 'border-top-left-radius',
      consumer: 'dialog.container'
    },
    'radius-top-right': {
      token: 'dialog-radius',
      property: 'border-top-right-radius',
      consumer: 'dialog.container'
    },
    'radius-bottom-left': {
      token: 'dialog-radius',
      property: 'border-bottom-left-radius',
      consumer: 'dialog.container'
    },
    'radius-bottom-right': {
      token: 'dialog-radius',
      property: 'border-bottom-right-radius',
      consumer: 'dialog.container'
    },
    'title-spacing-large': {
      token: 'dialog-body-element-spacing-large',
      property: 'margin-top',
      consumer: 'dialog.title'
    },
    'content-spacing-large': {
      token: 'dialog-body-element-spacing-large',
      property: 'margin-top',
      consumer: 'dialog.content'
    },
    'content-max-height': {
      token: 'dialog-content-max-height',
      property: 'max-height',
      consumer: 'dialog.scroll'
    }
  }
})
