import { defineThemeContract } from '../../styles/theme-contract'

export default defineThemeContract({
  roles: {
    color: { token: 'toast-color', property: 'color', consumer: 'toast.root' },
    'msg-color': { token: 'toast-color', property: 'color', consumer: 'toast.msg' },
    'font-size': { token: 'toast-font-size', property: 'font-size', consumer: 'toast.root' },
    'msg-font-size': { token: 'toast-font-size', property: 'font-size', consumer: 'toast.msg' },
    'max-width': { token: 'toast-max-width', property: 'max-width', consumer: 'toast.root' }
  }
})
