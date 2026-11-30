# FAQ

This page answers common questions about using Wot UI X.

## Which platforms are supported?

Wot UI X targets uni-app x Vapor and provides components and platform notes for Web, App, WeChat Mini Program, and other targets. The actual support of each component depends on its native capabilities. Check the platform notes on the component page; a successful Web preview does not mean that every platform is supported.

## How do I import components? Can components be imported individually?

Component tags use `easycom` automatic import. You do not need to import or register components in each page.

- With `uni_modules`, components are discovered automatically.
- With npm, add the `easycom.custom` rule to `pages.json`.

See [Quick Start](/en-US/x/guide/quick-use) for the configuration. Composables, types, and language packs are imported from the installed module entry.

## How do I enable dark mode?

Set `theme="dark"` on `wd-config-provider`:

```vue
<wd-config-provider theme="dark">
  <wd-button type="primary" text="Dark mode button" />
</wd-config-provider>
```

Bind `theme` to a reactive value when it needs to follow application state. See [Dark Mode](/en-US/x/guide/dark-mode) and [ConfigProvider](/en-US/x/component/config-provider) for details.

## Why does Sass print many warnings?

If the project does not have `sass` installed yet, version `1.98` or later is recommended.

If you see the following warning:

```sh
Deprecation Warning [legacy-js-api]: The legacy JS API is deprecated and will be removed in Dart Sass 2.0.0.
```

Enable the modern Sass compiler API in the CLI project's `vite.config.ts`:

```ts
export default defineConfig({
  // ...
  css: {
    preprocessorOptions: {
      scss: {
        api: 'modern-compiler',
        silenceDeprecations: ['legacy-js-api']
      }
    }
  },
  // ...
})
```

Sass has deprecated some old APIs, while the current uni-app compilation pipeline still uses them, which causes the warning. When running the project directly in HBuilder, you do not need to add this Vite configuration for the component library.

## How do I customize the theme?

Use `theme-vars`, `theme-config`, or the component's public CSS variables. For a small color override, start with `theme-vars`:

```vue
<wd-config-provider :theme-vars="{ primary6: '#0f766e', primary7: '#115e59' }">
  <wd-button type="primary" text="Brand button" />
</wd-config-provider>
```

Theme values must be concrete strings. Do not use `var(...)`, Sass variables, or undeclared theme keys. Use `defineTheme()` when maintaining multiple brands and light/dark themes. See [Custom Theme](/en-US/x/guide/custom-theme) for the complete API.

## Why is a wd-* component not recognized?

Check these items in order:

1. The project is a uni-app x Vapor project and pages use `.uvue`.
2. With `uni_modules`, the complete `uni_modules/wot-ui-x` directory is present.
3. With npm, `pages.json` contains the `@wot-ui/x/components/wd-$1/wd-$1.vue` easycom rule.
4. Only one package that provides `wd-*` tags is installed.
5. Component tags use kebab-case, for example `wd-config-provider`.
6. The project has been rebuilt after changing `pages.json`.

If the component is recognized but an API does not work, check the component page's attributes and platform notes.

## Why does Toast or Dialog do nothing?

`Toast` and `Dialog` need their mount components on the page, and their functions must be called within `setup`:

```html
<wd-toast />
<wd-dialog />
```

```ts
const toast = useToast()
const dialog = useDialog()
```

When calling from a child component, use the same `selector` for the mount point and for `useToast()` or `useDialog()`. Wot UI X does not use the classic global-mount approach; call the functions in the page or component `setup` scope.

## Why do multiple Dialogs or Toasts appear?

Check whether the current page or its child components contain multiple mounts with the same `selector`, or multiple `wd-dialog` and `wd-toast` mounts without a `selector`. Keep one mount per channel.

For independent channels, give each one a unique `selector`:

```html
<wd-dialog selector="order-dialog" />
```

```ts
const orderDialog = useDialog('order-dialog')
```

## Why do the docs import from @/uni_modules/wot-ui-x?

The component documentation uses the `uni_modules` installation path by default. With npm, replace the import path for public functions, types, and language packs with `@wot-ui/x`:

```ts
import { useDialog } from '@/uni_modules/wot-ui-x'
```

becomes:

```ts
import { useDialog } from '@wot-ui/x'
```

Apply the same prefix replacement to subpath imports. Component tags still use `easycom` and do not need manual registration when the installation method changes.

## Why does an outer CSS rule not reach a component?

