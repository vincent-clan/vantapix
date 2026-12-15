<script setup lang="ts">
import type { SessionUser, StatsView } from "~~/shared/types";

const { t, storageLabel } = useI18n();
const props = defineProps<{
    user: SessionUser;
    stats: StatsView;
    avatarBusy?: boolean;
}>();
const emit = defineEmits<{
    password: [payload: { current: string; next: string }];
    profile: [payload: { username: string; displayName: string }];
    avatar: [file: File];
    avatarRemove: [];
}>();

const fileInput = ref<HTMLInputElement | null>(null);
const usernameInput = ref(props.user.username);
const displayNameInput = ref(props.user.displayName);
const profileError = ref("");
const avatarError = ref("");

const current = ref("");
const next = ref("");
const confirm = ref("");
const formError = ref("");

const initial = computed(() =>
    (props.user.displayName || props.user.username || "U")
        .trim()
        .slice(0, 1)
        .toUpperCase(),
);

watch(
    () => props.user.username,
    (value) => {
        usernameInput.value = value;
    },
);
watch(
    () => props.user.displayName,
    (value) => {
        displayNameInput.value = value;
    },
);

function saveProfile() {
    profileError.value = "";
    const cleanUsername = usernameInput.value.trim().toLowerCase();
    if (!/^[a-z0-9][a-z0-9_.-]{2,31}$/.test(cleanUsername)) {
        profileError.value = t(
            "用户名需为 3–32 位小写字母、数字、下划线、点或短横线。",
        );
        return;
    }
    emit("profile", {
        username: cleanUsername,
        displayName: displayNameInput.value.trim(),
    });
}

function pickAvatar(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;
    avatarError.value = "";
    if (!file.type.startsWith("image/")) {
        avatarError.value = t("请选择图片文件。");
        return;
    }
    if (file.size > 5 * 1024 * 1024) {
        avatarError.value = t("头像图片不能超过 5 MB。");
        return;
    }
    emit("avatar", file);
}

function submitPassword() {
    formError.value = "";
    if (!current.value) {
        formError.value = t("输入当前密码。");
        return;
    }
    if (next.value.length < 8) {
        formError.value = t("新密码至少 8 个字符。");
        return;
    }
    if (next.value !== confirm.value) {
        formError.value = t("两次输入的新密码不一致。");
        return;
    }
    emit("password", { current: current.value, next: next.value });
    current.value = "";
    next.value = "";
    confirm.value = "";
}
</script>

