# Custom Style

Wot UI X components run in the uni-app x Vapor project model and follow style isolation version 2. Style changes should use documented props, supported root-level style entries, and public component theme variables.

## Start with Component API

Use a prop when the component exposes the intended design decision.

```vue
<wd-button
  type="primary"
  size="large"
  round
  text="Continue"
/>
```

Props preserve component behavior and are the most portable form of customization. Avoid reaching into internal markup for a variant that the public API already provides.

## Use custom-style for a Root Node

Most display components accept `custom-style`. It applies to the component root and is merged after generated theme declarations.

```vue
<wd-button
  type="primary"
  text="Save"
  custom-style="margin-top: 16px; border-radius: 999px;"
/>
```

Use a short, explicit declaration when the value is local to one instance. For theme-aware colors, prefer `themeVars` so the value also participates in the provider resolver.

## Use custom-class at the Public Boundary

Display components also accept `custom-class`. The external class is intended for the component root boundary.

```vue
<wd-button
  type="primary"
  text="Publish"
  custom-class="publish-button"
/>
```

```css
.publish-button {
  margin-inline-start: 12px;
}
```

The external class is a root-level integration point. Do not treat private `.wd-*` descendants as an application API.

## Use Theme Variables for Design Values

Provider theme variables are the preferred way to change colors, typography, spacing, and shapes across a component tree.

```vue
<wd-config-provider
  :theme-vars="{
    primary6: '#0f766e',
    primary7: '#115e59',
    textMain: '#17211d',
    filledOppo: '#f7faf9'
  }"
>
  <view class="content">
    <wd-button type="primary" text="Continue" />
    <wd-badge type="primary" value="8" />
  </view>
</wd-config-provider>
```

The supported component CSS names are the subset documented by the component pages and generated theme types. Changing a foundation or semantic CSS name directly in page CSS does not guarantee a recomputed token graph.

## Provider Boundary

The provider root publishes final component values and becomes a theme boundary. A nested provider inherits its parent and overrides selected values closer to the consumer.

```vue
<wd-config-provider :theme-vars="{ primary6: '#1677ff' }">
  <view class="page">
    <wd-button type="primary" text="Inherited brand" />

    <wd-config-provider :theme-vars="{ buttonPrimaryBg: '#c2410c' }">
      <wd-button type="primary" text="Local brand" />
    </wd-config-provider>
  </view>
</wd-config-provider>
```

An ordinary ancestor style outside the provider should not be expected to reshape every component inside that boundary, especially in native renderers.

## Native Selector Limits

Uni-app x native rendering does not support every browser CSS feature. Wot UI X component styles therefore use simple BEM classes, explicit layout directions, and native nodes.

For application integration:

- Do not rely on `:deep()` to reach component internals.
- Do not depend on descendant or sibling selectors that cross component boundaries.
- Do not use pseudo-elements as the only way to render required content.
- Use explicit colors and font sizes for text that must remain inside a component.
- Keep the same style rule simple enough for the target native renderer.

These rules apply to an integration strategy. A browser-only workaround can be useful for Web, but it must be documented as a Web path and revalidated for native targets.

## RootPortal and Detached Content

Overlay components can move content to a page-level portal. The moved content receives the logical provider theme, while ordinary CSS from its former ancestors does not follow automatically.

Place a supported override inside the content that is moved, or use the documented portal-level style entry. Treat the portal content as a new physical styling root.

## Android Runtime Note

The Android Vapor runtime used for this project has shown stale values when a normal node dynamically changes or removes the name of a CSS custom property. Prefer a stable class, a fixed variable name, or a reactive provider value.

This is a target-runtime limitation from the recorded SDK. Confirm it against the SDK used by the application before relying on a broad workaround.

## Related Documentation

- [Custom Theme](/en-US/x/guide/custom-theme)
- [Dark Mode](/en-US/x/guide/dark-mode)
- [Quick Start](/en-US/x/guide/quick-use)
- [ConfigProvider](/en-US/x/component/config-provider)
