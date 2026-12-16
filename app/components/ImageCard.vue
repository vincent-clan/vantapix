<script setup lang="ts">
import type { ImageView } from "../../shared/types";

const { t } = useI18n();
const props = defineProps<{ image: ImageView; selected: boolean }>();
const emit = defineEmits<{ open: []; toggle: []; copy: [text: string] }>();

const sizeLabel = computed(() => formatBytes(props.image.size));
</script>

<template>
  <article class="image-card" :class="{ 'is-selected': selected }">
    <button
      class="image-card__media"
      type="button"
      :aria-label="t('打开 {name}', { name: image.name })"
      @click="emit('open')"
    >
      <img
        :src="image.thumbUrl"
        :alt="image.name"
        :width="image.width"
        :height="image.height"
        loading="lazy"
        decoding="async"
      />
    </button>

    <button
      class="image-card__check"
      type="button"
      :aria-pressed="selected"
      :aria-label="
        selected
          ? t('取消选择 {name}', { name: image.name })
          : t('选择 {name}', { name: image.name })
      "
      @click.stop="emit('toggle')"
    >
      <svg
        v-if="selected"
        class="c-icon"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <path d="m3.5 8.5 3 3 6-6" />
      </svg>
    </button>

    <button
      class="image-card__copy"
      type="button"
      :aria-label="t('复制直链')"
      @click.stop="emit('copy', image.url)"
    >
      <svg
        class="c-icon"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        stroke-width="1.4"
      >
        <rect x="5.5" y="5.5" width="8" height="8" rx="1.5" />
        <path d="M3 10.5V3.5A1.5 1.5 0 0 1 4.5 2h6" />
      </svg>
      {{ t("直链") }}
    </button>

    <div class="image-card__bar">
      <span class="image-card__name">{{ image.name }}</span>
      <span class="image-card__meta">{{ sizeLabel }}</span>
    </div>
  </article>
</template>
