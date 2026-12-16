<script setup lang="ts">
import type { SettingsView, StorageStrategyView } from "~~/shared/types";

const { t } = useI18n();
const props = defineProps<{
  settings: SettingsView | null;
  strategies: StorageStrategyView[];
}>();
const emit = defineEmits<{ save: [payload: Record<string, unknown>] }>();

const MB = 1024 * 1024;
const formats = [
  { value: "jpeg", label: "JPEG" },
  { value: "png", label: "PNG" },
  { value: "webp", label: "WebP" },
  { value: "gif", label: "GIF" },
  { value: "avif", label: "AVIF" },
];
const siteName = ref("");
const siteUrl = ref("");
const description = ref("");
const icp = ref("");
const registrationEnabled = ref(false);
const maxFileMb = ref("25");
const maxBatchMb = ref("100");
const maxFiles = ref("20");
const thumbWidth = ref("640");
const storageId = ref("");
const allowed = ref<string[]>([]);
const formError = ref("");

watch(
  () => props.settings,
  (value) => {
    if (!value) return;
    siteName.value = value.siteName;
    siteUrl.value = value.siteUrl;
    description.value = value.description;
    icp.value = value.icp;
    registrationEnabled.value = value.registrationEnabled;
    maxFileMb.value = String(
      Math.round((value.maxFileBytes / MB) * 10) / 10,
    );
    maxBatchMb.value = String(
      Math.round((value.maxBatchBytes / MB) * 10) / 10,
    );
    maxFiles.value = String(value.maxFilesPerUpload);
    thumbWidth.value = String(value.thumbnailWidth);
    storageId.value = value.storageId;
    allowed.value = [...value.allowedFormats];
  },
  { immediate: true },
);

function toggleFormat(value: string) {
  allowed.value = allowed.value.includes(value)
    ? allowed.value.filter((item) => item !== value)
    : [...allowed.value, value];
}

function submit() {
  formError.value = "";
  if (!siteName.value.trim()) {
    formError.value = t("站点名称不能为空。");
    return;
  }
  if (siteUrl.value.trim() && !/^https?:\/\//i.test(siteUrl.value.trim())) {
    formError.value = t("站点地址必须以 http(s):// 开头。");
    return;
  }
  const fileBytes = Math.round(Number(maxFileMb.value) * MB);
  const batchBytes = Math.round(Number(maxBatchMb.value) * MB);
  if (!Number.isFinite(fileBytes) || fileBytes < 1024) {
    formError.value = t("单文件上限至少 1 KB。");
    return;
  }
  if (!Number.isFinite(batchBytes) || batchBytes < fileBytes) {
    formError.value = t("单次上限不能小于单文件上限。");
    return;
  }
  if (!allowed.value.length) {
    formError.value = t("至少允许一种图片格式。");
    return;
  }
  emit("save", {
    siteName: siteName.value.trim(),
    siteUrl: siteUrl.value.trim(),
    description: description.value,
    icp: icp.value.trim(),
    registrationEnabled: registrationEnabled.value,
    maxFileBytes: fileBytes,
    maxBatchBytes: batchBytes,
    maxFilesPerUpload: Math.round(Number(maxFiles.value)),
    thumbnailWidth: Math.round(Number(thumbWidth.value)),
    allowedFormats: allowed.value,
    storageId: storageId.value,
  });
}
</script>