<template>
    <section class="console-content" aria-labelledby="account-title">
        <div class="console-section-head">
            <div>
                <h2 id="account-title">{{ t("账户") }}</h2>
                <p>
                    {{
                        t(
                            "当前登录的账号、头像、配额和密码。修改密码后，其他浏览器里的旧会话仍会继续有效，直到退出。",
                        )
                    }}
                </p>
            </div>
        </div>

        <div class="account-grid">
            <section class="panel">
                <h3>{{ t("个人资料") }}</h3>
                <div class="avatar-editor">
                    <span class="avatar-preview">
                        <img
                            v-if="user.avatarUrl"
                            :src="user.avatarUrl"
                            alt=""
                        />
                        <template v-else>{{ initial }}</template>
                    </span>
                    <div class="avatar-editor__body">
                        <p>{{ t("头像会显示在侧边栏和用户列表。") }}</p>
                        <div class="avatar-editor__actions">
                            <input
                                ref="fileInput"
                                class="avatar-file"
                                type="file"
                                accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                                @change="pickAvatar"
                            />
                            <button
                                class="c-btn c-btn--sm"
                                type="button"
                                :disabled="avatarBusy"
                                @click="fileInput?.click()"
                            >
                                {{ avatarBusy ? t("上传中…") : t("上传头像") }}
                            </button>
                            <button
                                v-if="user.avatarUrl"
                                class="c-btn c-btn--sm c-btn--danger"
                                type="button"
                                :disabled="avatarBusy"
                                @click="emit('avatarRemove')"
                            >
                                {{ t("移除头像") }}
                            </button>
                        </div>
                        <span class="avatar-editor__hint">{{
                            t(
                                "JPEG / PNG / WebP / GIF / AVIF，最大 5 MB，会自动裁成方形。",
                            )
                        }}</span>
                    </div>
                </div>
                <p v-if="avatarError" class="form-error" role="alert">
                    {{ avatarError }}
                </p>

                <form
                    class="account-form account-form--profile"
                    @submit.prevent="saveProfile"
                >
                    <p v-if="profileError" class="form-error" role="alert">
                        {{ profileError }}
                    </p>
                    <div class="form-grid form-grid--two">
                        <label class="c-field">
                            <span class="c-label">{{ t("用户名") }}</span>
                            <input
                                v-model="usernameInput"
                                class="c-input"
                                autocomplete="username"
                                autocapitalize="none"
                                spellcheck="false"
                                required
                            />
                        </label>
                        <label class="c-field">
                            <span class="c-label">{{ t("显示名称") }}</span>
                            <input
                                v-model="displayNameInput"
                                class="c-input"
                                autocomplete="off"
                                :placeholder="t('留空则使用用户名')"
                            />
                        </label>
                    </div>
                    <p class="form-note">
                        {{ t("修改用户名后，下次登录需使用新的用户名；当前会话不受影响。") }}
                    </p>
                    <div class="account-form__actions">
                        <button class="c-btn c-btn--primary" type="submit">
                            {{ t("保存资料") }}
                        </button>
                    </div>
                </form>
            </section>

            <section class="panel">
                <h3>{{ t("修改密码") }}</h3>
                <form class="account-form" @submit.prevent="submitPassword">
                    <p v-if="formError" class="form-error" role="alert">
                        {{ formError }}
                    </p>
                    <label class="c-field">
                        <span class="c-label">{{ t("当前密码") }}</span>
                        <input
                            v-model="current"
                            class="c-input"
                            type="password"
                            autocomplete="current-password"
                            required
                        />
                    </label>
                    <label class="c-field">
                        <span class="c-label">{{ t("新密码") }}</span>
                        <input
                            v-model="next"
                            class="c-input"
                            type="password"
                            autocomplete="new-password"
                            minlength="8"
                            required
                        />
                    </label>
                    <label class="c-field">
                        <span class="c-label">{{ t("确认新密码") }}</span>
                        <input
                            v-model="confirm"
                            class="c-input"
                            type="password"
                            autocomplete="new-password"
                            minlength="8"
                            required
                        />
                    </label>
                    <button class="c-btn c-btn--primary" type="submit">
                        {{ t("保存新密码") }}
                    </button>
                </form>
            </section>

            <section class="panel account-facts-panel">
                <h3>{{ t("账号信息") }}</h3>
                <dl class="account-facts">
                    <div>
                        <dt>{{ t("用户名") }}</dt>
                        <dd>@{{ user.username }}</dd>
                    </div>
                    <div>
                        <dt>{{ t("显示名称") }}</dt>
                        <dd>{{ user.displayName }}</dd>
                    </div>
                    <div>
                        <dt>{{ t("角色") }}</dt>
                        <dd>
                            {{
                                user.role === "admin"
                                    ? t("管理员")
                                    : t("普通用户")
                            }}
                        </dd>
                    </div>
                    <div>
                        <dt>{{ t("存储策略") }}</dt>
                        <dd>{{ storageLabel(user.storageName) }}</dd>
                    </div>
                    <div>
                        <dt>{{ t("已用空间") }}</dt>
                        <dd>
                            {{
                                t("{size} · {count} 张图片", {
                                    size: formatBytes(stats.bytes),
                                    count: stats.images,
                                })
                            }}
                        </dd>
                    </div>
                    <div>
                        <dt>{{ t("配额") }}</dt>
                        <dd>
                            {{
                                user.quotaBytes === null
                                    ? t("不限")
                                    : formatBytes(user.quotaBytes)
                            }}
                        </dd>
                    </div>
                </dl>
            </section>
        </div>
    </section>
</template>
