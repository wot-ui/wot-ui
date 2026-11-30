import { defineThemeContract } from '../../styles/theme-contract'

export default defineThemeContract({
  roles: {
    'action-active-bg': {
      token: 'action-sheet-active-bg',
      property: 'background-color',
      consumer: 'action-sheet.action'
    },
    'cancel-active-bg': {
      token: 'action-sheet-active-bg',
      property: 'background-color',
      consumer: 'action-sheet.cancel'
    }
  }
})
