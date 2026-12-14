<script setup lang="ts">
import type {
  ConsoleView,
  ImageView,
  StatsView,
  UserRole,
} from "~~/shared/types";

const props = defineProps<{
  stats: StatsView;
  images: ImageView[];
  siteName: string;
  displayName: string;
  role: UserRole;
}>();
const emit = defineEmits<{
  navigate: [view: ConsoleView];
  open: [image: ImageView];
}>();

const quotaPercent = computed(() => {
  if (props.stats.quotaBytes === null || props.stats.quotaBytes <= 0)
    return null;
  return Math.min(
    100,
    Math.round((props.stats.bytes / props.stats.quotaBytes) * 100),
  );
});

const cards = computed(() => [
  {
    label: "图片",
    value: String(props.stats.images),
    note: "当前可见的图片",
    view: "library" as ConsoleView,
  },
  {
    label: "相册",
    value: String(props.stats.albums),
    note: "分组归档",
    view: "albums" as ConsoleView,
  },
  props.role === "admin"
    ? {
        label: "用户",
        value: String(props.stats.users),
        note: "账号总数",
        view: "users" as ConsoleView,
      }
    : {
        label: "令牌",
        value: String(props.stats.tokens),
        note: "API 访问",
        view: "tokens" as ConsoleView,
      },
  {
    label: "已用空间",
    value: formatBytes(props.stats.bytes),
    note: "原图与缩略图",
    view:
      props.role === "admin"
        ? ("storage" as ConsoleView)
        : ("library" as ConsoleView),
  },
]);
</script>

<template>
  <section class="console-content" aria-labelledby="dashboard-title">
    <div class="console-section-head">
      <div>
        <h2 id="dashboard-title">概览</h2>
        <p>
          {{ displayName }}，这是
          {{ siteName }} 的当前状态。上传、整理和权限都在左侧菜单里。
        </p>
      </div>
      <div class="page-actions">
        <button
          class="c-btn c-btn--primary"
          type="button"
          @click="emit('navigate', 'library')"
        >
          上传图片
        </button>
        <button
          v-if="role === 'admin'"
          class="c-btn"
          type="button"
          @click="emit('navigate', 'settings')"
        >
          系统设置
        </button>
      </div>
    </div>

    <div class="dash-stats">
      <button
        v-for="card in cards"
        :key="card.label"
        class="dash-stat"
        type="button"
        @click="emit('navigate', card.view)"
      >
        <span class="dash-stat__label">{{ card.label }}</span>
        <strong>{{ card.value }}</strong>
        <span class="dash-stat__note">{{ card.note }}</span>
      </button>
    </div>

    <div class="dash-grid">
      <section class="dash-block">
        <header class="dash-block__head">
          <h3>最近上传</h3>
          <button
            class="link-button"
            type="button"
            @click="emit('navigate', 'library')"
          >
            全部图片 →
          </button>
        </header>
        <div v-if="images.length" class="dash-thumbs">
          <button
            v-for="image in images.slice(0, 4)"
            :key="image.id"
            class="dash-thumb"
            type="button"
            @click="emit('open', image)"
          >
            <img :src="image.thumbUrl" :alt="image.name" loading="lazy" />
            <span>{{ image.name }}</span>
          </button>
        </div>
        <div v-else class="console-empty console-empty--inline">
          <h3>还没有图片</h3>
          <p>把原图拖进图库，缩略图和直链会一起准备好。</p>
        </div>
      </section>

      <aside class="dash-block dash-block--side">
        <h3>存储</h3>
        <p class="dash-muted">{{ formatBytes(stats.bytes) }} 已写入磁盘</p>
        <div v-if="quotaPercent !== null" class="dash-quota">
          <div class="dash-quota__bar">
            <i :style="{ width: `${quotaPercent}%` }" />
          </div>
          <span
            >{{ quotaPercent }}% · 上限
            {{ formatBytes(stats.quotaBytes || 0) }}</span
          >
        </div>
        <div v-else class="dash-quota dash-quota--open">
          <span>没有设置账号配额</span>
        </div>
        <dl class="dash-facts">
          <div>
            <dt>图片</dt>
            <dd>{{ stats.images }}</dd>
          </div>
          <div>
            <dt>相册</dt>
            <dd>{{ stats.albums }}</dd>
          </div>
          <div>
            <dt>令牌</dt>
            <dd>{{ stats.tokens }}</dd>
          </div>
          <div v-if="role === 'admin'">
            <dt>存储策略</dt>
            <dd>{{ stats.strategies }}</dd>
          </div>
        </dl>
        <div class="dash-links">
          <button type="button" @click="emit('navigate', 'tokens')">
            API 令牌 →
          </button>
          <button type="button" @click="emit('navigate', 'about')">
            关于与开发者 →
          </button>
        </div>
      </aside>
    </div>
  </section>
</template>
