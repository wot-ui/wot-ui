---
demoUrl: /x/demo/index.html#/pages/upload/index
---

# Upload

An upload component for images, videos, and files. After files are selected, upload starts automatically by default. Use `upload-method` to take over platform upload requests or set `:auto-upload="false"` to submit manually.

## Component Types

### Basic Usage

Manage the file list through `v-model:file-list` and set the upload URL through `action`.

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

### Upload Video

Use `accept="video"` to select videos. On App, `compressed` set to `true` calls the platform video compression API. Web does not guarantee compression.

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

### Upload Media and Files

`media` represents a combination of images and videos and is currently supported only in WeChat Mini Program. Ordinary files and all file types use each platform's native file selector in the H5, WeChat Mini Program, and App branches. The target platform determines the actual selectable range.

```html
<wd-upload accept="media" multiple :action="action" />
<wd-upload accept="file" multiple :action="action" />
<wd-upload accept="all" multiple :action="action" />
```

## Component States

### Upload Status Hooks

Use `progress`, `success`, and `fail` to display upload feedback. A failed file overlay can be clicked again to retry.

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

### Disabled

```html
<wd-upload v-model:file-list="fileList" disabled :action="action" />
```

When disabled, files cannot be selected, removed, retried after failure, or submitted manually. Existing images, videos, and files can still be previewed normally. When `reupload` is enabled, clicking an existing file is also blocked from opening a replacement selector.

### Manual Trigger Upload

After automatic upload is disabled, call the instance method `submit()` to start uploading.

```html
<wd-upload
  ref="uploadRef"
  v-model:file-list="fileList"
  :auto-upload="false"
  :action="action"
/>
<wd-button text="Start upload" @click="uploadRef?.submit()" />
```

```ts
const uploadRef = ref<UploadInstance>()
```

## Component Variants

### Maximum Upload Limit

`limit` limits the total number of files. `show-limit-num` controls whether the default upload entry displays the current count.

```html
<wd-upload v-model:file-list="fileList" :limit="3" :show-limit-num="true" :action="action" />
```

### Overwrite Upload

When `reupload` is enabled, clicking an existing file opens the selector and replaces that item.

```html
<wd-upload v-model:file-list="fileList" reupload accept="image" :action="action" />
```

### Multiple Selection

```html
<wd-upload v-model:file-list="fileList" multiple :action="action" />
```

## Component Styles

### Custom Evoke Style

The default slot replaces the built-in upload entry.

```html
<wd-upload v-model:file-list="fileList" :limit="5" :action="action">
  <wd-button text="Select file" />
</wd-upload>
```

### Custom Preview Style

The `preview-cover` slot is rendered over a preview item and receives `{ file, index }`.

```html
<wd-upload v-model:file-list="fileList" accept="image" :action="action">
  <template #preview-cover="{ file, index }">
    <text class="preview-cover">{{ file.name || `File ${index}` }}</text>
  </template>
</wd-upload>
```

## Special Styles

### Upload Pre-processing

`before-upload` runs after the selection result is returned and before upload tasks are created.

```html
<wd-upload v-model:file-list="fileList" :action="action" :before-upload="beforeUpload" />
```

```ts
async function beforeUpload({ files, fileList }) {
  return await confirmUpload(files, fileList)
}
```

Upload stops when the hook returns `false` or resolves to `false`.

### Select File Pre-processing

`before-choose` runs before the platform selector opens.

```html
<wd-upload v-model:file-list="fileList" :action="action" :before-choose="beforeChoose" />
```

```ts
const beforeChoose = async ({ fileList }) => fileList.length < 5
```

### Remove Pre-processing

`before-remove` runs before a file is removed.

```html
<wd-upload v-model:file-list="fileList" :action="action" :before-remove="beforeRemove" />
```

```ts
function confirmRemove(file) {
  return new Promise<boolean>((resolve) => {
    uni.showModal({
      title: `Remove ${file.name || 'this file'}?`,
      content: '',
      success: ({ confirm }) => resolve(confirm),
      fail: () => resolve(false)
    })
  })
}

const beforeRemove = ({ file }) => confirmRemove(file)
```

### Preview Pre-processing

`before-preview` runs before an image, video, or file enters preview.

```html
<wd-upload v-model:file-list="fileList" :action="action" :before-preview="beforePreview" />
```

```ts
const beforePreview = async ({ file, index, imgList, fileList }) => true
```

### Custom Upload Method

`upload-method` can take over the upload request completely. You must call `onSuccess`, `onError`, and `onProgress` yourself. When the returned task has an `abort()` method, the instance method `abort()` can cancel the current upload.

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

### Filter by File Extension

Each entry in `extension` must be a non-empty string. H5 passes extensions to the native selector, and each platform also filters the selection result again.

```html
<wd-upload v-model:file-list="fileList" :extension="['.jpg', '.png']" :action="action" />
```

## Business Capabilities

### Dynamically Build Form Data

