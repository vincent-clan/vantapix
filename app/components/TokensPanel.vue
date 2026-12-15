<script setup lang="ts">
import type { TokenView } from "~~/shared/types";

const { t, locale } = useI18n();
const props = defineProps<{
  tokens: TokenView[];
  freshToken: string;
  origin: string;
  maxFileBytes?: number;
  maxBatchBytes?: number;
  maxFilesPerUpload?: number;
}>();
const emit = defineEmits<{
  create: [name: string];
  revoke: [token: TokenView];
  copy: [text: string];
  clearFresh: [];
}>();

const newName = ref("");

function create() {
  const value = newName.value.trim();
  if (!value) return;
  emit("create", value);
  newName.value = "";
}

const example = computed(
  () => `curl -X POST ${props.origin}/api/images/upload \\
  -H "Authorization: Bearer vtp_your_token" \\
  -F "files[]=@photo.jpg" \\
  -F "albumId=optional_album_id"`,
);
</script>

<template>
  <section class="console-content" aria-labelledby="tokens-title">
    <div class="console-section-head">
      <div>
        <h2 id="tokens-title">{{ t("API 令牌") }}</h2>
        <p>
          {{ t("给脚本、CI 或截图工具使用。令牌只显示一次，服务端只保存哈希。") }}
        </p>
      </div>
    </div>

    <form class="token-create" @submit.prevent="create">
      <input
        v-model="newName"
        class="c-input"
        maxlength="48"
        :placeholder="t('例如：blog-deploy')"
        :aria-label="t('令牌名称')"
      />
      <button class="c-btn c-btn--primary" type="submit">
        {{ t("创建令牌") }}
      </button>
    </form>

    <div v-if="freshToken" class="token-secret" role="status">
      <strong>{{ t("新令牌，只显示这一次") }}</strong>
      <code>{{ freshToken }}</code>
      <div class="token-secret__row">
        <button
          class="c-btn c-btn--sm c-btn--primary"
          type="button"
          @click="emit('copy', freshToken)"
        >
          {{ t("复制令牌") }}
        </button>
        <button
          class="c-btn c-btn--sm"
          type="button"
          @click="emit('clearFresh')"
        >
          {{ t("我已保存") }}
        </button>
      </div>
    </div>

    <div v-if="tokens.length" class="token-list">
      <div v-for="token in tokens" :key="token.id" class="token-row">
        <strong>{{ token.name }}</strong>
        <span>{{ token.prefix }}…</span>
        <span>{{
          token.lastUsedAt
            ? t("最近使用 {date}", {
                date: formatDate(token.lastUsedAt, locale),
              })
            : t("创建于 {date}", {
                date: formatDate(token.createdAt, locale),
              })
        }}</span>
        <button
          class="c-btn c-btn--sm c-btn--danger"
          type="button"
          @click="emit('revoke', token)"
        >
          {{ t("撤销") }}
        </button>
      </div>
    </div>
    <div v-else class="console-empty">
      <h3>{{ t("还没有 API 令牌") }}</h3>
      <p>
        {{ t("创建一个令牌，然后用 Bearer 请求头上传。撤销后，使用它的脚本立即失效。") }}
      </p>
    </div>

    <div class="token-help">
      <h3>{{ t("从命令行上传") }}</h3>
      <pre>{{ example }}</pre>
      <p>
        {{
          t(
            "响应里包含 url、thumbUrl、尺寸和大小。单张 {single}，单次 {batch}，最多 {max} 张。",
            {
              single: formatBytes(maxFileBytes || 0),
              batch: formatBytes(maxBatchBytes || 0),
              max: maxFilesPerUpload || 20,
            },
          )
        }}
      </p>
      <p>
        {{ t("也支持网页会话：普通浏览器登录后，表单字段名用 files 或 files[] 均可。") }}
      </p>
    </div>
  </section>
</template>
