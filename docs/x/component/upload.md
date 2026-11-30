---
demoUrl: /x/demo/index.html#/pages/upload/index
---

# Upload 上传

图片、视频和文件上传组件。选择文件后默认自动进入上传流程，可通过 `upload-method` 接管平台上传请求，通过 `:auto-upload="false"` 改为手动提交。

## 组件类型

### 基本用法

通过 `v-model:file-list` 管理文件列表，`action` 指定上传地址。

```html
<wd-upload
  v-model:file-list="fileList"
  accept="image"
  image-mode="aspectFill"
  action="https://example.com/upload"
  :success-status="[200, 201]"
/>
```

```ts
const fileList = ref<UploadFile[]>([
  {
    url: 'https://wot-ui.cn/assets/panda.jpg'
  }
])
```

### 上传视频

`accept="video"` 用于选择视频。App 在 `compressed` 为 `true` 时会调用平台视频压缩接口，Web 不承诺压缩。

```html
<wd-upload
  v-model:file-list="fileList"
  accept="video"
  multiple
  :max-duration="60"
  :camera="'back'"
  :compressed="true"
  :action="action"
/>
```

### 上传媒体与文件

`media` 表示图片和视频组合，当前仅保留微信小程序支持。普通文件和全部类型在 H5、微信小程序和 App 分支中使用各端原生文件选择接口，实际可选范围由目标端能力决定。

```html
<wd-upload accept="media" multiple :action="action" />
<wd-upload accept="file" multiple :action="action" />
<wd-upload accept="all" multiple :action="action" />
```

## 组件状态

### 上传状态钩子

通过 `progress`、`success` 和 `fail` 展示上传反馈。上传失败的文件遮罩可再次点击重试。

```html
<wd-upload
  v-model:file-list="fileList"
  :action="action"
  @progress="handleProgress"
  @success="handleSuccess"
  @fail="handleFail"
/>
```

```ts
function handleProgress({ response }) {
  console.log(response.progress)
}

function handleSuccess({ file, fileList }) {
  console.log(file, fileList)
}

function handleFail({ error, file }) {
  console.log(error, file)
}
```

### 禁用

```html
<wd-upload v-model:file-list="fileList" disabled :action="action" />
```

禁用时不能选择、移除、失败重试或手动提交文件，已存在的图片、视频和文件仍可直接预览；开启 `reupload` 后，点击已有文件触发的替换选择同样会被阻止。

### 手动触发上传

关闭自动上传后，通过实例的 `submit()` 开始上传。

```html
<wd-upload
  ref="uploadRef"
  v-model:file-list="fileList"
  :auto-upload="false"
  :action="action"
/>
<wd-button text="开始上传" @click="uploadRef?.submit()" />
```

```ts
const uploadRef = ref<UploadInstance>()
```

## 组件变体

### 最大上传数限制

`limit` 限制文件总数量。`show-limit-num` 控制默认上传入口是否展示当前数量。

```html
<wd-upload v-model:file-list="fileList" :limit="3" :show-limit-num="true" :action="action" />
```

### 覆盖上传

开启 `reupload` 后，点击已有文件会重新选择并替换该项。

```html
<wd-upload v-model:file-list="fileList" reupload accept="image" :action="action" />
```

### 多选

```html
<wd-upload v-model:file-list="fileList" multiple :action="action" />
```

## 组件样式

### 自定义唤起样式

默认插槽会替换内置上传入口。

```html
<wd-upload v-model:file-list="fileList" :limit="5" :action="action">
  <wd-button text="选择文件" />
</wd-upload>
```

### 自定义预览样式

`preview-cover` 插槽覆盖在预览项上方，提供 `{ file, index }`。

```html
<wd-upload v-model:file-list="fileList" accept="image" :action="action">
  <template #preview-cover="{ file, index }">
    <text class="preview-cover">{{ file.name || `文件${index}` }}</text>
  </template>
</wd-upload>
```

## 特殊样式

### 上传前置处理

`before-upload` 在选择结果返回后、生成上传任务前执行。

```html
<wd-upload v-model:file-list="fileList" :action="action" :before-upload="beforeUpload" />
```

