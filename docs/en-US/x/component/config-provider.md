---
demoUrl: /x/demo/index.html#/pages/config-provider/index
---

# ConfigProvider

ConfigProvider provides a theme mode, theme variables, and component defaults to a component tree. Nested providers inherit and override one another.

## Component Type

### Theme Mode

Set `theme` to `light` or `dark`. Components inside the current Provider render with the corresponding theme tokens.

```html
<wd-config-provider theme="dark">
  <wd-button type="primary">Dark mode button</wd-button>
</wd-config-provider>
```

### Theme Variables

Use `theme-vars` to override flat theme variables within the current Provider scope. Values must be concrete CSS strings.

```html
<wd-config-provider :theme-vars="{ primary6: '#7c3aed', primary7: '#6d28d9' }">
  <wd-button type="primary">Primary button in this scope</wd-button>
</wd-config-provider>
```

## Switch Theme

Bind a reactive value to switch the theme dynamically.

```html
<wd-config-provider :theme="theme">
  <wd-button type="primary">Theme button</wd-button>
</wd-config-provider>
```

```ts
import type { Theme } from '@/uni_modules/wot-ui-x'

const theme = ref<Theme>('light')
```

## Theme Customization

### Semantic Theme Configuration

`theme-config` receives the flattened `light` and `dark` output produced by `defineTheme()`. `defineTheme()` can describe semantic themes with a base group, a light group, and a dark group.

```ts
import { defineTheme } from '@/uni_modules/wot-ui-x'

const themeConfig = defineTheme({
  base: {
    colors: {
      brand: '#0f766e',
      brandActive: '#115e59'
    },
    shapes: {
      main: '5px'
    }
  },
  light: {
    colors: {
      surface: '#f7faf9'
    }
  },
  dark: {
    colors: {
      surface: '#161d1a'
    }
  }
})
```

```html
<wd-config-provider :theme-config="themeConfig">
  <wd-button type="primary">Semantic theme button</wd-button>
</wd-config-provider>
```

`base` is applied to both `light` and `dark`. A variable with the same name in `light` or `dark` overrides it. Component-level theme keys can be configured in the `components` group.

## Special Style

### RootPortal and Detached Content

RootPortal republishes the current logical theme at the physical page root. Popups moved through `root-portal` can continue to use the Provider's component configuration and theme variables.

```html
<wd-config-provider theme="dark">
  <wd-button @click="visible = true">Open popup</wd-button>
  <wd-popup v-model="visible" root-portal>
    <wd-button type="primary">Button inside popup</wd-button>
  </wd-popup>
</wd-config-provider>
```

Ordinary CSS from logical component ancestors does not move with detached content. Apply page-local CSS to the detached content nodes or use external style classes.

## Composable Function

### useGlobalConfig

`useGlobalConfig()` returns the configuration context from the nearest Provider. Without a Provider, it returns the light default theme.

```ts
import { useGlobalConfig } from '@/uni_modules/wot-ui-x'

const { config, tokens, componentDeclarations, themeStyle } = useGlobalConfig()
```

| Field | Description | Type |
| --- | --- | --- |
| config | Current theme, theme configuration, theme variables, and component defaults | `ComputedRef<GlobalConfig>` |
| tokens | Complete resolved tokens for the current theme | `ComputedRef<ResolvedTheme>` |
| componentDeclarations | Component theme key-value declarations published by the current Provider | `ComputedRef<ReadonlyArray<readonly [string, string]>>` |
| themeStyle | Component theme style text for the current Provider | `ComputedRef<string>` |

## Global Component Configuration

### Button Defaults

Use `button` to set the `size`, `variant`, `type`, and `round` defaults for `wd-button`. Explicit props on the component itself take precedence.

```html
<wd-config-provider :button="{ size: 'large', variant: 'soft', type: 'primary', round: true }">
  <wd-button>Large soft round button</wd-button>
</wd-config-provider>
```

### Tag Defaults

Use `tag` to set the `size`, `variant`, and `round` defaults for `wd-tag`.

```html
<wd-config-provider :tag="{ size: 'small', variant: 'dark', round: true }">
  <wd-tag>Small dark tag</wd-tag>
</wd-config-provider>
```

### Nested Configuration Priority

An inner Provider overrides same-name settings from an outer Provider. Explicit props on the component itself have the highest priority. Keys whose value is `undefined` do not override the parent.

```html
<wd-config-provider :button="{ round: true, size: 'large' }">
  <wd-button>Inherits large and round</wd-button>

  <wd-config-provider :button="{ size: 'small' }">
    <wd-button>Small round button</wd-button>
    <wd-button :round="false">Explicitly disables round corners</wd-button>
  </wd-config-provider>
</wd-config-provider>
```

## ConfigProvider Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| theme | Theme mode. Optional values are `light` and `dark`. When omitted, inherits the parent, with `light` at the root | `Theme` | Inherited from parent, `light` at the root |
| theme-config | Light and dark semantic theme configuration produced by `defineTheme()` | `ThemeConfig` | `{ light: {}, dark: {} }` |
| theme-vars | Theme variable overrides for the current scope. Values must be concrete CSS strings | `ConfigProviderThemeVars` | `{}` |
| button | Button defaults. Supports `size`, `variant`, `type`, and `round` | `ButtonConfig` | `{}` |
| tag | Tag defaults. Supports `size`, `variant`, and `round` | `TagConfig` | `{}` |
| custom-style | Root node custom style | `string` | `''` |
| custom-class | Root node external style class | `string` | `''` |

## ConfigProvider Slots

| Name | Description |
| --- | --- |
| default | Components to which the configuration applies |
