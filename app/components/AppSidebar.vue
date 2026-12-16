<script setup lang="ts">
import type { AlbumView, ConsoleView, UserRole } from "~~/shared/types";
import { DEVELOPER } from "~~/shared/site";

const { t } = useI18n();
const props = defineProps<{
    activeView: ConsoleView;
    albums: AlbumView[];
    activeAlbum: string;
    imageCount: number;
    bytes: number;
    sessionName: string;
    username: string;
    avatarUrl: string | null;
    role: UserRole;
    siteName: string;
    storageName: string;
    userCount: number;
    quotaBytes: number | null;
}>();

const initial = computed(() =>
    (props.sessionName || props.username || "U")
        .trim()
        .slice(0, 1)
        .toUpperCase(),
);
const quotaPercent = computed(() => {
    if (props.quotaBytes === null || props.quotaBytes <= 0) return 0;
    return Math.min(100, Math.round((props.bytes / props.quotaBytes) * 100));
});
defineEmits<{
    navigate: [view: ConsoleView];
    pickAlbum: [id: string];
    account: [];
    logout: [];
}>();
</script>

<template>
    <aside class="console-sidebar" :aria-label="t('控制台导航')">
        <a class="console-brand" href="/app">
            <span class="console-brand__mark">V</span>
            <span class="console-brand__name"
                >{{ siteName }} <small>console</small></span
            >
        </a>

        <div class="console-sidebar__scroll">
            <ul class="console-nav">
                <li>
                    <button
                        class="console-nav__btn"
                        :class="{ 'is-on': activeView === 'dashboard' }"
                        type="button"
                        @click="$emit('navigate', 'dashboard')"
                    >
                        <svg
                            class="c-icon"
                            viewBox="0 0 16 16"
                            fill="none"
                            stroke="currentColor"
                            stroke-width="1.3"
                        >
                            <rect x="2" y="2" width="5" height="7" rx="1" />
                            <rect x="9" y="2" width="5" height="4" rx="1" />
                            <rect x="2" y="11" width="5" height="3" rx="1" />
                            <rect x="9" y="8" width="5" height="6" rx="1" />
                        </svg>
                        {{ t("概览") }}
                    </button>
                </li>
                <li>
                    <button
                        class="console-nav__btn"
                        :class="{ 'is-on': activeView === 'library' }"
                        type="button"
                        @click="$emit('navigate', 'library')"
                    >
                        <svg
                            class="c-icon"
                            viewBox="0 0 16 16"
                            fill="none"
                            stroke="currentColor"
                            stroke-width="1.3"
                        >
                            <rect x="2" y="2" width="5" height="5" rx="1" />
                            <rect x="9" y="2" width="5" height="5" rx="1" />
                            <rect x="2" y="9" width="5" height="5" rx="1" />
                            <rect x="9" y="9" width="5" height="5" rx="1" />
                        </svg>
                        {{ t("图片") }}
                        <span class="console-nav__count">{{ imageCount }}</span>
                    </button>
                </li>
                <li>
                    <button
                        class="console-nav__btn"
                        :class="{ 'is-on': activeView === 'albums' }"
                        type="button"
                        @click="$emit('navigate', 'albums')"
                    >
                        <svg
                            class="c-icon"
                            viewBox="0 0 16 16"
                            fill="none"
                            stroke="currentColor"
                            stroke-width="1.3"
                        >
                            <path d="M2 4.5h5l1.5 2h5.5v7H2z" />
                            <path d="M2 4.5V3h4l1 1.5" />
                        </svg>
                        {{ t("相册") }}
                        <span class="console-nav__count">{{
                            albums.length
                        }}</span>
                    </button>
                </li>
                <li v-if="role === 'admin'">
                    <button
                        class="console-nav__btn"
                        :class="{ 'is-on': activeView === 'users' }"
                        type="button"
                        @click="$emit('navigate', 'users')"
                    >
                        <svg
                            class="c-icon"
                            viewBox="0 0 16 16"
                            fill="none"
                            stroke="currentColor"
                            stroke-width="1.3"
                        >
                            <circle cx="6" cy="5" r="2.4" />
                            <path
                                d="M2 13.5c.4-2.4 1.9-3.7 4-3.7s3.6 1.3 4 3.7"
                            />
                            <path
                                d="M10.6 3.1a2.4 2.4 0 0 1 0 4.6M12 9.9c1.2.4 1.9 1.5 2 3.1"
                            />
                        </svg>
                        {{ t("用户") }}
                        <span class="console-nav__count">{{ userCount }}</span>
                    </button>
                </li>
                <li v-if="role === 'admin'">
                    <button
                        class="console-nav__btn"
                        :class="{ 'is-on': activeView === 'storage' }"
                        type="button"
                        @click="$emit('navigate', 'storage')"
                    >
                        <svg
                            class="c-icon"
                            viewBox="0 0 16 16"
                            fill="none"
                            stroke="currentColor"
                            stroke-width="1.3"
                        >
                            <ellipse cx="8" cy="4" rx="5.5" ry="2" />
                            <path
                                d="M2.5 4v4c0 1.1 2.5 2 5.5 2s5.5-.9 5.5-2V4M2.5 8v4c0 1.1 2.5 2 5.5 2s5.5-.9 5.5-2V8"
                            />
                        </svg>
                        {{ t("存储策略") }}
                    </button>
                </li>
                <li v-if="role === 'admin'">
                    <button
                        class="console-nav__btn"
                        :class="{ 'is-on': activeView === 'settings' }"
                        type="button"
                        @click="$emit('navigate', 'settings')"
                    >
                        <svg
                            class="c-icon"
                            viewBox="0 0 16 16"
                            fill="none"
                            stroke="currentColor"
                            stroke-width="1.3"
                        >
                            <circle cx="8" cy="8" r="2" />
                            <path
                                d="M8 2.2v1.5M8 12.3v1.5M2.2 8h1.5M12.3 8h1.5M3.9 3.9l1 1M11.1 11.1l1 1M12.1 3.9l-1 1M4.9 11.1l-1 1"
                            />
                        </svg>
                        {{ t("系统设置") }}
                    </button>
                </li>
                <li>
                    <button
                        class="console-nav__btn"
                        :class="{ 'is-on': activeView === 'tokens' }"
                        type="button"
                        @click="$emit('navigate', 'tokens')"
                    >
                        <svg
                            class="c-icon"
                            viewBox="0 0 16 16"
                            fill="none"
                            stroke="currentColor"
                            stroke-width="1.3"
                        >
                            <circle cx="5.5" cy="8" r="3" />
                            <path d="M8.5 8H14M12 8v2M10 8v1.5" />
                        </svg>
                        {{ t("API 令牌") }}
                    </button>
                </li>
                <li>
                    <button
                        class="console-nav__btn"
                        :class="{ 'is-on': activeView === 'about' }"
                        type="button"
                        @click="$emit('navigate', 'about')"
                    >
                        <svg
                            class="c-icon"
                            viewBox="0 0 16 16"
                            fill="none"
                            stroke="currentColor"
                            stroke-width="1.3"
                        >
                            <circle cx="8" cy="8" r="6" />
                            <path d="M8 7.2v4M8 4.8v.1" />
                        </svg>
                        {{ t("关于") }}
                    </button>
                </li>
            </ul>

            <p class="console-sidebar__label">{{ t("相册") }}</p>
            <ul class="console-albums">
                <li>
                    <button
                        class="console-albums__row"
                        :class="{
                            'is-on':
                                activeAlbum === 'all' &&
                                activeView === 'library',
                        }"
                        type="button"
                        @click="$emit('pickAlbum', 'all')"
                    >
                        <span>{{ t("全部图片") }}</span><em>{{ imageCount }}</em>
                    </button>
                </li>
                <li>
                    <button
                        class="console-albums__row"
                        :class="{
                            'is-on':
                                activeAlbum === 'none' &&
                                activeView === 'library',
                        }"
                        type="button"
                        @click="$emit('pickAlbum', 'none')"
                    >
                        <span>{{ t("未分类") }}</span>
                    </button>
                </li>
                <li v-for="album in albums" :key="album.id">
                    <button
                        class="console-albums__row"
                        :class="{
                            'is-on':
                                activeAlbum === album.id &&
                                activeView === 'library',
                        }"
                        type="button"
                        @click="$emit('pickAlbum', album.id)"
                    >
                        <span>{{ album.name }}</span
                        ><em>{{ album.count }}</em>
                    </button>
                </li>
            </ul>
        </div>

        <div class="console-sidebar__foot">
            <div class="console-storage">
                <div class="console-storage__head">
                    <span>{{ storageName }}</span>
                    <strong>{{ formatBytes(bytes) }}</strong>
                </div>
                <div
                    v-if="quotaBytes !== null"
                    class="console-storage__bar"
                    :style="{ '--p': `${quotaPercent}%` }"
                >
                    <i />
                </div>
                <span>
                    {{
                        t("{images} 张图片 · {albums} 个相册", {
                            images: imageCount,
                            albums: albums.length,
                        })
                    }}
                    <template v-if="quotaBytes !== null">
                        · {{ t("配额 {size}", { size: formatBytes(quotaBytes) }) }}</template
                    >
                </span>
            </div>
            <div class="console-user">
                <span class="console-avatar">
                    <img v-if="avatarUrl" :src="avatarUrl" alt="" />
                    <template v-else>{{ initial }}</template>
                </span>
                <button
                    class="console-user__name"
                    type="button"
                    :title="t('账户设置')"
                    @click="$emit('account')"
                >
                    <strong>{{ sessionName }}</strong>
                    <small
                        >@{{ username }} ·
                        {{ role === "admin" ? t("管理员") : t("普通用户") }}</small
                    >
                </button>
                <div class="console-user__actions">
                    <button
                        type="button"
                        :title="t('账户')"
                        :aria-label="t('账户')"
                        @click="$emit('account')"
                    >
                        <svg
                            class="c-icon"
                            viewBox="0 0 16 16"
                            fill="none"
                            stroke="currentColor"
                            stroke-width="1.3"
                        >
                            <circle cx="8" cy="5.5" r="2.5" />
                            <path d="M3 13.5c.5-2.6 2.4-4 5-4s4.5 1.4 5 4" />
                        </svg>
                    </button>
                    <button
                        type="button"
                        :title="t('退出登录')"
                        :aria-label="t('退出登录')"
                        @click="$emit('logout')"
                    >
                        <svg
                            class="c-icon"
                            viewBox="0 0 16 16"
                            fill="none"
                            stroke="currentColor"
                            stroke-width="1.3"
                        >
                            <path d="M6.5 2.5h-3v11h3" />
                            <path d="M9.5 5.5 12 8l-2.5 2.5M12 8H6.5" />
                        </svg>
                    </button>
                </div>
            </div>
            <a
                class="console-dev"
                :href="DEVELOPER.url"
                target="_blank"
                rel="noopener noreferrer"
            >
                {{ t("开发者 {name}", { name: DEVELOPER.name }) }}
            </a>
            <LocaleSwitch />
        </div>
    </aside>
</template>