```ts
async function beforeUpload({ files, fileList }) {
  return await confirmUpload(files, fileList)
}
```

返回 `false` 或解析为 `false` 时停止上传。

### 选择文件前置处理

`before-choose` 在打开平台选择器前执行。

```html
<wd-upload v-model:file-list="fileList" :action="action" :before-choose="beforeChoose" />
```

```ts
const beforeChoose = async ({ fileList }) => fileList.length < 5
```

### 移除前置处理

`before-remove` 在移除文件前执行。

```html
<wd-upload v-model:file-list="fileList" :action="action" :before-remove="beforeRemove" />
```

```ts
function confirmRemove(file) {
  return new Promise<boolean>((resolve) => {
    uni.showModal({
      title: `移除 ${file.name || '该文件'}？`,
      content: '',
      success: ({ confirm }) => resolve(confirm),
      fail: () => resolve(false)
    })
  })
}

const beforeRemove = ({ file }) => confirmRemove(file)
```

### 预览前置处理

`before-preview` 在图片、视频或文件进入预览前执行。

```html
<wd-upload v-model:file-list="fileList" :action="action" :before-preview="beforePreview" />
```

```ts
const beforePreview = async ({ file, index, imgList, fileList }) => true
```

### 自定义上传方法

`upload-method` 可完全接管上传请求。需要自行调用 `onSuccess`、`onError` 和 `onProgress`，返回带 `abort()` 的任务时实例的 `abort()` 可取消进行中的上传。

```ts
const customUpload: UploadMethod = (file, formData, options) => {
  const task = uni.uploadFile({
    url: options.action,
    name: options.name,
    filePath: file.url,
    header: options.header,
    formData,
    success: (response) => options.onSuccess(response, file, formData),
    fail: (error) => options.onError(error, file, formData)
  })
  task.onProgressUpdate?.((response) => options.onProgress(response, file))
  return task
}
```

### 根据扩展名过滤

`extension` 中的每项不能为空字符串。H5 会把扩展名交给原生选择器，各平台还会对选择结果再次过滤。

```html
<wd-upload v-model:file-list="fileList" :extension="['.jpg', '.png']" :action="action" />
```

## 业务能力

### 动态构建表单数据

`build-form-data` 可在真正上传前根据当前文件生成签名字段，适用于 OSS、COS、OBS 等对象存储。

```html
<wd-upload
  v-model:file-list="fileList"
  :action="host"
  :form-data="{ dir: 'avatar' }"
  :build-form-data="buildFormData"
/>
```

```ts
const buildFormData: UploadBuildFormData = async ({ file, formData }) => ({
  ...formData,
  key: `avatar/${file.name || 'image'}`,
  policy: await requestPolicy(),
  signature: await requestSignature()
})
```

