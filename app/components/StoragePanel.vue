<script setup lang="ts">
import type { StorageMode, StorageStrategyView } from "~~/shared/types";

const { t } = useI18n();
const props = defineProps<{
  strategies: StorageStrategyView[];
  storageMode?: StorageMode;
}>();
const emit = defineEmits<{
  create: [payload: Record<string, unknown>];
  update: [id: string, payload: Record<string, unknown>];
  delete: [strategy: StorageStrategyView];
  setDefault: [strategy: StorageStrategyView];
}>();

const editing = ref<StorageStrategyView | null>(null);
const name = ref("");
const root = ref("");
const publicBase = ref("");
const formError = ref("");

const strategyLabel = (name: string) =>
  name === "本地磁盘" || name === "Local disk" ? t("本地磁盘") : name;

const title = computed(() =>
  editing.value
    ? t("编辑「{name}」", { name: strategyLabel(editing.value.name) })
    : t("新建本地存储策略"),
);

function reset() {
  editing.value = null;
  name.value = "";
  root.value = "";
  publicBase.value = "";
  formError.value = "";
}

function startEdit(strategy: StorageStrategyView) {
  editing.value = strategy;
  name.value = strategy.name;
  root.value = strategy.root;
  publicBase.value = strategy.publicBase || "";
  formError.value = "";
}

function submit() {
  formError.value = "";
  if (!name.value.trim()) {
    formError.value = t("给策略起一个名字。");
    return;
  }
  if (!root.value.trim()) {
    formError.value = t("填写一个本地目录。");
    return;
  }
  const base = publicBase.value.trim();
  if (base && !/^https?:\/\//i.test(base) && !base.startsWith("/")) {
    formError.value = t(
      "公开地址必须以 http(s):// 或 / 开头，留空则走 /i 代理。",
    );
    return;
  }
  const payload = {
    name: name.value.trim(),
    root: root.value.trim(),
    publicBase: base || null,
  };
  if (editing.value) emit("update", editing.value.id, payload);
  else emit("create", payload);
}
defineExpose({ reset });
</script>

<template>
  <section class="console-content" aria-labelledby="storage-title">
    <div class="console-section-head">
      <div>
        <h2 id="storage-title">{{ t("存储策略") }}</h2>
        <p v-if="storageMode === 'netlify'">
          {{
            t(
              "Netlify 模式使用默认的 Netlify Blobs 存储，原图、缩略图、头像与元数据都保存在站点绑定的 Blobs 中。",
            )
          }}
        </p>
        <p v-else>
          {{
            t(
              "每个策略是一个本地目录。用户可以被分配到单独的策略，默认策略接收未指定的上传。",
            )
          }}
        </p>
      </div>
      <span class="console-count">{{
        t("{count} 个策略", { count: strategies.length })
      }}</span>
    </div>

    <form
      v-if="storageMode !== 'netlify'"
      class="admin-form"
      @submit.prevent="submit"
    >
      <div class="admin-form__head">
        <h3>{{ title }}</h3>
        <button
          v-if="editing"
          class="link-button"
          type="button"
          @click="reset"
        >
          {{ t("取消编辑") }}
        </button>
      </div>
      <p v-if="formError" class="form-error" role="alert">
        {{ formError }}
      </p>
      <div class="form-grid form-grid--three">
        <label class="c-field">
          <span class="c-label">{{ t("策略名称") }}</span>
          <input
            v-model="name"
            class="c-input"
            :placeholder="t('例如 备份盘')"
          />
        </label>
        <label class="c-field">
          <span class="c-label">{{ t("本地目录") }}</span>
          <input
            v-model="root"
            class="c-input"
            :placeholder="t('例如 uploads 或绝对路径')"
          />
        </label>
        <label class="c-field">
          <span class="c-label">{{ t("公开地址（可选）") }}</span>
          <input
            v-model="publicBase"
            class="c-input"
            placeholder="https://cdn.example.com"
          />
        </label>
      </div>
      <div class="admin-form__foot">
        <p class="form-note">
          {{
            t("目录可相对 .data，也可写绝对路径。目录必须对当前进程可写。")
          }}
        </p>
        <button class="c-btn c-btn--primary" type="submit">
          {{ editing ? t("保存策略") : t("创建策略") }}
        </button>
      </div>
    </form>

    <div class="storage-list">
      <article
        v-for="strategy in strategies"
        :key="strategy.id"
        class="storage-card"
        :class="{ 'is-default': strategy.isDefault }"
      >
        <div class="storage-card__head">
          <div>
            <h3>{{ strategyLabel(strategy.name) }}</h3>
            <span class="status-pill is-on">{{
              storageMode === "netlify" ? "Netlify Blobs" : t("本地磁盘")
            }}</span>
            <span
              v-if="strategy.isDefault"
              class="status-pill is-accent"
              >{{ t("默认") }}</span
            >
          </div>
          <span class="console-mono">{{
            t("{count} 张 · {size}", {
              count: strategy.imageCount,
              size: formatBytes(strategy.bytes),
            })
          }}</span>
        </div>
        <dl class="storage-card__facts">
          <div>
            <dt>
              {{ storageMode === "netlify" ? t("前缀") : t("目录") }}
            </dt>
            <dd>
              <code>{{ strategy.root }}</code>
            </dd>
          </div>
          <div>
            <dt>{{ t("公开地址") }}</dt>
            <dd>{{ strategy.publicBase || t("/i 代理") }}</dd>
          </div>
          <div>
            <dt>{{ t("驱动") }}</dt>
            <dd>
              {{
                storageMode === "netlify" ? "netlify" : "local"
              }}
            </dd>
          </div>
        </dl>
        <div
          v-if="storageMode !== 'netlify'"
          class="storage-card__actions"
        >
          <button
            v-if="!strategy.isDefault"
            class="c-btn c-btn--sm"
            type="button"
            @click="emit('setDefault', strategy)"
          >
            {{ t("设为默认") }}
          </button>
          <button
            class="c-btn c-btn--sm"
            type="button"
            @click="startEdit(strategy)"
          >
            {{ t("编辑") }}
          </button>
          <button
            v-if="!strategy.isDefault"
            class="c-btn c-btn--sm c-btn--danger"
            type="button"
            @click="emit('delete', strategy)"
          >
            {{ t("删除") }}
          </button>
        </div>
      </article>
    </div>
  </section>
</template>
