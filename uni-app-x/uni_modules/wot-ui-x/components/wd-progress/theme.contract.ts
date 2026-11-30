import { defineThemeContract } from '../../styles/theme-contract'

export default defineThemeContract({
  roles: {
    'track-radius': { token: 'progress-radius', property: 'border-radius', consumer: 'progress.track' },
    'fill-radius': { token: 'progress-radius', property: 'border-radius', consumer: 'progress.fill' },
    'inner-label-font-size': {
      token: 'progress-label-font-size',
      property: 'font-size',
      consumer: 'progress.inner-label'
    },
    'inner-label-line-height': {
      token: 'progress-label-line-height',
      property: 'line-height',
      consumer: 'progress.inner-label'
    },
    'outer-label-font-size': {
      token: 'progress-label-font-size',
      property: 'font-size',
      consumer: 'progress.outer-label'
    },
    'outer-label-line-height': {
      token: 'progress-label-line-height',
      property: 'line-height',
      consumer: 'progress.outer-label'
    },
    'outer-label-color': { token: 'progress-label-color', property: 'color', consumer: 'progress.outer-label' }
  }
})
