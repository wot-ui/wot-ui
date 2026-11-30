# Migration from uni-app

Moving from classic Wot UI to Wot UI X is a project migration, not a package alias change. The X package runs in a uni-app x Vapor project and uses its own component source, theme resolver, validation boundaries, and preview support status.

Migrate one page or workflow at a time and verify it on the target renderer before expanding the scope.

## Migration Model

| Classic uni-app | Wot UI X |
| --- | --- |
| Vue component model used by classic uni-app | uni-app x Vapor |
| `src/uni_modules/wot-ui` | `uni_modules/wot-ui-x` |
| Classic pages and components | `.uvue` pages and `App.uvue`; X library components use `.vue` internally |
| Classic CSS theme files | `wd-config-provider` with `themeVars`, `themeConfig`, and `defineTheme()` |
| Shared classic `Locale` service | Use the X `Locale` and language-pack imports |
| CSS penetration patterns | Root-level `custom-class` or `custom-style` and public theme variables |
| Classic documented API | X source and X component page |

The two packages can exist in a repository for maintenance, but one application must not load both sets of `wd-*` tags.

## 1. Create the X Application

Open a Vapor-capable uni-app x application in HBuilder V 5.31 or later. Install Wot UI X with npm or copy the complete `uni_modules/wot-ui-x` directory into the application, then enable the Vapor settings.

```json
{
  "uni-app-x": {
    "vapor": true,
    "styleIsolationVersion": "2",
    "vapor-render-target": "bytecode",
    "vapor-default-script-lang": "ts"
  }
}
```

The page structure differs from a classic project:

```text
App.uvue
manifest.json
pages.json
pages/
└── account/
    └── index.uvue
uni_modules/
└── wot-ui-x/
```

For npm installation, add the `^wd-(.*)` easycom rule pointing to `@wot-ui/x/components/wd-$1/wd-$1.vue`. For `uni_modules` installation, the directory convention is scanned automatically. See [Quick Start](/en-US/x/guide/quick-use) for the complete setup.

## 2. Replace the Package Boundary

Remove classic `wot-ui` from the migrated application's runtime imports. Use easycom tags supplied by `wot-ui-x`, and use the installed module entry for public X values.

```ts
// npm installation
import { defineTheme, useGlobalConfig } from '@wot-ui/x'

// With uni_modules installation, replace the module path with
// @/uni_modules/wot-ui-x.
```

```vue
<template>
  <wd-button type="primary" text="Continue" />
</template>
```

Do not preserve a classic alias that resolves `wd-*` to the classic component directory. The resulting mix of renderers can load duplicate tags and incompatible theme assumptions.

## 3. Port the Page Shell

Change page and application entry files to the uni-app x structure:

- Use `.uvue` for pages and `App.uvue`.
- Use `<script setup lang="ts">`.
- Use native `view`, `text`, `scroll-view`, and other supported elements.
- Use explicit text nodes where the layout requires text styling.
- Preserve native safe areas and scrolling behavior for the target platform.

Do not copy browser-only DOM structure into a native page. A classic page that depends on arbitrary HTML tags needs a native layout decision.

## 4. Migrate Components

Keep the `wd-*` tag, then verify each prop, event, slot, and method against the X component page.

```vue
<template>
  <wd-config-provider :theme-vars="{ primary6: '#1677ff' }">
    <wd-button
      type="primary"
      text="Save changes"
      :loading="saving"
      @click="save"
    />
  </wd-config-provider>
</template>
```

Check for these common differences:

- A classic prop may not be implemented by the X component.
- A callback payload may use an X-specific public type.
- A global classic hook may have no X equivalent.
- A platform capability may be implemented but still unverified on the target.
- Explicit text and placeholder props continue to take precedence over built-in copy from `Locale`.

Use [Button](/en-US/x/component/button) and [ConfigProvider](/en-US/x/component/config-provider) as examples of the X page structure.

## 5. Migrate Theme Configuration

Replace page-level classic CSS-variable themes with a provider theme.

```ts
import { defineTheme } from '@/uni_modules/wot-ui-x'

export const brandTheme = defineTheme({
  base: {
    colors: {
      brand: '#0f766e',
      brandActive: '#115e59'
    },
    components: {
      button: {
        primaryBg: '#0f766e'
      }
    }
  },
  light: {
    colors: {
      surface: '#f7faf9'
    }
  },
  dark: {
    colors: {
      surface: '#111815'
    }
  }
})
```

```vue
<wd-config-provider :theme="mode" :theme-config="brandTheme">
  <wd-button type="primary" text="Publish" />
</wd-config-provider>
```

Classic named presets do not map directly to X provider modes. X accepts `light` and `dark`, with brand variation expressed through `themeConfig` or `themeVars`.

See [Custom Theme](/en-US/x/guide/custom-theme) and [Dark Mode](/en-US/x/guide/dark-mode).

## 6. Migrate Internationalization

Keep your `Locale.use()` and `Locale.add()` calls and update the imports for `Locale` and the language packs to use `@/uni_modules/wot-ui-x`. Existing explicit text props and slots still take precedence. See [Internationalization](/en-US/x/guide/locale).

## 7. Rewrite Style Penetration

Replace `:deep()` and private descendant selectors with documented component API.

- Use props for supported variants.
- Use public theme variables for colors, typography, spacing, and shapes.
- Use `custom-style` for a root-level local value.
- Use `custom-class` for a supported root-level external class.
- Place detached-content overrides inside the moved content or the documented portal styling entry.

The provider and portal roots form physical theme boundaries. An ancestor rule that only worked because of browser DOM inheritance may not survive native rendering.

See [Custom Style](/en-US/x/guide/custom-style).

## 8. Rebuild Platform Flows

Web preview is a useful first check, but it can use a different renderer path from an App. Verify these interactions separately when the component uses them:

- Native overlays, portals, z-index, and safe areas
- Scrolling, sticky layout, and virtualized lists
- Text input, keyboard, focus, and form submission
- Canvas, image export, media playback, and preview controls
- Native buttons, open types, and platform permissions
- Light/dark transitions and theme boundaries

A type check, unit test, or successful Web build does not prove a native interaction has been accepted.

## 9. Migrate Pages and Demos

When migrating pages, preserve their grouping, order, initial state, and feedback. The website demos show how to use the public component APIs. Platform probes, diagnostics, and test instructions stay in the development project.

Public demos use the routes registered in `uni-app-x/docs-demo/pages.json`. Component pages show the example source and load the interactive demo in the shared preview.

## Migration Checklist

- The application opens as the intended uni-app x project.
- Vapor and style isolation are enabled in `manifest.json`.
- The classic package is not providing duplicate `wd-*` tags.
- Pages and `App.uvue` use the X project structure.
- Every migrated component API exists in X source and documentation.
- Theme values use the provider and concrete token values.
- The app uses Wot UI X locale imports and checks built-in messages and explicit overrides.
- Style overrides use supported public boundaries.
- The target platform's interaction has been verified independently.

## Related Documentation

- [Quick Start](/en-US/x/guide/quick-use)
- [Common Problems](/en-US/x/guide/common-problems)
- [Custom Theme](/en-US/x/guide/custom-theme)
- [Custom Style](/en-US/x/guide/custom-style)
- [Internationalization](/en-US/x/guide/locale)
