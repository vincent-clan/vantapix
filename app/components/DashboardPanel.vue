<script setup lang="ts">
import type {
  ConsoleView,
  ImageView,
  StatsView,
  UserRole,
} from "~~/shared/types";

const { t } = useI18n();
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
    label: t("图片"),
    value: String(props.stats.images),
    note: t("当前可见的图片"),
    view: "library" as ConsoleView,
  },
  {
    label: t("相册"),
    value: String(props.stats.albums),
    note: t("分组归档"),
    view: "albums" as ConsoleView,
  },
  props.role === "admin"
    ? {
        label: t("用户"),
        value: String(props.stats.users),
        note: t("账号总数"),
        view: "users" as ConsoleView,
      }
    : {
        label: t("令牌"),
        value: String(props.stats.tokens),
        note: t("API 访问"),
        view: "tokens" as ConsoleView,
      },
  {
    label: t("已用空间"),
    value: formatBytes(props.stats.bytes),
    note: t("原图与缩略图"),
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
        <h2 id="dashboard-title">{{ t("概览") }}</h2>
        <p>
          {{
            t(
              "{name}，这是 {site} 的当前状态。上传、整理和权限都在左侧菜单里。",
              { name: displayName, site: siteName },
            )
          }}
        </p>
      </div>
      <div class="page-actions">
        <button
          class="c-btn c-btn--primary"
          type="button"
          @click="emit('navigate', 'library')"
        >
          {{ t("上传图片") }}
        </button>
        <button
          v-if="role === 'admin'"
          class="c-btn"
          type="button"
          @click="emit('navigate', 'settings')"
        >
          {{ t("系统设置") }}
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
          <h3>{{ t("最近上传") }}</h3>
          <button
            class="link-button"
            type="button"
            @click="emit('navigate', 'library')"
          >
            {{ t("全部图片") }} →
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
          <h3>{{ t("还没有图片") }}</h3>
          <p>{{ t("把原图拖进图库，缩略图和直链会一起准备好。") }}</p>
        </div>
      </section>

      <aside class="dash-block dash-block--side">
        <h3>{{ t("存储") }}</h3>
        <p class="dash-muted">
          {{ t("{size} 已写入磁盘", { size: formatBytes(stats.bytes) }) }}
        </p>
        <div v-if="quotaPercent !== null" class="dash-quota">
          <div class="dash-quota__bar">
            <i :style="{ width: `${quotaPercent}%` }" />
          </div>
          <span
            >{{ quotaPercent }}% ·
            {{ t("上限 {size}", { size: formatBytes(stats.quotaBytes || 0) }) }}</span
          >
        </div>
        <div v-else class="dash-quota dash-quota--open">
          <span>{{ t("没有设置账号配额") }}</span>
        </div>
        <dl class="dash-facts">
          <div>
            <dt>{{ t("图片") }}</dt>
            <dd>{{ stats.images }}</dd>
          </div>
          <div>
            <dt>{{ t("相册") }}</dt>
            <dd>{{ stats.albums }}</dd>
          </div>
          <div>
            <dt>{{ t("令牌") }}</dt>
            <dd>{{ stats.tokens }}</dd>
          </div>
          <div v-if="role === 'admin'">
            <dt>{{ t("存储策略") }}</dt>
            <dd>{{ stats.strategies }}</dd>
          </div>
        </dl>
        <div class="dash-links">
          <button type="button" @click="emit('navigate', 'tokens')">
            {{ t("API 令牌") }} →
          </button>
          <button type="button" @click="emit('navigate', 'about')">
            {{ t("关于") }} →
          </button>
        </div>
      </aside>
    </div>
  </section>
</template>
