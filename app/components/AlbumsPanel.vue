<script setup lang="ts">
import type { AlbumView } from "~~/shared/types";

const { t } = useI18n();
defineProps<{ albums: AlbumView[] }>();
const emit = defineEmits<{
  create: [name: string];
  rename: [id: string, name: string];
  delete: [album: AlbumView];
  open: [id: string];
}>();

const newName = ref("");
const editingId = ref("");
const editName = ref("");

function create() {
  const value = newName.value.trim();
  if (!value) return;
  emit("create", value);
  newName.value = "";
}

function startRename(album: AlbumView) {
  editingId.value = album.id;
  editName.value = album.name;
}

function saveRename() {
  const value = editName.value.trim();
  if (!value || !editingId.value) return;
  emit("rename", editingId.value, value);
  editingId.value = "";
}
</script>

<template>
  <section class="console-content" aria-labelledby="albums-title">
    <div class="console-section-head">
      <div>
        <h2 id="albums-title">{{ t("相册") }}</h2>
        <p>{{ t("按项目、客户或地点分开存放。删除相册不会删除图片。") }}</p>
      </div>
    </div>

    <form class="album-create" @submit.prevent="create">
      <input
        v-model="newName"
        class="c-input"
        maxlength="48"
        :placeholder="t('新相册名称')"
        :aria-label="t('新相册名称')"
      />
      <button class="c-btn c-btn--primary" type="submit">
        {{ t("创建相册") }}
      </button>
    </form>

    <div v-if="albums.length" class="album-grid">
      <article v-for="album in albums" :key="album.id" class="album-card">
        <div class="album-card__top">
          <span class="album-card__icon" aria-hidden="true">
            <svg
              class="c-icon"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              stroke-width="1.4"
            >
              <path d="M2 4.5h5l1.5 2h5.5v7H2z" />
              <path d="M2 4.5V3h4l1 1.5" />
            </svg>
          </span>
          <template v-if="editingId === album.id">
            <input
              v-model="editName"
              class="c-input"
              maxlength="48"
              :aria-label="t('相册名称')"
              @keydown.enter.prevent="saveRename"
              @keydown.escape="editingId = ''"
            />
          </template>
          <template v-else>
            <h3>{{ album.name }}</h3>
          </template>
        </div>
        <p>{{ t("{count} 张图片", { count: album.count }) }}</p>
        <div class="album-card__actions">
          <template v-if="editingId === album.id">
            <button
              class="c-btn c-btn--sm c-btn--primary"
              type="button"
              @click="saveRename"
            >
              {{ t("保存") }}
            </button>
            <button
              class="c-btn c-btn--sm"
              type="button"
              @click="editingId = ''"
            >
              {{ t("取消") }}
            </button>
          </template>
          <template v-else>
            <button
              class="c-btn c-btn--sm"
              type="button"
              @click="emit('open', album.id)"
            >
              {{ t("查看图片") }}
            </button>
            <button
              class="c-btn c-btn--sm"
              type="button"
              @click="startRename(album)"
            >
              {{ t("重命名") }}
            </button>
            <button
              class="c-btn c-btn--sm c-btn--danger"
              type="button"
              @click="emit('delete', album)"
            >
              {{ t("删除") }}
            </button>
          </template>
        </div>
      </article>
    </div>

    <div v-else class="console-empty">
      <h3>{{ t("还没有相册") }}</h3>
      <p>{{ t("先建一个相册，再把图片拖进控制台；上传时选中的相册会直接归档。") }}</p>
    </div>
  </section>
</template>
