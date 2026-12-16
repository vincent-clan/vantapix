<script setup lang="ts">
import type { StorageStrategyView, UserRole, UserView } from "~~/shared/types";

const { t, storageLabel } = useI18n();
const props = defineProps<{
    users: UserView[];
    strategies: StorageStrategyView[];
    currentUserId: string;
}>();
const emit = defineEmits<{
    create: [payload: Record<string, unknown>];
    update: [id: string, payload: Record<string, unknown>];
    delete: [user: UserView];
}>();

const MB = 1024 * 1024;
const editing = ref<UserView | null>(null);
const username = ref("");
const displayName = ref("");
const password = ref("");
const role = ref<UserRole>("user");
const active = ref(true);
const quotaMb = ref("1024");
const storageId = ref("");
const formError = ref("");

const title = computed(() =>
    editing.value
        ? t("编辑 @{username}", { username: editing.value.username })
        : t("新建用户"),
);

function reset() {
    editing.value = null;
    username.value = "";
    displayName.value = "";
    password.value = "";
    role.value = "user";
    active.value = true;
    quotaMb.value = "1024";
    storageId.value = "";
    formError.value = "";
}

function startEdit(user: UserView) {
    editing.value = user;
    username.value = user.username;
    displayName.value = user.displayName;
    password.value = "";
    role.value = user.role;
    active.value = user.active;
    quotaMb.value =
        user.quotaBytes === null
            ? ""
            : String(Math.round((user.quotaBytes / MB) * 100) / 100);
    storageId.value = user.storageId || "";
    formError.value = "";
}

function submit() {
    formError.value = "";
    const cleanUsername = username.value.trim().toLowerCase();
    if (!/^[a-z0-9][a-z0-9_.-]{2,31}$/.test(cleanUsername)) {
        formError.value = t(
            "用户名需为 3–32 位小写字母、数字、下划线、点或短横线。",
        );
        return;
    }
    if (!editing.value && password.value.length < 8) {
        formError.value = t("新用户密码至少 8 个字符。");
        return;
    }
    if (editing.value && password.value && password.value.length < 8) {
        formError.value = t("新密码至少 8 个字符，留空表示不修改。");
        return;
    }
    const quota =
        quotaMb.value.trim() === ""
            ? null
            : Math.round(Number(quotaMb.value) * MB);
    if (quota !== null && (!Number.isFinite(quota) || quota < 1)) {
        formError.value = t("配额填正数 MB，留空表示不限。");
        return;
    }
    const payload: Record<string, unknown> = {
        username: cleanUsername,
        displayName: displayName.value.trim(),
        role: role.value,
        active: active.value,
        quotaBytes: quota,
        storageId: storageId.value || null,
    };
    if (password.value) payload.password = password.value;
    if (editing.value) {
        emit("update", editing.value.id, payload);
    } else {
        payload.password = password.value;
        emit("create", payload);
    }
}
defineExpose({ reset });
</script>

