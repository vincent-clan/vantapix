<script setup lang="ts">
import type { AlbumView, ImageView } from '~~/shared/types'

const props = defineProps<{
  image: ImageView | null
  albums: AlbumView[]
}>()
const emit = defineEmits<{
  close: []
  update: [patch: { name?: string; albumId?: string | null }]
  delete: []
  copy: [text: string]
}>()

const name = ref('')
const albumId = ref('none')
const alt = computed(() => name.value.replace(/["<>]/g, '').trim() || 'image')

watch(
  () => props.image,
  (image) => {
    name.value = image?.name ?? ''
    albumId.value = image?.albumId ?? 'none'
  },
  { immediate: true },
)

const links = computed(() => {
  const image = props.image
  if (!image) return []
  return [
    { label: '直链', value: image.url },
    { label: 'Markdown', value: `![${alt.value}](${image.url})` },
    { label: 'HTML', value: `<img src="${image.url}" alt="${alt.value}">` },
    { label: 'BBCode', value: `[img]${image.url}[/img]` },
    { label: '缩略图', value: image.thumbUrl },
  ]
})

function saveName() {
  if (!props.image) return
  const value = name.value.trim()
  if (!value || value === props.image.name) {
    name.value = props.image.name
    return
  }
  emit('update', { name: value })
}

function changeAlbum(event: Event) {
  const value = (event.target as HTMLSelectElement).value
  albumId.value = value
  emit('update', { albumId: value === 'none' ? null : value })
}

function onKey(event: KeyboardEvent) {
  if (event.key === 'Escape') emit('close')
}

onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
</script>

<template>
  <template v-if="image">
    <div class="drawer-backdrop" @click="emit('close')" />
    <aside class="drawer" role="dialog" aria-modal="false" aria-labelledby="drawer-title">
      <header class="drawer__head">
        <h2 id="drawer-title">{{ image.name }}</h2>
        <button class="c-btn c-btn--ghost c-btn--sm" type="button" aria-label="关闭详情" @click="emit('close')">✕</button>
      </header>

      <div class="drawer__scroll">
        <div class="drawer__preview">
          <img :src="image.url" :alt="image.name" :width="image.width" :height="image.height">
        </div>

        <dl class="drawer__facts">
          <div><dt>尺寸</dt><dd>{{ image.width }} × {{ image.height }}</dd></div>
          <div><dt>大小</dt><dd>{{ formatBytes(image.size) }}</dd></div>
          <div><dt>格式</dt><dd>{{ image.mime.replace('image/', '').toUpperCase() }}</dd></div>
          <div v-if="image.ownerName"><dt>上传者</dt><dd>{{ image.ownerName }}</dd></div>
          <div v-if="image.storageName"><dt>存储</dt><dd>{{ image.storageName }}</dd></div>
          <div><dt>上传</dt><dd>{{ formatDate(image.createdAt) }}</dd></div>
        </dl>

        <div class="drawer__group">
          <label class="c-field">
            <span class="c-label">文件名</span>
            <input v-model="name" class="c-input" maxlength="120" @blur="saveName" @keydown.enter.prevent="($event.target as HTMLInputElement).blur()">
          </label>
          <label class="c-field">
            <span class="c-label">相册</span>
            <select class="c-select" :value="albumId" @change="changeAlbum">
              <option value="none">未分类</option>
              <option v-for="album in albums" :key="album.id" :value="album.id">{{ album.name }}</option>
            </select>
          </label>
        </div>

        <div class="drawer__group">
          <h3>链接</h3>
          <div v-for="link in links" :key="link.label" class="link-row">
            <code>{{ link.value }}</code>
            <button class="c-btn c-btn--sm" type="button" @click="emit('copy', link.value)">复制</button>
          </div>
        </div>

        <div class="drawer__group">
          <h3>打开</h3>
          <a class="c-btn c-btn--sm" :href="image.url" target="_blank" rel="noreferrer">新标签打开原图 ↗</a>
        </div>
      </div>

      <footer class="drawer__foot">
        <button class="c-btn c-btn--danger" type="button" @click="emit('delete')">删除图片</button>
        <button class="c-btn" type="button" @click="emit('close')">完成</button>
      </footer>
    </aside>
  </template>
</template>
