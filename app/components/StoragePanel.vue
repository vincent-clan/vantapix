<script setup lang="ts">
import type {
  StorageDriver,
  StorageMode,
  StorageStrategyView,
} from "~~/shared/types";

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

type EditableDriver = "local" | "sftp" | "webdav";

const editing = ref<StorageStrategyView | null>(null);
const name = ref("");
const driver = ref<EditableDriver>("local");
const root = ref("");
const publicBase = ref("");
const host = ref("");
const port = ref("22");
const username = ref("");
const password = ref("");
const url = ref("");
const formError = ref("");

const driverOptions: { value: EditableDriver; label: string }[] = [
  { value: "local", label: "本地磁盘" },
  { value: "sftp", label: "SFTP" },
  { value: "webdav", label: "WebDAV" },
];

const strategyLabel = (value: string) =>
  value === "本地磁盘" || value === "Local disk" ? t("本地磁盘") : value;

function driverLabel(value: StorageDriver): string {
  if (value === "sftp") return "SFTP";
  if (value === "webdav") return "WebDAV";
  if (value === "netlify") return "Netlify Blobs";
  return t("本地磁盘");
}

const title = computed(() =>
  editing.value
    ? t("编辑「{name}」", { name: strategyLabel(editing.value.name) })
    : t("新建存储策略"),
);

const formNote = computed(() => {
  if (driver.value === "sftp") {
    return t(
      "使用密码登录 SFTP，文件写入远程目录，并通过 /i 代理读取。编辑时密码留空表示不修改。",
    );
  }
  if (driver.value === "webdav") {
    return t(
      "使用 Basic 认证连接 WebDAV，文件写入远程目录，并通过 /i 代理读取。编辑时密码留空表示不修改。",
    );
  }
  return t("目录可相对 .data，也可写绝对路径。目录必须对当前进程可写。");
});

function reset() {
  editing.value = null;
  name.value = "";
  driver.value = "local";
  root.value = "";
  publicBase.value = "";
  host.value = "";
  port.value = "22";
  username.value = "";
  password.value = "";
  url.value = "";
  formError.value = "";
}

function startEdit(strategy: StorageStrategyView) {
  editing.value = strategy;
  name.value = strategy.name;
  driver.value =
    strategy.driver === "sftp" || strategy.driver === "webdav"
      ? strategy.driver
      : "local";
  root.value = strategy.root;
  publicBase.value = strategy.publicBase || "";
  host.value = strategy.host || "";
  port.value = strategy.port ? String(strategy.port) : "22";
  username.value = strategy.username || "";
  password.value = "";
  url.value = strategy.url || "";
  formError.value = "";
}

function submit() {
  formError.value = "";
  if (!name.value.trim()) {
    formError.value = t("给策略起一个名字。");
    return;
  }
  if (!root.value.trim()) {
    formError.value =
      driver.value === "local"
        ? t("填写一个本地目录。")
        : t("填写一个远程目录。");
    return;
  }
  const base = publicBase.value.trim();
  if (base && !/^https?:\/\//i.test(base) && !base.startsWith("/")) {
    formError.value = t(
      "公开地址必须以 http(s):// 或 / 开头，留空则走 /i 代理。",
    );
    return;
  }
  const payload: Record<string, unknown> = {
    name: name.value.trim(),
    root: root.value.trim(),
    publicBase: base || null,
  };
  if (!editing.value) payload.driver = driver.value;
  if (driver.value === "local") {
    createOrUpdate(payload);
    return;
  }
  if (driver.value === "sftp") {
    if (!host.value.trim()) {
      formError.value = t("填写 SFTP 主机地址。");
      return;
    }
    if (!username.value.trim()) {
      formError.value = t("填写 SFTP 用户名。");
      return;
    }
    if (!editing.value && !password.value) {
      formError.value = t("填写 SFTP 密码。");
      return;
    }
    const parsedPort = port.value.trim() ? Number(port.value) : 22;
    if (!Number.isInteger(parsedPort) || parsedPort < 1 || parsedPort > 65535) {
      formError.value = t("SFTP 端口需在 1 到 65535 之间。");
      return;
    }
    payload.host = host.value.trim();
    payload.port = parsedPort;
    payload.username = username.value.trim();
    payload.password = password.value;
  } else {
    if (!/^https?:\/\//i.test(url.value.trim())) {
      formError.value = t("WebDAV 地址必须以 http(s):// 开头。");
      return;
    }
    payload.url = url.value.trim();
    payload.username = username.value.trim();
    payload.password = password.value;
  }
  createOrUpdate(payload);
}