<template>
    <section class="console-content" aria-labelledby="users-title">
        <div class="console-section-head">
            <div>
                <h2 id="users-title">{{ t("用户") }}</h2>
                <p>
                    {{ t("创建账号、设置角色和存储配额。修改用户名后，该账号需用新用户名登录。") }}
                </p>
            </div>
            <span class="console-count">{{
                t("{count} 个账号", { count: users.length })
            }}</span>
        </div>

        <form class="admin-form" @submit.prevent="submit">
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
                    <span class="c-label">{{ t("用户名") }}</span>
                    <input
                        v-model="username"
                        class="c-input"
                        autocomplete="off"
                        autocapitalize="none"
                        spellcheck="false"
                        :placeholder="t('例如 studio-1')"
                    />
                </label>
                <label class="c-field">
                    <span class="c-label">{{ t("显示名称") }}</span>
                    <input
                        v-model="displayName"
                        class="c-input"
                        autocomplete="off"
                        :placeholder="t('例如 设计组')"
                    />
                </label>
                <label class="c-field">
                    <span class="c-label">{{
                        editing ? t("重置密码（可选）") : t("初始密码")
                    }}</span>
                    <input
                        v-model="password"
                        class="c-input"
                        type="password"
                        autocomplete="new-password"
                        :placeholder="
                            editing ? t('留空不修改') : t('至少 8 个字符')
                        "
                    />
                </label>
                <label class="c-field">
                    <span class="c-label">{{ t("角色") }}</span>
                    <select v-model="role" class="c-select">
                        <option value="user">{{ t("普通用户") }}</option>
                        <option value="admin">{{ t("管理员") }}</option>
                    </select>
                </label>
                <label class="c-field">
                    <span class="c-label">{{ t("配额（MB）") }}</span>
                    <input
                        v-model="quotaMb"
                        class="c-input"
                        type="number"
                        min="0.01"
                        step="0.01"
                        :placeholder="t('留空不限')"
                    />
                </label>
                <label class="c-field">
                    <span class="c-label">{{ t("存储策略") }}</span>
                    <select v-model="storageId" class="c-select">
                        <option value="">{{ t("使用默认策略") }}</option>
                        <option
                            v-for="strategy in strategies"
                            :key="strategy.id"
                            :value="strategy.id"
                        >
                            {{ storageLabel(strategy.name) }}
                        </option>
                    </select>
                </label>
            </div>

            <div class="admin-form__foot">
                <label class="check-line">
                    <input v-model="active" type="checkbox" />
                    <span>{{ t("启用这个账号") }}</span>
                </label>
                <button class="c-btn c-btn--primary" type="submit">
                    {{ editing ? t("保存用户") : t("创建用户") }}
                </button>
            </div>
        </form>

        <div v-if="users.length" class="user-list">
            <article
                v-for="user in users"
                :key="user.id"
                class="user-row"
                :class="{ 'is-editing': editing?.id === user.id }"
            >
                <div class="user-row__identity">
                    <span class="user-avatar">
                        <img
                            v-if="user.avatarUrl"
                            :src="user.avatarUrl"
                            alt=""
                        />
                        <template v-else>{{
                            (user.displayName || user.username)
                                .slice(0, 1)
                                .toUpperCase()
                        }}</template>
                    </span>
                    <div>
                        <strong>{{ user.displayName }}</strong>
                        <span
                            >@{{ user.username }} ·
                            {{
                                user.role === "admin"
                                    ? t("管理员")
                                    : t("普通用户")
                            }}</span
                        >
                    </div>
                </div>
                <div class="user-row__stats">
                    <span>{{ t("{count} 张图片", { count: user.imageCount }) }}</span>
                    <span
                        >{{ formatBytes(user.bytes) }} /
                        {{
                            user.quotaBytes === null
                                ? t("不限")
                                : formatBytes(user.quotaBytes)
                        }}</span
                    >
                    <span>{{ storageLabel(user.storageName) }}</span>
                </div>
                <span class="status-pill" :class="user.active ? 'is-on' : ''">{{
                    user.active ? t("启用") : t("停用")
                }}</span>
                <div class="user-row__actions">
                    <button
                        class="c-btn c-btn--sm"
                        type="button"
                        @click="startEdit(user)"
                    >
                        {{ t("编辑") }}
                    </button>
                    <button
                        v-if="user.id !== currentUserId"
                        class="c-btn c-btn--sm c-btn--danger"
                        type="button"
                        @click="emit('delete', user)"
                    >
                        {{ t("删除") }}
                    </button>
                </div>
            </article>
        </div>

        <div v-else class="console-empty">
            <h3>{{ t("没有其他用户") }}</h3>
            <p>{{ t("用上面的表单创建账号，并把图片配额和存储策略一起分配好。") }}</p>
        </div>
    </section>
</template>
