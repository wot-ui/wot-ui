# 鸿蒙相册混选扩展

用于经典 uni-app 的 `wd-upload`。通过系统图库一次选取图片和视频，关闭拍摄入口。插件与 Wot UI 独立，无需新增 npm 依赖。

## 接入

1. 使用已支持 `album-picker` 的 Wot UI。将本目录下的 `uni_modules/wot-harmony-album` 整个目录复制到应用源码的 `uni_modules` 下。CLI 工程通常放在 `src/uni_modules`。
2. 按下方示例绑定函数。条件编译将原生插件限制在鸿蒙端。用默认插槽将上传按钮显示为“从相册选”。
3. 使用具备鸿蒙 UTS 编译能力的工具链重新编译并安装应用。只更新 JS 资源无法注册新原生模块。示例关闭了自动上传。

```vue
<template>
  <wd-upload accept="media" multiple :limit="6" :source-type="['album']" :album-picker="options.albumPicker" :auto-upload="false">
    <wd-button>从相册选</wd-button>
  </wd-upload>
</template>

<script setup lang="ts">
// #ifdef APP-HARMONY
import { chooseAlbumMedia } from '@/uni_modules/wot-harmony-album'
// #endif

const options = {
  // #ifdef APP-HARMONY
  albumPicker: chooseAlbumMedia
  // #endif
}
</script>
```

## 使用边界

- 仅在鸿蒙、`accept="media"` 和 `:source-type="['album']"` 同时成立时使用扩展。移除绑定和导入即可恢复内置的分类型选择。
- 单选或替换时传入 1。多选按剩余数量限制，未设置上限时传入 9。插件最多请求 500 项。
- `chooseAlbumMedia(count)` 按系统返回顺序提供文件路径、类型和实际字节数。只处理用户本次选中的 URI，复制到应用缓存供预览、上传，不压缩，不申请相机或整库读取权限。使用方应按需清理缓存，不要将缓存路径当作永久地址。
- 返回空数组表示取消，组件保留列表并触发 `chooseerror`。读取或复制失败时尝试清理本次已创建的缓存文件，并传递错误。
- 在 HarmonyOS 7.0 真机、HBuilderX 5.33 运行时验证。其他系统和运行时版本需自行回归。