function createOrUpdate(payload: Record<string, unknown>) {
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
              "支持本地目录、SFTP 与 WebDAV 存储策略。用户可以被分配到单独的策略，默认策略接收未指定的上传。",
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
          <span class="c-label">{{ t("存储驱动") }}</span>
          <select v-model="driver" class="c-select" :disabled="Boolean(editing)">
            <option
              v-for="option in driverOptions"
              :key="option.value"
              :value="option.value"
            >
              {{ t(option.label) }}
            </option>
          </select>
        </label>
        <label class="c-field">
          <span class="c-label">{{ t("公开地址（可选）") }}</span>
          <input
            v-model="publicBase"
            class="c-input"
            placeholder="https://cdn.example.com"
          />
        </label>
        <template v-if="driver === 'local'">
          <label class="c-field">
            <span class="c-label">{{ t("本地目录") }}</span>
            <input
              v-model="root"
              class="c-input"
              :placeholder="t('例如 uploads 或绝对路径')"
            />
          </label>
        </template>
        <template v-else-if="driver === 'sftp'">
          <label class="c-field">
            <span class="c-label">{{ t("SFTP 主机") }}</span>
            <input
              v-model="host"
              class="c-input"
              placeholder="sftp.example.com"
            />
          </label>
          <label class="c-field">
            <span class="c-label">{{ t("端口") }}</span>
            <input
              v-model="port"
              class="c-input"
              type="number"
              min="1"
              max="65535"
              step="1"
            />
          </label>
          <label class="c-field">
            <span class="c-label">{{ t("用户名") }}</span>
            <input
              v-model="username"
              class="c-input"
              autocomplete="off"
              placeholder="images"
            />
          </label>
          <label class="c-field">
            <span class="c-label">{{ t("密码") }}</span>
            <input
              v-model="password"
              class="c-input"
              type="password"
              autocomplete="new-password"
              :placeholder="
                editing?.hasPassword ? t('留空保持原密码') : t('输入密码')
              "
            />
          </label>
          <label class="c-field">
            <span class="c-label">{{ t("远程目录") }}</span>
            <input
              v-model="root"
              class="c-input"
              placeholder="/images/uploads"
            />
          </label>
        </template>
        <template v-else>
          <label class="c-field form-grid__full">
            <span class="c-label">{{ t("WebDAV 地址") }}</span>
            <input
              v-model="url"
              class="c-input"
              placeholder="https://dav.example.com/remote.php/dav/files/user"
            />
          </label>
          <label class="c-field">
            <span class="c-label">{{ t("用户名（可选）") }}</span>
            <input
              v-model="username"
              class="c-input"
              autocomplete="off"
              :placeholder="t('匿名访问可留空')"
            />
          </label>
          <label class="c-field">
            <span class="c-label">{{ t("密码") }}</span>
            <input
              v-model="password"
              class="c-input"
              type="password"
              autocomplete="new-password"
              :placeholder="
                editing?.hasPassword ? t('留空保持原密码') : t('输入密码')
              "
            />
          </label>
          <label class="c-field">
            <span class="c-label">{{ t("远程目录") }}</span>
            <input
              v-model="root"
              class="c-input"
              placeholder="uploads"
            />
          </label>
        </template>
      </div>
      <div class="admin-form__foot">
        <p class="form-note">{{ formNote }}</p>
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
              driverLabel(strategy.driver)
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
          <div v-if="strategy.driver === 'sftp'">
            <dt>{{ t("主机") }}</dt>
            <dd>
              <code>{{ strategy.host }}:{{ strategy.port || 22 }}</code>
            </dd>
          </div>
          <div v-if="strategy.driver === 'webdav'">
            <dt>{{ t("地址") }}</dt>
            <dd>
              <code>{{ strategy.url }}</code>
            </dd>
          </div>
          <div>
            <dt>
              {{
                strategy.driver === "netlify"
                  ? t("前缀")
                  : strategy.driver === "local"
                    ? t("目录")
                    : t("远程目录")
              }}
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
              {{ strategy.driver }}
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