<template>
  <section class="console-content" aria-labelledby="settings-title">
    <div class="console-section-head">
      <div>
        <h2 id="settings-title">{{ t("系统设置") }}</h2>
        <p>{{ t("站点信息、上传限制和默认存储。改动会在下一次上传时生效。") }}</p>
      </div>
    </div>

    <form
      v-if="settings"
      class="admin-form settings-form"
      @submit.prevent="submit"
    >
      <p v-if="formError" class="form-error" role="alert">
        {{ formError }}
      </p>

      <fieldset class="form-section">
        <legend>{{ t("站点") }}</legend>
        <div class="form-grid form-grid--two">
          <label class="c-field">
            <span class="c-label">{{ t("站点名称") }}</span>
            <input
              v-model="siteName"
              class="c-input"
              maxlength="80"
              required
            />
          </label>
          <label class="c-field">
            <span class="c-label">{{ t("站点地址") }}</span>
            <input
              v-model="siteUrl"
              class="c-input"
              placeholder="https://images.example.com"
            />
          </label>
          <label class="c-field form-grid__full">
            <span class="c-label">{{ t("站点描述") }}</span>
            <textarea
              v-model="description"
              class="c-input c-textarea"
              rows="3"
              maxlength="500"
            />
          </label>
          <label class="c-field">
            <span class="c-label">{{ t("ICP 备案号") }}</span>
            <input
              v-model="icp"
              class="c-input"
              :placeholder="t('选填')"
            />
          </label>
        </div>
      </fieldset>

      <fieldset class="form-section">
        <legend>{{ t("注册") }}</legend>
        <label class="check-line">
          <input v-model="registrationEnabled" type="checkbox" />
          <span>{{ t("允许公开注册") }}</span>
        </label>
        <p class="form-note">
          {{
            t(
              "开启后登录页会显示注册入口；新账号为普通用户，使用默认存储策略且不设配额。",
            )
          }}
        </p>
      </fieldset>

      <fieldset class="form-section">
        <legend>{{ t("上传") }}</legend>
        <div class="form-grid form-grid--four">
          <label class="c-field">
            <span class="c-label">{{ t("单文件上限（MB）") }}</span>
            <input
              v-model="maxFileMb"
              class="c-input"
              type="number"
              min="0.01"
              step="0.01"
            />
          </label>
          <label class="c-field">
            <span class="c-label">{{ t("单次上限（MB）") }}</span>
            <input
              v-model="maxBatchMb"
              class="c-input"
              type="number"
              min="0.01"
              step="0.01"
            />
          </label>
          <label class="c-field">
            <span class="c-label">{{ t("单次文件数") }}</span>
            <input
              v-model="maxFiles"
              class="c-input"
              type="number"
              min="1"
              max="100"
              step="1"
            />
          </label>
          <label class="c-field">
            <span class="c-label">{{ t("缩略图宽度（px）") }}</span>
            <input
              v-model="thumbWidth"
              class="c-input"
              type="number"
              min="160"
              max="1600"
              step="1"
            />
          </label>
        </div>
        <div class="format-row">
          <span class="c-label">{{ t("允许格式") }}</span>
          <label
            v-for="format in formats"
            :key="format.value"
            class="check-line"
          >
            <input
              :checked="allowed.includes(format.value)"
              type="checkbox"
              @change="toggleFormat(format.value)"
            />
            <span>{{ format.label }}</span>
          </label>
        </div>
      </fieldset>

      <fieldset class="form-section">
        <legend>{{ t("存储") }}</legend>
        <label class="c-field form-grid__half">
          <span class="c-label">{{ t("默认存储策略") }}</span>
          <select v-model="storageId" class="c-select">
            <option
              v-for="strategy in strategies"
              :key="strategy.id"
              :value="strategy.id"
            >
              {{
                strategy.name === "本地磁盘" || strategy.name === "Local disk"
                  ? t("本地磁盘")
                  : strategy.name
              }}{{ strategy.isDefault ? t("（当前默认）") : "" }}
            </option>
          </select>
        </label>
        <p class="form-note">
          {{ t("用户没有单独指定策略时，上传会写入这里。") }}
        </p>
      </fieldset>

      <div class="admin-form__foot">
        <p class="form-note">
          {{ t("新上传会写入所选存储策略；旧图片仍从原策略读取。") }}
        </p>
        <button class="c-btn c-btn--primary" type="submit">
          {{ t("保存设置") }}
        </button>
      </div>
    </form>

    <div v-else class="console-empty">
      <h3>{{ t("读取设置…") }}</h3>
      <p>{{ t("正在从 db.json 读取站点与上传配置。") }}</p>
    </div>
  </section>
</template>