`build-form-data` can generate signature fields from the current file before the actual upload. It is suitable for object storage services such as OSS, COS, and OBS.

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

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| file-list / v-model:file-list | Upload file list | `UploadFile[]` | `[]` |
| action | Upload URL | `string` | `''` |
| header | Upload request headers | `Record<string, any>` | `{}` |
| multiple | Whether multiple selection is supported | `boolean` | `false` |
| disabled | Whether selection, removal, failed retries, and manual submission are disabled. Normal preview of existing files remains available | `boolean` | `false` |
| limit | Maximum number of files | `number` | - |
| show-limit-num | Whether to show the current count | `boolean` | `true` |
| max-size | Maximum file size in bytes | `number` | `Number.MAX_VALUE` |
| source-type | Image source. Used for image selection and passed through to video or media selection options | `UploadSourceType[]` | `['album', 'camera']` |
| size-type | Image size. Used for image selection and passed through to video or media selection options | `UploadSizeType[]` | `['original', 'compressed']` |
| name | Upload field name | `string` | `file` |
| form-data | Additional form data | `Record<string, any>` | `{}` |
| on-preview-fail | Preview failure callback | `UploadOnPreviewFail` | - |
| before-upload | Upload pre-processing hook | `UploadBeforeUpload` | - |
| before-choose | File selection pre-processing hook | `UploadBeforeChoose` | - |
| before-remove | File removal pre-processing hook | `UploadBeforeRemove` | - |
| before-preview | Preview pre-processing hook | `UploadBeforePreview` | - |
| build-form-data | Dynamically build upload form data | `UploadBuildFormData` | - |
| loading-type | Loading icon type | `LoadingType` | `circular` |
| loading-color | Loading icon color | `string` | `#ffffff` |
| loading-size | Loading icon size | `string` | `24px` |
| accept | Accepted file types | `image \| video \| media \| all \| file` | `image` |
| status-key | File status field name | `string` | `status` |
| compressed | When `accept="video"` is used, whether App explicitly compresses the selected video | `boolean` | `true` |
| max-duration | Maximum recording duration in seconds when `accept` is `video` or `media` | `number` | `60` |
| camera | Front or rear camera when `accept` is `video` or `media` | `front \| back` | `back` |
| image-mode | Image preview mode | `ImageMode` | `aspectFit` |
| success-status | Upload success status code | `number \| number[]` | `200` |
| custom-evoke-class | External style class for the upload entry | `string` | `''` |
| custom-preview-class | External style class for preview items | `string` | `''` |
| auto-upload | Whether to upload automatically after selection | `boolean` | `true` |
| reupload | Whether clicking an uploaded file opens a new selection | `boolean` | `false` |
| upload-method | Custom upload method | `UploadMethod` | - |
| extension | File extension filter | `string[]` | - |
| custom-class | Root node external style class | `string` | `''` |
| custom-style | Root node custom style | `string` | `''` |

## accept Valid Values

| Value | Description | Source Support |
| --- | --- | --- |
| `image` | Images | H5, WeChat Mini Program, App |
| `video` | Videos | H5, WeChat Mini Program, App |
| `media` | Images and videos | WeChat Mini Program |
| `file` | Ordinary files | H5, WeChat Mini Program, and the App native file selector branch |
| `all` | Files of all types | H5, WeChat Mini Program, and the App native file selector branch |

Platform-native selectors, permissions, and privacy authorization still depend on target platform capabilities. Before using relevant privacy APIs in WeChat Mini Program, the caller must complete the required privacy configuration or authorization flow.

## file Data Structure

| Key | Description | Type |
| --- | --- | --- |
| uid | Unique identifier within the current instance | `number` |
| url | Local file URL or URL to preview | `string` |
| name | File name | `string` |
| thumb | Video thumbnail URL | `string` |
| status | Upload status | `pending \| loading \| success \| fail` |
| size | File size in bytes | `number` |
| percent | Upload progress | `number` |
| response | Response returned by the backend | `string \| Record<string, any>` |
| type | Detected file type | `image \| video \| file` |

## Upload Events

| Event Name | Description | Parameters |
| --- | --- | --- |
| change | Emitted after an upload succeeds or a file is removed, with a snapshot of the file list at that time | `{ fileList }` |
| success | Emitted when an upload succeeds | `{ file, fileList, formData }` |
| fail | Emitted when upload fails, or when a remove or preview hook fails | `{ error, file, formData }` |
| progress | Emitted when upload progress changes | `{ response, file }` |
| oversize | Emitted when a file exceeds `max-size` | `{ file }` |
| chooseerror | Emitted when platform selection fails or the selection pre-processing flow throws | `{ error }` |
| remove | Emitted after a file is removed | `{ file }` |
| update:fileList | Writes the file list back | `UploadFileItem[]` |

## Upload Methods

| Method | Description | Parameters |
| --- | --- | --- |
| submit | Submit files that are in the `pending` state | - |
| abort | Cancel a specified task, or all tasks in the current instance when no task is passed | `task?: UploadTask` |

## Upload Slots

| Name | Description | Parameters |
| --- | --- | --- |
| default | Custom upload entry | - |
| preview-cover | Custom preview overlay content | `{ file, index }` |