There is a style boundary between the component and `ConfigProvider`. Custom properties set on an ordinary ancestor are not automatically passed into a component. Prefer the component's public `custom-class`, `custom-style`, theme variables, or slots:

```vue
<wd-config-provider>
  <view class="campaign">
    <wd-button type="primary" text="Campaign button" />
  </view>
</wd-config-provider>

<style lang="scss">
.campaign {
  --wot-button-primary-bg: #e5484d;
}
</style>
```

Put the variable on an actual node inside `ConfigProvider`. Do not depend on `:deep()` or private component classes. See [Custom Style](/en-US/x/guide/custom-style) for details.

## Why does ConfigProvider not cover the whole page?

`wd-config-provider` only manages the content it wraps. It does not change the page background, native navigation bar, status bar, or tabBar automatically. For a full-page dark background, put the page content inside the provider and make the provider fill the page:

```vue
<wd-config-provider
  theme="dark"
  custom-style="display:flex;flex-direction:column;min-height:100%;background-color:#111827;"
>
  <view class="page-content">
    <wd-button type="primary" text="Dark page button" />
  </view>
</wd-config-provider>
```

The native navigation bar, status bar, and tabBar are still controlled by the uni-app x page configuration and platform capabilities.

## Why is a popup clipped, or why does RootPortal not appear?

To move a popup to the page root, bind `targetId` to the existing root `view` and synchronize page visibility and unloading. WeChat and Alipay Mini Programs use their native page root.

```vue
<template>
  <view :id="targetId" class="page">
    <wd-popup v-model="visible" root-portal>
      <view class="popup-content">Popup content</view>
    </wd-popup>
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { onHide, onShow, onUnload } from '@dcloudio/uni-app'
import { providePagePortal } from '@/uni_modules/wot-ui-x'

const visible = ref(false)
const { targetId, setActive, dispose } = providePagePortal({ usePageRoot: true })

onHide(() => setActive(false))
onShow(() => setActive(true))
onUnload(dispose)
</script>
```

If `host-not-ready` occurs, check the root `view` ID binding, width, and height. Turn off `root-portal` when the popup can stay at its declaration position.

## Why does scroll-view not scroll?

Check that `scroll-view` has a usable height and `direction="vertical"`. In a flex page, it usually needs both `flex: 1` and `height: 0`:

```vue
<scroll-view direction="vertical" class="page-scroll">
  <view class="page-content">Page content</view>
</scroll-view>

<style lang="scss">
.page-scroll {
  height: 0;
  flex: 1;
}
</style>
```

If a page-level scroll container is not needed, remove the outer `scroll-view` and use the page's native scrolling instead.

## Why does the component text remain Chinese?

Components use Simplified Chinese by default. To switch languages, import a language pack and call `Locale.use()`:

```ts
import { Locale } from '@/uni_modules/wot-ui-x'
import enUS from '@/uni_modules/wot-ui-x/locale/lang/en-US'

Locale.use('en-US', enUS)
```

Explicit text props and slots take precedence over language packs. Use `Locale.add()` to change a component's default text. See [Internationalization](/en-US/x/guide/locale) for details.

## Why does a page work on Web but look different on App or Mini Program?

Web, App, and WeChat Mini Program use different rendering and native capabilities. A correct browser layout or click does not guarantee that native nodes, keyboard behavior, Canvas, permissions, gestures, and popup positioning work in the same way.

Check the platform notes on the component page first, then record the HBuilder version, target platform, page route, reproduction steps, and runtime logs. A minimal page and real screenshots help distinguish a platform limitation from an integration problem.

## Why does replacing only the import path from the classic version not work?

Wot UI X uses uni-app x project settings, file extensions, theme resolution, and popup integration. Follow [Migration from uni-app](/en-US/x/guide/migration) instead of replacing only the `wot-ui` path.

## How do I report an issue?

Include the Wot UI X version, HBuilder version, target platform, a minimal reproduction page, the component props used, and the expected and actual results. Describe Web preview results separately from App, Mini Program, or device results.

## Where can I find more documentation?

- [Quick Start](/en-US/x/guide/quick-use)
- [Custom Theme](/en-US/x/guide/custom-theme)
- [Dark Mode](/en-US/x/guide/dark-mode)
- [Custom Style](/en-US/x/guide/custom-style)
- [Internationalization](/en-US/x/guide/locale)
- [ConfigProvider](/en-US/x/component/config-provider)
