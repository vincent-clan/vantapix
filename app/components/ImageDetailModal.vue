<script setup lang="ts">
import type { AlbumView, ImageView } from "~~/shared/types";

const { t, storageLabel, locale } = useI18n();
const props = defineProps<{
    image: ImageView | null;
    albums: AlbumView[];
}>();
const emit = defineEmits<{
    close: [];
    update: [patch: { name?: string; albumId?: string | null }];
    delete: [];
    copy: [text: string];
}>();

const modal = ref<HTMLElement | null>(null);
const closeButton = ref<HTMLButtonElement | null>(null);
const name = ref("");
const albumId = ref("none");
const copiedLabel = ref("");
const alt = computed(() => name.value.replace(/["<>]/g, "").trim() || "image");
let copiedTimer: ReturnType<typeof setTimeout> | null = null;
let previousFocus: HTMLElement | null = null;

const links = computed(() => {
    const image = props.image;
    if (!image) return [];
    return [
        {
            label: t("直链"),
            hint: t("原图地址，适合直接分享或外链引用"),
            value: image.url,
        },
        {
            label: "Markdown",
            hint: t("用于 Markdown 编辑器、笔记和 Issue"),
            value: `![${alt.value}](${image.url})`,
        },
        {
            label: "HTML",
            hint: t("嵌入网页或富文本内容"),
            value: `<img src="${image.url}" alt="${alt.value}">`,
        },
        {
            label: "BBCode",
            hint: t("用于论坛发帖"),
            value: `[img]${image.url}[/img]`,
        },
        {
            label: t("缩略图"),
            hint: t("尺寸更小的预览图，加载更快"),
            value: image.thumbUrl,
        },
    ];
});

watch(
    () => props.image,
    (image) => {
        name.value = image?.name ?? "";
        albumId.value = image?.albumId ?? "none";
    },
    { immediate: true },
);

watch(
    () => Boolean(props.image),
    async (open) => {
        if (!import.meta.client) return;
        document.body.style.overflow = open ? "hidden" : "";
        if (!open) {
            previousFocus?.focus();
            previousFocus = null;
            return;
        }
        previousFocus =
            document.activeElement instanceof HTMLElement
                ? document.activeElement
                : null;
        await nextTick();
        closeButton.value?.focus();
    },
);

function saveName() {
    if (!props.image) return;
    const value = name.value.trim();
    if (!value || value === props.image.name) {
        name.value = props.image.name;
        return;
    }
    emit("update", { name: value });
}

function changeAlbum(event: Event) {
    const value = (event.target as HTMLSelectElement).value;
    albumId.value = value;
    emit("update", { albumId: value === "none" ? null : value });
}

function copyLink(label: string, text: string) {
    copiedLabel.value = label;
    if (copiedTimer) clearTimeout(copiedTimer);
    copiedTimer = setTimeout(() => {
        copiedLabel.value = "";
        copiedTimer = null;
    }, 1600);
    emit("copy", text);
}

function onKey(event: KeyboardEvent) {
    if (event.key === "Escape") {
        emit("close");
        return;
    }
    if (event.key !== "Tab" || !modal.value) return;

    const focusables = Array.from(
        modal.value.querySelectorAll<HTMLElement>(
            'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
    );
    if (!focusables.length) return;

    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
    }
}

onMounted(() => window.addEventListener("keydown", onKey));
onBeforeUnmount(() => {
    window.removeEventListener("keydown", onKey);
    document.body.style.overflow = "";
    if (copiedTimer) clearTimeout(copiedTimer);
});
</script>

<template>
    <template v-if="image">
        <div class="image-modal-layer" @click.self="emit('close')">
            <section
                ref="modal"
                class="image-modal"
                role="dialog"
                aria-modal="true"
                aria-labelledby="image-modal-title"
            >
                <header class="image-modal__head">
                    <div class="image-modal__title">
                        <h2 id="image-modal-title">{{ image.name }}</h2>
                        <p>
                            {{ image.width }} × {{ image.height }}
                            <span>·</span>
                            {{ formatBytes(image.size) }}
                            <span>·</span>
                            {{ image.mime.replace("image/", "").toUpperCase() }}
                        </p>
                    </div>
                    <button
                        ref="closeButton"
                        class="c-btn c-btn--ghost c-btn--sm"
                        type="button"
                        :aria-label="t('关闭图片详情')"
                        @click="emit('close')"
                    >
                        ✕
                    </button>
                </header>

                <div class="image-modal__body">
                    <div class="image-modal__media">
                        <div class="image-modal__preview">
                            <img
                                :src="image.url"
                                :alt="image.name"
                                :width="image.width"
                                :height="image.height"
                            />
                        </div>

                        <dl class="image-modal__facts">
                            <div v-if="image.ownerName">
                                <dt>{{ t("上传者") }}</dt>
                                <dd>{{ image.ownerName }}</dd>
                            </div>
                            <div v-if="image.storageName">
                                <dt>{{ t("存储") }}</dt>
                                <dd>{{ storageLabel(image.storageName) }}</dd>
                            </div>
                            <div>
                                <dt>{{ t("上传", undefined, "when") }}</dt>
                                <dd>{{ formatDate(image.createdAt, locale) }}</dd>
                            </div>
                        </dl>
                    </div>

                    <div class="image-modal__side">
                        <div class="image-modal__group">
                            <label class="c-field">
                                <span class="c-label">{{ t("文件名") }}</span>
                                <input
                                    v-model="name"
                                    class="c-input"
                                    maxlength="120"
                                    @blur="saveName"
                                    @keydown.enter.prevent="
                                        (
                                            $event.target as HTMLInputElement
                                        ).blur()
                                    "
                                />
                            </label>
                            <label class="c-field">
                                <span class="c-label">{{ t("相册", undefined, "field") }}</span>
                                <select
                                    class="c-select"
                                    :value="albumId"
                                    @change="changeAlbum"
                                >
                                    <option value="none">{{ t("未分类") }}</option>
                                    <option
                                        v-for="album in albums"
                                        :key="album.id"
                                        :value="album.id"
                                    >
                                        {{ album.name }}
                                    </option>
                                </select>
                            </label>
                        </div>

                        <div class="image-modal__group">
                            <div class="image-modal__group-head">
                                <h3>{{ t("链接格式") }}</h3>
                                <span>{{ t("点击任意一项即可复制") }}</span>
                            </div>
                            <button
                                v-for="link in links"
                                :key="link.label"
                                class="link-card"
                                :class="{
                                    'is-copied': copiedLabel === link.label,
                                }"
                                type="button"
                                @click="copyLink(link.label, link.value)"
                            >
                                <span class="link-card__head">
                                    <strong>{{ link.label }}</strong>
                                    <span class="link-card__hint">{{
                                        link.hint
                                    }}</span>
                                    <span class="link-card__action">{{
                                        copiedLabel === link.label
                                            ? t("已复制")
                                            : t("复制")
                                    }}</span>
                                </span>
                                <code>{{ link.value }}</code>
                            </button>
                        </div>

                        <div class="image-modal__group">
                            <h3>{{ t("打开") }}</h3>
                            <a
                                class="c-btn c-btn--sm"
                                :href="image.url"
                                target="_blank"
                                rel="noreferrer"
                                >{{ t("新标签打开原图 ↗") }}</a
                            >
                        </div>
                    </div>
                </div>

                <footer class="image-modal__foot">
                    <button
                        class="c-btn c-btn--danger"
                        type="button"
                        @click="emit('delete')"
                    >
                        {{ t("删除图片") }}
                    </button>
                    <button
                        class="c-btn c-btn--primary"
                        type="button"
                        @click="emit('close')"
                    >
                        {{ t("完成") }}
                    </button>
                </footer>
            </section>
        </div>
    </template>
</template>
