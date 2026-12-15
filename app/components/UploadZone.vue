<script setup lang="ts">
const { t } = useI18n();
const props = withDefaults(
  defineProps<{
    busy?: boolean;
    progress?: number;
    albumName?: string;
    count?: number;
    maxFileBytes?: number;
    maxBatchBytes?: number;
    maxFilesPerUpload?: number;
    accept?: string;
  }>(),
  {
    busy: false,
    progress: 0,
    albumName: "",
    count: 0,
    maxFileBytes: 25 * 1024 * 1024,
    maxBatchBytes: 100 * 1024 * 1024,
    maxFilesPerUpload: 20,
    accept: "image/*",
  },
);
const emit = defineEmits<{ files: [File[]] }>();

const input = ref<HTMLInputElement | null>(null);
const dragging = ref(false);

function openPicker() {
  if (props.busy) return;
  input.value?.click();
}

function take(list: FileList | File[] | null) {
  if (!list || props.busy) return;
  const files = Array.from(list).filter((file) =>
    file.type.startsWith("image/"),
  );
  if (files.length) emit("files", files);
}

function onChange(event: Event) {
  const target = event.target as HTMLInputElement;
  take(target.files);
  target.value = "";
}

function onDrop(event: DragEvent) {
  dragging.value = false;
  take(event.dataTransfer?.files ?? null);
}
</script>

<template>
  <div
    class="upload-zone"
    :class="{ 'is-drag': dragging, 'is-busy': busy }"
    role="button"
    tabindex="0"
    :aria-label="t('选择或拖入图片上传')"
    @click="openPicker"
    @keydown.enter.prevent="openPicker"
    @keydown.space.prevent="openPicker"
    @dragenter.prevent="dragging = true"
    @dragover.prevent="dragging = true"
    @dragleave.prevent="dragging = false"
    @drop.prevent="onDrop"
  >
    <span class="upload-zone__icon" aria-hidden="true">
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.6"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <path d="M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5" />
        <path
          d="M4 15.5v2.2A2.3 2.3 0 0 0 6.3 20h11.4a2.3 2.3 0 0 0 2.3-2.3v-2.2"
        />
      </svg>
    </span>
    <strong>{{ busy ? t("正在写入磁盘…") : t("拖入图片，或点击选择") }}</strong>
    <span>{{ t("粘贴截图也可以。上传后自动生成缩略图与直链。") }}</span>
    <code>{{
      t("{album} · 单张 {single} · 单次 {batch} · 最多 {max} 张", {
        album: albumName || t("全部图片"),
        single: formatBytes(maxFileBytes),
        batch: formatBytes(maxBatchBytes),
        max: maxFilesPerUpload,
      })
    }}</code>

    <div v-if="busy" class="upload-progress" aria-live="polite">
      <div class="upload-progress__line">
        <i :style="{ '--p': `${progress}%` }" />
      </div>
      <div class="upload-progress__meta">
        <span>{{ t("{count} 个文件", { count }) }}</span>
        <span>{{ progress }}%</span>
      </div>
    </div>

    <input
      ref="input"
      type="file"
      :accept="accept"
      multiple
      tabindex="-1"
      aria-hidden="true"
      @click.stop
      @change="onChange"
    />
  </div>
</template>