## Upload Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| file-list / v-model:file-list | 上传文件列表 | `UploadFile[]` | `[]` |
| action | 上传地址 | `string` | `''` |
| header | 上传请求头 | `Record<string, any>` | `{}` |
| multiple | 是否支持多选 | `boolean` | `false` |
| disabled | 是否禁用选择、移除、失败重试和手动提交；不影响已有文件的普通预览 | `boolean` | `false` |
| limit | 最大文件数量 | `number` | - |
| show-limit-num | 是否显示当前数量 | `boolean` | `true` |
| max-size | 文件大小上限，单位为 byte | `number` | `Number.MAX_VALUE` |
| source-type | 图片来源；用于图片选择，并透传到视频/媒体选择参数 | `UploadSourceType[]` | `['album', 'camera']` |
| size-type | 图片尺寸；用于图片选择，并透传到视频/媒体选择参数 | `UploadSizeType[]` | `['original', 'compressed']` |
| name | 上传字段名 | `string` | `file` |
| form-data | 附加表单数据 | `Record<string, any>` | `{}` |
| on-preview-fail | 预览失败回调 | `UploadOnPreviewFail` | - |
| before-upload | 上传前置钩子 | `UploadBeforeUpload` | - |
| before-choose | 选择文件前置钩子 | `UploadBeforeChoose` | - |
| before-remove | 移除文件前置钩子 | `UploadBeforeRemove` | - |
| before-preview | 预览前置钩子 | `UploadBeforePreview` | - |
| build-form-data | 动态构建上传表单数据 | `UploadBuildFormData` | - |
| loading-type | 加载图标类型 | `LoadingType` | `circular` |
| loading-color | 加载图标颜色 | `string` | `#ffffff` |
| loading-size | 加载图标尺寸 | `string` | `24px` |
| accept | 接受的文件类型 | `image \| video \| media \| all \| file` | `image` |
| status-key | 文件状态字段名 | `string` | `status` |
| compressed | `accept="video"` 时，App 是否显式压缩所选视频 | `boolean` | `true` |
| max-duration | `accept="video"` 或 `"media"` 时的最长拍摄时长，单位为秒 | `number` | `60` |
| camera | `accept="video"` 或 `"media"` 时使用前置或后置相机 | `front \| back` | `back` |
| image-mode | 图片预览模式 | `ImageMode` | `aspectFit` |
| success-status | 上传成功状态码 | `number \| number[]` | `200` |
| custom-evoke-class | 上传入口外部样式类 | `string` | `''` |
| custom-preview-class | 预览项外部样式类 | `string` | `''` |
| auto-upload | 选择后是否自动上传 | `boolean` | `true` |
| reupload | 点击已上传文件时是否重新选择 | `boolean` | `false` |
| upload-method | 自定义上传方法 | `UploadMethod` | - |
| extension | 文件扩展名过滤 | `string[]` | - |
| custom-class | 根节点外部样式类 | `string` | `''` |
| custom-style | 根节点自定义样式 | `string` | `''` |

## accept 的合法值

| 值 | 说明 | 源码支持范围 |
| --- | --- | --- |
| `image` | 图片 | H5、微信小程序、App |
| `video` | 视频 | H5、微信小程序、App |
| `media` | 图片和视频 | 微信小程序 |
| `file` | 普通文件 | H5、微信小程序、App 原生文件选择分支 |
| `all` | 全部类型文件 | H5、微信小程序、App 原生文件选择分支 |

平台原生选择器、权限和隐私授权仍以目标端能力为准。微信小程序使用相关隐私接口前，调用方需要完成对应隐私配置或授权流程。

## file 数据结构

| 键名 | 说明 | 类型 |
| --- | --- | --- |
| uid | 当前实例内的唯一标识 | `number` |
| url | 本地文件地址或待预览地址 | `string` |
| name | 文件名 | `string` |
| thumb | 视频缩略图地址 | `string` |
| status | 上传状态 | `pending \| loading \| success \| fail` |
| size | 文件大小，单位为 byte | `number` |
| percent | 上传进度 | `number` |
| response | 后端返回内容 | `string \| Record<string, any>` |
| type | 识别出的文件类型 | `image \| video \| file` |

## Upload Events

| 事件名称 | 说明 | 参数 |
| --- | --- | --- |
| change | 上传成功或文件移除后触发，携带当时的文件列表快照 | `{ fileList }` |
| success | 上传成功时触发 | `{ file, fileList, formData }` |
| fail | 上传失败、移除钩子失败或预览钩子失败时触发 | `{ error, file, formData }` |
| progress | 上传进度变化时触发 | `{ response, file }` |
| oversize | 文件超过 `max-size` 时触发 | `{ file }` |
| chooseerror | 平台选择失败或选择前置流程抛错时触发 | `{ error }` |
| remove | 文件移除后触发 | `{ file }` |
| update:fileList | 回写文件列表 | `UploadFileItem[]` |

## Upload Methods

| 方法名称 | 说明 | 参数 |
| --- | --- | --- |
| submit | 提交列表中处于 `pending` 状态的文件 | - |
| abort | 取消指定任务；不传任务时取消当前实例的全部任务 | `task?: UploadTask` |

## Upload Slots

| 名称 | 说明 | 参数 |
| --- | --- | --- |
| default | 自定义上传入口 | - |
| preview-cover | 自定义预览覆盖内容 | `{ file, index }` |
