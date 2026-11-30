# Dark Mode

Wot UI X supports light and dark theme resolution through `wd-config-provider`. The provider resolves a complete set of component values and publishes the active result to its descendants.

## Enable Dark Mode

Set the provider mode to `dark`.

```vue
<template>
  <wd-config-provider theme="dark">
    <view class="page">
      <wd-button type="primary" text="Continue" />
      <wd-cell title="Notifications" value="Enabled" />
    </view>
  </wd-config-provider>
</template>
```

The provider's light and dark values come from the generated X theme schema. Components use their resolved component values inside that scope.

## Switch Modes at Runtime

Bind `theme` to reactive application state.

```vue
<template>
  <wd-config-provider :theme="mode">
    <view class="page">
      <wd-button
        type="primary"
        :text="mode === 'dark' ? 'Use light mode' : 'Use dark mode'"
        @click="toggleMode"
      />
    </view>
  </wd-config-provider>
</template>

<script setup lang="ts">
import { ref } from 'vue'

const mode = ref<'light' | 'dark'>('light')

function toggleMode() {
  mode.value = mode.value === 'light' ? 'dark' : 'light'
}
</script>
```

Changing `theme` re-resolves the provider values. You do not need to add a dark class to component roots.

## Customize Each Mode

Use `defineTheme()` when a brand needs distinct light and dark values.

```ts
import { defineTheme } from '@/uni_modules/wot-ui-x'

export const modeTheme = defineTheme({
  base: {
    colors: {
      brand: '#1677ff'
    }
  },
  light: {
    colors: {
      surface: '#f7f9fc',
      text: '#172033'
    }
  },
  dark: {
    colors: {
      brand: '#79a8ff',
      surface: '#111722',
      text: '#eef3ff'
    }
  }
})
```

Pass the result to the provider together with the active mode.

```vue
<wd-config-provider :theme="mode" :theme-config="modeTheme">
  <wd-button type="primary" text="Save" />
</wd-config-provider>
```

The `light` and `dark` sections override the same keys from `base`. See [Custom Theme](/en-US/x/guide/custom-theme) for the full grouped API.

## Scope a Mode

Wrap only the region that needs a different mode. Nested providers inherit unspecified settings.

```vue
<wd-config-provider theme="light">
  <view class="page">
    <wd-config-provider theme="dark">
      <view class="preview">
        <wd-button type="primary" text="Preview in dark mode" />
      </view>
    </wd-config-provider>
  </view>
</wd-config-provider>
```

This pattern is useful for a preview card, an embedded dashboard, or a modal with an intentionally different surface.

## Dark Mode and Theme Overrides

A `themeVars` value on the provider is part of the active resolved configuration. It applies to the current provider scope and remains in effect when the mode changes unless the application removes or replaces it.

Use `themeConfig` for values that intentionally differ between light and dark. Use a flat `themeVars` override for a value that should remain the same in both modes.

Do not write `var(...)` into a theme value. Supply the final string for each mode in `defineTheme()`.

## Detached Content

Popup and portal content can move outside the logical component tree. When that happens, ordinary ancestor CSS does not automatically move with it.

Pass the intended provider theme to the detached content and place any supported local override inside the moved content. The documented page portal setup still belongs to the page, regardless of theme mode.

## Verification

Check dark mode in the actual target renderer. Text contrast, native borders, native loading indicators, media surfaces, and portal content can behave differently from Web preview even when the same provider values are resolved.

## Related Documentation

- [Custom Theme](/en-US/x/guide/custom-theme)
- [Custom Style](/en-US/x/guide/custom-style)
- [ConfigProvider](/en-US/x/component/config-provider)
