<script setup lang="ts">
import type { ToastItem } from "~~/shared/types";

const { t } = useI18n();
defineProps<{ items: ToastItem[] }>();
defineEmits<{ dismiss: [id: number] }>();
</script>

<template>
  <div class="c-toast-stack" aria-live="polite" aria-atomic="false">
    <div
      v-for="toast in items"
      :key="toast.id"
      class="c-toast"
      :class="{ 'c-toast--error': toast.tone === 'error' }"
    >
      <span class="c-toast__dot" aria-hidden="true" />
      <span>{{ toast.text }}</span>
      <button
        type="button"
        :aria-label="t('关闭提示')"
        @click="$emit('dismiss', toast.id)"
      >
        ×
      </button>
    </div>
  </div>
</template>
