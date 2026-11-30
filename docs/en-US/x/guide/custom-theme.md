# Custom Theme

Wot UI X resolves themes from a generated foundation, semantic, and component token graph. Applications customize the result through `wd-config-provider` with either flat `themeVars` or a grouped semantic definition created by `defineTheme()`.

The provider establishes a physical theme boundary. Its descendants use the resolved values, and nested providers inherit from their parent unless they override a setting.

## Theme Modes

The provider supports two modes:

```ts
type Theme = 'light' | 'dark'
```

Pass a mode to the provider:

```vue
<wd-config-provider theme="dark">
  <wd-button type="primary" text="Continue" />
</wd-config-provider>
```

The X provider does not accept arbitrary named themes. Create multiple theme objects for multiple brands and choose the active object in application state.

## Flat themeVars

`themeVars` accepts declared camelCase theme keys. Values must be concrete CSS strings.

```vue
<template>
  <wd-config-provider
    :theme-vars="{
      primary6: '#0f766e',
      primary7: '#115e59',
      buttonRadiusFull: '999px'
    }"
  >
    <wd-button type="primary" text="Publish" />
  </wd-config-provider>
</template>
```

Use the narrowest useful scope:

- `primary6` changes the semantic primary value and its component dependencies.
- `blue6` changes a foundation color and the values that still depend on it.
- `buttonPrimaryBg` changes the primary button background without changing unrelated brand consumers.

Do not pass `var(...)`, `$references`, nested variable names, or CSS declarations as a theme value. The provider expects a final value such as `'#0f766e'` or `'8px'`.

## Define a Reusable Theme

`defineTheme()` organizes a theme by design purpose. It accepts `base`, `light`, and `dark` sections and the `colors`, `typography`, `spacing`, `shapes`, and `components` groups.

```ts
import { defineTheme } from '@/uni_modules/wot-ui-x'

export const brandTheme = defineTheme({
  base: {
    colors: {
      brand: '#0f766e',
      brandActive: '#115e59'
    },
    shapes: {
      main: '8px'
    },
    components: {
      button: {
        primaryBg: '#0f766e'
      }
    }
  },
  light: {
    colors: {
      surface: '#f7faf9',
      text: '#17211d',
      textSecondary: '#53615b'
    }
  },
  dark: {
    colors: {
      surface: '#111815',
      text: '#f5f7f6',
      textSecondary: '#b7c2bd'
    }
  }
})
```

The function expands grouped paths into the same flat token names used by the provider. Known aliases include:

| Group path | Flat token |
| --- | --- |
| `colors.brand` | `primary6` |
| `colors.brandActive` | `primary7` |
| `colors.text` | `textMain` |
| `colors.textSecondary` | `textSecondary` |
| `colors.surface` | `filledOppo` |
| `shapes.main` | `radiusMain` |

A `components` path combines the component and leaf names. For example, `components.button.primaryBg` becomes `buttonPrimaryBg`.

Unknown groups, unknown token keys, duplicate mappings, and non-concrete values throw during `defineTheme()`.

## Pass themeConfig to a Provider

`defineTheme()` returns flattened `light` and `dark` maps. Pass that result through `theme-config`.

```vue
<template>
  <wd-config-provider
    :theme="mode"
    :theme-config="brandTheme"
    :theme-vars="{ buttonRadiusFull: '999px' }"
  >
    <wd-button type="primary" text="Create account" />
  </wd-config-provider>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { brandTheme } from './brand-theme'

const mode = ref<'light' | 'dark'>('light')
</script>
```

`base` is copied into both modes. A same-name key in `light` or `dark` replaces the inherited base value. The provider then resolves semantic and component dependencies from the current mode.

## Combine themeConfig and themeVars

The two APIs are designed to work together:

- `themeConfig` carries a reusable, mode-aware brand definition.
- `themeVars` carries a direct override on the current provider.

When both produce the same flat token, the explicit `themeVars` value wins on that provider. A nested provider can override selected values while retaining the rest of its parent definition.

```vue
<wd-config-provider :theme-config="brandTheme">
  <view class="campaign">
    <wd-config-provider :theme-vars="{ buttonPrimaryBg: '#c2410c' }">
      <wd-button type="primary" text="Campaign action" />
    </wd-config-provider>
  </view>
</wd-config-provider>
```

## Precedence

The effective precedence used by the public configuration model is:

1. Explicit component props or same-node `custom-style`
2. A supported local component CSS variable
3. Expanded `themeConfig` or `themeVars` from the nearest provider
4. The generated schema default

Provider-level `themeVars` overrides an expanded `themeConfig` value for the same token. Removing an override allows the value to be recalculated from the current dependencies.

## Advanced Access

`useGlobalConfig()` exposes the nearest provider context and resolved token values for integrations that need to inspect the active configuration.

```ts
import { useGlobalConfig } from '@/uni_modules/wot-ui-x'

const { config, tokens, componentDeclarations } = useGlobalConfig()
```

Use the provider itself for normal styling. Reading resolved tokens is useful for application code that needs the same value in a native API or computed style.

## Related Documentation

- [Dark Mode](/en-US/x/guide/dark-mode)
- [Custom Style](/en-US/x/guide/custom-style)
- [ConfigProvider](/en-US/x/component/config-provider)
