<script setup lang="ts">
import "~/assets/app.css";
import type {
    AlbumView,
    ConsoleView,
    ImageView,
    SessionView,
    SettingsView,
    SiteView,
    StatsView,
    StorageStrategyView,
    ToastItem,
    TokenView,
    UploadOptions,
    UserView,
} from "~~/shared/types";
import { APP_VERSION } from "~~/shared/site";

interface ImagePage {
    items: ImageView[];
    total: number;
    page: number;
    limit: number;
}

interface UploadResponse {
    data: ImageView[];
    errors: string[];
}

const session = await useFetch<SessionView>("/api/auth/session");
if (!session.data.value?.authenticated || !session.data.value.user) {
    await navigateTo(`/?next=${encodeURIComponent("/app")}`);
}
const siteQuery = await useFetch<SiteView>("/api/site");
const optionsQuery = await useFetch<UploadOptions>("/api/options");

const siteInfo = ref<SiteView | null>(siteQuery.data.value ?? null);
const optionsInfo = ref<UploadOptions | null>(optionsQuery.data.value ?? null);
const albums = ref<AlbumView[]>([]);
const images = ref<ImageView[]>([]);
const total = ref(0);
const page = ref(1);
const pageSize = 24;
const tokens = ref<TokenView[]>([]);
const users = ref<UserView[]>([]);
const strategies = ref<StorageStrategyView[]>([]);
const settings = ref<SettingsView | null>(null);
const stats = ref<StatsView>({
    images: 0,
    albums: 0,
    tokens: 0,
    users: 0,
    strategies: 0,
    bytes: 0,
    latest: null,
    quotaBytes: null,
});
const activeView = ref<ConsoleView>("dashboard");
const activeAlbum = ref("all");
const search = ref("");
const order = ref<"new" | "old">("new");
const loading = ref(true);
const uploading = ref(false);
const progress = ref(0);
const uploadCount = ref(0);
const avatarBusy = ref(false);
const detailImage = ref<ImageView | null>(null);
const selected = ref<string[]>([]);
const toasts = ref<ToastItem[]>([]);
const freshToken = ref("");
const origin = ref("");
const usersPanel = ref<{ reset: () => void } | null>(null);
const storagePanel = ref<{ reset: () => void } | null>(null);
let toastSeq = 0;
let searchTimer: ReturnType<typeof setTimeout> | null = null;
let stopSearch: (() => void) | null = null;

const currentUser = computed(() => session.data.value?.user ?? null);
const isAdmin = computed(() => currentUser.value?.role === "admin");
const displayName = computed(() => currentUser.value?.displayName || "用户");
const username = computed(() => currentUser.value?.username || "");
const sessionName = computed(() => currentUser.value?.displayName || "用户");
const siteName = computed(
    () =>
        siteInfo.value?.siteName || session.data.value?.siteName || "Vantapix",
);
const storageName = computed(
    () =>
        settings.value?.storageName ||
        currentUser.value?.storageName ||
        (siteInfo.value?.storageMode === "netlify"
            ? "Netlify Blobs"
            : "本地磁盘"),
);
const defaultPassword = computed(() =>
    Boolean(session.data.value?.usingDefaultPassword),
);
const totalPages = computed(() =>
    Math.max(1, Math.ceil(total.value / pageSize)),
);
const uploadLimits = computed(
    () =>
        optionsInfo.value || {
            maxFileBytes: 25 * 1024 * 1024,
            maxBatchBytes: 100 * 1024 * 1024,
            maxFilesPerUpload: 20,
            thumbnailWidth: 640,
            allowedFormats: ["jpeg", "png", "webp", "gif", "avif"],
        },
);
const accept = computed(() =>
    uploadLimits.value.allowedFormats
        .map((format) => (format === "jpg" ? "image/jpeg" : `image/${format}`))
        .join(","),
);
const viewTitle = computed(() => {
    if (activeView.value === "dashboard") return "概览";
    if (activeView.value === "users") return "用户";
    if (activeView.value === "storage") return "存储策略";
    if (activeView.value === "settings") return "系统设置";
    if (activeView.value === "tokens") return "API 令牌";
    if (activeView.value === "about") return "关于";
    if (activeView.value === "account") return "账户";
    if (activeView.value === "albums") return "相册";
    return activeAlbum.value === "all"
        ? "全部图片"
        : activeAlbum.value === "none"
          ? "未分类"
          : albums.value.find((album) => album.id === activeAlbum.value)
                ?.name || "图库";
});
const activeAlbumName = computed(() => viewTitle.value);
const topbarSub = computed(() => {
    if (activeView.value === "users")
        return `${users.value.length} 个账号 · 角色与配额`;
    if (activeView.value === "storage")
        return siteInfo.value?.storageMode === "netlify"
            ? "Netlify Blobs · 默认存储"
            : `${strategies.value.length} 个本地策略`;
    if (activeView.value === "settings") return "站点信息、上传限制与默认存储";
    if (activeView.value === "tokens") return `${tokens.value.length} 个令牌`;
    if (activeView.value === "albums") return `${albums.value.length} 个相册`;
    if (activeView.value === "about") return `v${APP_VERSION} · 开发者信息`;
    if (activeView.value === "account") return `@${username.value}`;
    return `${stats.value.images} 张图片 · ${formatBytes(stats.value.bytes)} · ${storageName.value}`;
});

useHead({
    title: () => `控制台 · ${siteName.value}`,
    bodyAttrs: { class: "console-body" },
});

function notify(text: string, tone: "ok" | "error" = "ok") {
    const id = ++toastSeq;
    toasts.value.push({ id, text, tone });
    window.setTimeout(() => dismiss(id), 3600);
}

function dismiss(id: number) {
    toasts.value = toasts.value.filter((toast) => toast.id !== id);
}

async function loadLibrary() {
    loading.value = true;
    try {
        const result = await $fetch<ImagePage>("/api/images", {
            query: {
                page: page.value,
                limit: pageSize,
                search: search.value,
                album: activeAlbum.value,
                order: order.value,
            },
        });
        images.value = result.items;
        total.value = result.total;
        if (
            detailImage.value &&
            !result.items.some((image) => image.id === detailImage.value?.id)
        ) {
            detailImage.value = null;
        }
    } catch (reason) {
        notify(apiMessage(reason, "图库读取失败。"), "error");
    } finally {
        loading.value = false;
    }
}

async function loadAlbums() {
    try {
        albums.value = await $fetch<AlbumView[]>("/api/albums");
    } catch (reason) {
        notify(apiMessage(reason, "相册读取失败。"), "error");
    }
}

async function loadStats() {
    try {
        stats.value = await $fetch<StatsView>("/api/stats");
    } catch {
        // The counters are not a reason to block the page.
    }
}

async function loadTokens() {
    try {
        tokens.value = await $fetch<TokenView[]>("/api/tokens");
    } catch (reason) {
        notify(apiMessage(reason, "令牌读取失败。"), "error");
    }
}

async function loadUsers() {
    if (!isAdmin.value) return;
    try {
        users.value = await $fetch<UserView[]>("/api/users");
    } catch (reason) {
        notify(apiMessage(reason, "用户读取失败。"), "error");
    }
}

async function loadStrategies() {
    if (!isAdmin.value) return;
    try {
        strategies.value = await $fetch<StorageStrategyView[]>("/api/storage");
    } catch (reason) {
        notify(apiMessage(reason, "存储策略读取失败。"), "error");
    }
}

async function loadSettings() {
    if (!isAdmin.value) return;
    try {
        settings.value = await $fetch<SettingsView>("/api/settings");
        siteInfo.value = await $fetch<SiteView>("/api/site");
        optionsInfo.value = await $fetch<UploadOptions>("/api/options");
    } catch (reason) {
        notify(apiMessage(reason, "设置读取失败。"), "error");
    }
}

async function loadSite() {
    try {
        siteInfo.value = await $fetch<SiteView>("/api/site");
        optionsInfo.value = await $fetch<UploadOptions>("/api/options");
    } catch {
        // The site name falls back to the session value.
    }
}

async function refreshAll() {
    await Promise.all([loadAlbums(), loadStats(), loadLibrary()]);
}

async function refreshCurrent() {
    if (activeView.value === "users") return loadUsers();
    if (activeView.value === "storage") return loadStrategies();
    if (activeView.value === "settings") return loadSettings();
    if (activeView.value === "tokens") return loadTokens();
    if (activeView.value === "albums") return loadAlbums();
    if (activeView.value === "about" || activeView.value === "account")
        return loadSite();
    return refreshAll();
}

function pickAlbum(id: string) {
    activeAlbum.value = id;
    activeView.value = "library";
    page.value = 1;
    selected.value = [];
    loadLibrary();
}

function navigate(view: ConsoleView) {
    if (
        (view === "users" || view === "storage" || view === "settings") &&
        !isAdmin.value
    )
        return;
    activeView.value = view;
    selected.value = [];
    if (view === "library") loadLibrary();
    if (view === "albums") loadAlbums();
    if (view === "users") {
        loadUsers();
        if (!strategies.value.length) loadStrategies();
    }
    if (view === "storage") loadStrategies();
    if (view === "settings") {
        loadSettings();
        if (!strategies.value.length) loadStrategies();
    }
    if (view === "tokens") loadTokens();
    if (view === "dashboard") refreshAll();
}

function onSearch() {
    if (searchTimer) clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
        page.value = 1;
        selected.value = [];
        loadLibrary();
    }, 240);
}

onMounted(async () => {
    origin.value = window.location.origin;
    await Promise.all([refreshAll(), loadSite()]);
    stopSearch = watch(search, onSearch);
    window.addEventListener("paste", onPaste);
});
onBeforeUnmount(() => {
    stopSearch?.();
    if (searchTimer) clearTimeout(searchTimer);
    window.removeEventListener("paste", onPaste);
});

watch(isAdmin, (value) => {
    if (
        !value &&
        (activeView.value === "users" ||
            activeView.value === "storage" ||
            activeView.value === "settings")
    ) {
        activeView.value = "dashboard";
    }
});

watch(
    () => session.data.value?.authenticated,
    (value) => {
        if (!value) navigateTo("/");
    },
);

function onPaste(event: ClipboardEvent) {
    if (activeView.value !== "library") return;
    const target = event.target as HTMLElement | null;
    if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return;
    const files = Array.from(event.clipboardData?.files ?? []).filter((file) =>
        file.type.startsWith("image/"),
    );
    if (!files.length) return;
    event.preventDefault();
    uploadFiles(files);
}

function validate(files: File[]): string | null {
    const limits = uploadLimits.value;
    if (files.length > limits.maxFilesPerUpload)
        return `一次最多 ${limits.maxFilesPerUpload} 张图片。`;
    const tooBig = files.find((file) => file.size > limits.maxFileBytes);
    if (tooBig)
        return `${tooBig.name} 超过 ${formatBytes(limits.maxFileBytes)}。`;
    const totalBytes = files.reduce((sum, file) => sum + file.size, 0);
    if (totalBytes > limits.maxBatchBytes)
        return `这批文件超过 ${formatBytes(limits.maxBatchBytes)}。`;
    if (!files.length) return "没有可上传的图片。";
    return null;
}

async function uploadFiles(files: File[]) {
    if (uploading.value) return;
    const problem = validate(files);
    if (problem) {
        notify(problem, "error");
        return;
    }

    uploading.value = true;
    progress.value = 0;
    uploadCount.value = files.length;
    const form = new FormData();
    for (const file of files) form.append("files", file, file.name);
    if (activeAlbum.value !== "all" && activeAlbum.value !== "none")
        form.append("albumId", activeAlbum.value);

    const xhr = new XMLHttpRequest();
    const { promise, resolve, reject } =
        Promise.withResolvers<UploadResponse>();
    xhr.open("POST", "/api/images/upload");
    xhr.upload.onprogress = (event) => {
        if (event.lengthComputable)
            progress.value = Math.round((event.loaded / event.total) * 100);
    };
    xhr.onload = () => {
        let body: unknown = null;
        try {
            body = JSON.parse(xhr.responseText);
        } catch {
            body = null;
        }
        if (xhr.status >= 200 && xhr.status < 300 && body)
            resolve(body as UploadResponse);
        else reject(new Error(apiMessage(body, `上传失败（${xhr.status}）。`)));
    };
    xhr.onerror = () => reject(new Error("上传失败，检查网络后重试。"));
    xhr.send(form);

    try {
        const result = await promise;
        progress.value = 100;
        await refreshAll();
        if (result.data[0]) detailImage.value = result.data[0];
        notify(`已上传 ${result.data.length} 张图片。`);
        if (result.errors.length)
            notify(result.errors[0] || "部分文件没有上传。", "error");
    } catch (reason) {
        notify(
            reason instanceof Error ? reason.message : "上传失败。",
            "error",
        );
    } finally {
        uploading.value = false;
        window.setTimeout(() => {
            progress.value = 0;
            uploadCount.value = 0;
        }, 500);
    }
}

async function copy(text: string) {
    try {
        await navigator.clipboard.writeText(text);
        notify("已复制到剪贴板。");
        return;
    } catch {
        const field = document.createElement("textarea");
        field.value = text;
        field.style.position = "fixed";
        field.style.opacity = "0";
        document.body.append(field);
        field.select();
        const copied = document.execCommand("copy");
        field.remove();
        notify(
            copied ? "已复制到剪贴板。" : "浏览器没有允许复制，请手动选择。",
            copied ? "ok" : "error",
        );
    }
}

function isSelected(id: string): boolean {
    return selected.value.includes(id);
}

function toggleSelect(id: string) {
    selected.value = isSelected(id)
        ? selected.value.filter((item) => item !== id)
        : [...selected.value, id];
}

function clearSelection() {
    selected.value = [];
}

async function copySelected() {
    const links = images.value
        .filter((image) => isSelected(image.id))
        .map((image) => image.url);
    if (!links.length) return;
    await copy(links.join("\n"));
}

async function deleteSelected() {
    if (!selected.value.length) return;
    if (
        !window.confirm(
            `删除选中的 ${selected.value.length} 张图片？原图会从磁盘移除。`,
        )
    )
        return;
    try {
        await $fetch("/api/images/bulk-delete", {
            method: "POST",
            body: { ids: selected.value },
        });
        notify(`已删除 ${selected.value.length} 张图片。`);
        selected.value = [];
        detailImage.value = null;
        await refreshAll();
    } catch (reason) {
        notify(apiMessage(reason, "删除失败。"), "error");
    }
}

async function moveSelected(event: Event) {
    const value = (event.target as HTMLSelectElement).value;
    if (!selected.value.length || !value) return;
    try {
        await $fetch("/api/images/bulk-album", {
            method: "POST",
            body: {
                ids: selected.value,
                albumId: value === "none" ? null : value,
            },
        });
        notify("图片已移动到相册。");
        selected.value = [];
        await refreshAll();
    } catch (reason) {
        notify(apiMessage(reason, "移动失败。"), "error");
    }
    (event.target as HTMLSelectElement).value = "";
}

async function saveImage(patch: { name?: string; albumId?: string | null }) {
    if (!detailImage.value) return;
    try {
        const updated = await $fetch<ImageView>(
            `/api/images/${detailImage.value.id}`,
            { method: "PATCH", body: patch },
        );
        const index = images.value.findIndex(
            (image) => image.id === updated.id,
        );
        if (index >= 0) images.value[index] = updated;
        detailImage.value = updated;
        await loadAlbums();
        notify("已保存。");
    } catch (reason) {
        notify(apiMessage(reason, "保存失败。"), "error");
    }
}

async function deleteCurrent() {
    if (!detailImage.value) return;
    if (!window.confirm("删除这张图片？原图会从磁盘移除。")) return;
    try {
        await $fetch(`/api/images/${detailImage.value.id}`, {
            method: "DELETE",
        });
        detailImage.value = null;
        selected.value = [];
        notify("图片已删除。");
        await refreshAll();
    } catch (reason) {
        notify(apiMessage(reason, "删除失败。"), "error");
    }
}

async function createAlbum(name: string) {
    try {
        await $fetch("/api/albums", { method: "POST", body: { name } });
        notify(`已创建相册「${name}」。`);
        await Promise.all([loadAlbums(), loadStats()]);
    } catch (reason) {
        notify(apiMessage(reason, "创建相册失败。"), "error");
    }
}

async function renameAlbum(id: string, name: string) {
    try {
        await $fetch(`/api/albums/${id}`, { method: "PATCH", body: { name } });
        notify("相册已重命名。");
        await loadAlbums();
    } catch (reason) {
        notify(apiMessage(reason, "重命名失败。"), "error");
    }
}

async function deleteAlbum(album: AlbumView) {
    if (!window.confirm(`删除相册「${album.name}」？里面的图片会移到未分类。`))
        return;
    try {
        await $fetch(`/api/albums/${album.id}`, { method: "DELETE" });
        notify("相册已删除，图片已移到未分类。");
        if (activeAlbum.value === album.id) activeAlbum.value = "all";
        await refreshAll();
    } catch (reason) {
        notify(apiMessage(reason, "删除相册失败。"), "error");
    }
}

async function createToken(name: string) {
    try {
        const result = await $fetch<{ token: string }>("/api/tokens", {
            method: "POST",
            body: { name },
        });
        freshToken.value = result.token;
        notify("令牌已创建，复制后关闭提示。");
        await Promise.all([loadTokens(), loadStats()]);
    } catch (reason) {
        notify(apiMessage(reason, "创建令牌失败。"), "error");
    }
}

async function revokeToken(token: TokenView) {
    if (!window.confirm(`撤销令牌「${token.name}」？使用它的脚本会立即失效。`))
        return;
    try {
        await $fetch(`/api/tokens/${token.id}`, { method: "DELETE" });
        notify("令牌已撤销。");
        await Promise.all([loadTokens(), loadStats()]);
    } catch (reason) {
        notify(apiMessage(reason, "撤销失败。"), "error");
    }
}

async function createUser(payload: Record<string, unknown>) {
    try {
        await $fetch("/api/users", { method: "POST", body: payload });
        notify("用户已创建。");
        usersPanel.value?.reset();
        await Promise.all([loadUsers(), loadStats()]);
    } catch (reason) {
        notify(apiMessage(reason, "创建用户失败。"), "error");
    }
}

async function updateUser(id: string, payload: Record<string, unknown>) {
    try {
        await $fetch(`/api/users/${id}`, { method: "PATCH", body: payload });
        notify("用户已保存。");
        usersPanel.value?.reset();
        await Promise.all([loadUsers(), loadStats()]);
        if (id === currentUser.value?.id) await session.refresh();
    } catch (reason) {
        notify(apiMessage(reason, "保存用户失败。"), "error");
    }
}

async function deleteUser(user: UserView) {
    if (!window.confirm(`删除用户 @${user.username}？`)) return;
    try {
        await $fetch(`/api/users/${user.id}`, { method: "DELETE" });
        notify("用户已删除。");
        await Promise.all([loadUsers(), loadStats()]);
    } catch (reason) {
        notify(apiMessage(reason, "删除用户失败。"), "error");
    }
}

async function createStrategy(payload: Record<string, unknown>) {
    try {
        await $fetch("/api/storage", { method: "POST", body: payload });
        notify("存储策略已创建。");
        storagePanel.value?.reset();
        await Promise.all([loadStrategies(), loadStats()]);
    } catch (reason) {
        notify(apiMessage(reason, "创建存储策略失败。"), "error");
    }
}

async function updateStrategy(id: string, payload: Record<string, unknown>) {
    try {
        await $fetch(`/api/storage/${id}`, { method: "PATCH", body: payload });
        notify("存储策略已保存。");
        storagePanel.value?.reset();
        await Promise.all([loadStrategies(), loadSettings()]);
    } catch (reason) {
        notify(apiMessage(reason, "保存存储策略失败。"), "error");
    }
}

async function deleteStrategy(strategy: StorageStrategyView) {
    if (!window.confirm(`删除存储策略「${strategy.name}」？`)) return;
    try {
        await $fetch(`/api/storage/${strategy.id}`, { method: "DELETE" });
        notify("存储策略已删除。");
        await Promise.all([loadStrategies(), loadStats()]);
    } catch (reason) {
        notify(apiMessage(reason, "删除存储策略失败。"), "error");
    }
}

async function setDefaultStrategy(strategy: StorageStrategyView) {
    try {
        settings.value = await $fetch<SettingsView>("/api/settings", {
            method: "PATCH",
            body: { storageId: strategy.id },
        });
        notify(`默认存储已切换为「${strategy.name}」。`);
        await Promise.all([loadStrategies(), loadSettings()]);
        await session.refresh();
    } catch (reason) {
        notify(apiMessage(reason, "切换默认存储失败。"), "error");
    }
}

async function saveSettings(payload: Record<string, unknown>) {
    try {
        settings.value = await $fetch<SettingsView>("/api/settings", {
            method: "PATCH",
            body: payload,
        });
        siteInfo.value = await $fetch<SiteView>("/api/site");
        optionsInfo.value = await $fetch<UploadOptions>("/api/options");
        notify("设置已保存。");
        await Promise.all([loadStrategies(), session.refresh()]);
    } catch (reason) {
        notify(apiMessage(reason, "保存设置失败。"), "error");
    }
}

async function changePassword(payload: { current: string; next: string }) {
    try {
        await $fetch("/api/auth/password", { method: "POST", body: payload });
        notify("密码已更新。");
        await session.refresh();
    } catch (reason) {
        notify(apiMessage(reason, "修改密码失败。"), "error");
    }
}

async function updateProfile(payload: {
    username: string;
    displayName: string;
}) {
    try {
        await $fetch("/api/auth/profile", { method: "PATCH", body: payload });
        notify("资料已保存。");
        await session.refresh();
        if (isAdmin.value) await loadUsers();
    } catch (reason) {
        notify(apiMessage(reason, "保存资料失败。"), "error");
    }
}

async function uploadAvatar(file: File) {
    if (avatarBusy.value) return;
    avatarBusy.value = true;
    try {
        const form = new FormData();
        form.append("file", file, file.name);
        await $fetch("/api/auth/avatar", { method: "POST", body: form });
        notify("头像已更新。");
        await session.refresh();
        if (isAdmin.value) await loadUsers();
    } catch (reason) {
        notify(apiMessage(reason, "头像上传失败。"), "error");
    } finally {
        avatarBusy.value = false;
    }
}

async function removeAvatar() {
    if (avatarBusy.value) return;
    avatarBusy.value = true;
    try {
        await $fetch("/api/auth/avatar", { method: "DELETE" });
        notify("头像已移除。");
        await session.refresh();
        if (isAdmin.value) await loadUsers();
    } catch (reason) {
        notify(apiMessage(reason, "移除头像失败。"), "error");
    } finally {
        avatarBusy.value = false;
    }
}

async function logout() {
    await $fetch("/api/auth/logout", { method: "POST" });
    await navigateTo("/");
}

function changePage(delta: number) {
    const next = Math.min(totalPages.value, Math.max(1, page.value + delta));
    if (next === page.value) return;
    page.value = next;
    selected.value = [];
    loadLibrary();
}
</script>

<template>
    <div class="console-shell">
        <AppSidebar
            :active-view="activeView"
            :albums="albums"
            :active-album="activeAlbum"
            :image-count="stats.images"
            :bytes="stats.bytes"
            :session-name="sessionName"
            :username="username"
            :avatar-url="currentUser?.avatarUrl || null"
            :role="currentUser?.role || 'user'"
            :site-name="siteName"
            :storage-name="storageName"
            :user-count="stats.users"
            :quota-bytes="stats.quotaBytes"
            @navigate="navigate"
            @pick-album="pickAlbum"
            @account="navigate('account')"
            @logout="logout"
        />

        <main class="console-main">
            <header class="console-topbar">
                <div>
                    <h1>{{ viewTitle }}</h1>
                    <span class="console-topbar__sub">{{ topbarSub }}</span>
                </div>
                <div class="console-topbar__actions">
                    <button
                        class="c-btn c-btn--sm"
                        type="button"
                        @click="refreshCurrent"
                    >
                        刷新
                    </button>
                </div>
                <label v-if="activeView === 'library'" class="console-search">
                    <svg
                        class="c-icon"
                        viewBox="0 0 16 16"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.4"
                    >
                        <circle cx="7" cy="7" r="4.5" />
                        <path d="m10.5 10.5 3 3" />
                    </svg>
                    <input
                        v-model="search"
                        class="c-input"
                        type="search"
                        placeholder="搜索文件名"
                        aria-label="搜索文件名"
                    />
                </label>
            </header>

            <p v-if="defaultPassword" class="console-notice">
                当前账号仍在使用初始密码。
                <button
                    class="link-button"
                    type="button"
                    @click="navigate('account')"
                >
                    去账户修改 →
                </button>
            </p>

            <DashboardPanel
                v-if="activeView === 'dashboard'"
                :stats="stats"
                :images="images"
                :site-name="siteName"
                :display-name="displayName"
                :role="currentUser?.role || 'user'"
                @navigate="navigate"
                @open="detailImage = $event"
            />

            <template v-else-if="activeView === 'library'">
                <div class="console-content">
                    <UploadZone
                        :busy="uploading"
                        :progress="progress"
                        :album-name="activeAlbumName"
                        :count="uploadCount"
                        :max-file-bytes="uploadLimits.maxFileBytes"
                        :max-batch-bytes="uploadLimits.maxBatchBytes"
                        :max-files-per-upload="uploadLimits.maxFilesPerUpload"
                        :accept="accept"
                        @files="uploadFiles"
                    />

                    <div class="console-toolbar">
                        <button
                            class="c-btn c-btn--sm"
                            type="button"
                            @click="selected = images.map((image) => image.id)"
                        >
                            全选本页
                        </button>
                        <button
                            class="c-btn c-btn--sm"
                            type="button"
                            :disabled="!selected.length"
                            @click="clearSelection"
                        >
                            取消选择
                        </button>
                        <label class="c-field" style="min-width: 160px">
                            <select
                                class="c-select"
                                :value="order"
                                aria-label="排序"
                                @change="
                                    order = ($event.target as HTMLSelectElement)
                                        .value as 'new' | 'old';
                                    page = 1;
                                    loadLibrary();
                                "
                            >
                                <option value="new">最新优先</option>
                                <option value="old">最早优先</option>
                            </select>
                        </label>
                        <span class="console-toolbar__spacer" />
                        <span class="console-toolbar__count"
                            >{{ total }} 张 · 第 {{ page }} /
                            {{ totalPages }} 页</span
                        >
                    </div>

                    <div v-if="selected.length" class="console-bulkbar">
                        <span class="c-chip c-chip--ok"
                            >已选 {{ selected.length }} 张</span
                        >
                        <button
                            class="c-btn c-btn--sm"
                            type="button"
                            @click="copySelected"
                        >
                            复制直链
                        </button>
                        <select
                            class="c-select"
                            style="width: 160px"
                            aria-label="移动到相册"
                            @change="moveSelected"
                        >
                            <option value="">移到相册…</option>
                            <option value="none">未分类</option>
                            <option
                                v-for="album in albums"
                                :key="album.id"
                                :value="album.id"
                            >
                                {{ album.name }}
                            </option>
                        </select>
                        <button
                            class="c-btn c-btn--sm c-btn--danger"
                            type="button"
                            @click="deleteSelected"
                        >
                            删除选中
                        </button>
                    </div>

                    <div v-if="loading" class="console-empty">
                        <h2>正在读取磁盘…</h2>
                        <p>列出文件、缩略图和相册。</p>
                    </div>

                    <div v-else-if="images.length" class="console-gallery">
                        <ImageCard
                            v-for="image in images"
                            :key="image.id"
                            :image="image"
                            :selected="isSelected(image.id)"
                            @open="detailImage = image"
                            @toggle="toggleSelect(image.id)"
                            @copy="copy"
                        />
                    </div>

                    <div v-else class="console-empty">
                        <h2>
                            {{
                                search || activeAlbum !== "all"
                                    ? "这里还没有图片"
                                    : "把第一张图片拖进来"
                            }}
                        </h2>
                        <p>
                            {{
                                search || activeAlbum !== "all"
                                    ? "换个搜索词或相册，或者把图片拖到上面的上传区。"
                                    : "拖入、粘贴或点击上传。原图、缩略图和直链会一起准备好。"
                            }}
                        </p>
                    </div>

                    <div v-if="totalPages > 1" class="console-toolbar">
                        <button
                            class="c-btn c-btn--sm"
                            type="button"
                            :disabled="page <= 1"
                            @click="changePage(-1)"
                        >
                            上一页
                        </button>
                        <span class="console-toolbar__count"
                            >第 {{ page }} / {{ totalPages }} 页</span
                        >
                        <button
                            class="c-btn c-btn--sm"
                            type="button"
                            :disabled="page >= totalPages"
                            @click="changePage(1)"
                        >
                            下一页
                        </button>
                    </div>
                </div>
            </template>

            <AlbumsPanel
                v-else-if="activeView === 'albums'"
                :albums="albums"
                @create="createAlbum"
                @rename="renameAlbum"
                @delete="deleteAlbum"
                @open="pickAlbum"
            />

            <UsersPanel
                v-else-if="activeView === 'users' && isAdmin"
                ref="usersPanel"
                :users="users"
                :strategies="strategies"
                :current-user-id="currentUser?.id || ''"
                @create="createUser"
                @update="updateUser"
                @delete="deleteUser"
            />

            <StoragePanel
                v-else-if="activeView === 'storage' && isAdmin"
                ref="storagePanel"
                :strategies="strategies"
                :storage-mode="siteInfo?.storageMode || 'local'"
                @create="createStrategy"
                @update="updateStrategy"
                @delete="deleteStrategy"
                @set-default="setDefaultStrategy"
            />

            <SettingsPanel
                v-else-if="activeView === 'settings' && isAdmin"
                :settings="settings"
                :strategies="strategies"
                @save="saveSettings"
            />

            <AccountPanel
                v-else-if="activeView === 'account' && currentUser"
                :user="currentUser"
                :stats="stats"
                :avatar-busy="avatarBusy"
                @password="changePassword"
                @profile="updateProfile"
                @avatar="uploadAvatar"
                @avatar-remove="removeAvatar"
            />

            <TokensPanel
                v-else-if="activeView === 'tokens'"
                :tokens="tokens"
                :fresh-token="freshToken"
                :origin="origin"
                :max-file-bytes="uploadLimits.maxFileBytes"
                :max-batch-bytes="uploadLimits.maxBatchBytes"
                :max-files-per-upload="uploadLimits.maxFilesPerUpload"
                @create="createToken"
                @revoke="revokeToken"
                @copy="copy"
                @clear-fresh="freshToken = ''"
            />

            <AboutPanel
                v-else-if="activeView === 'about'"
                :site-name="siteName"
                :description="siteInfo?.description || ''"
                :icp="siteInfo?.icp || ''"
                :storage-mode="siteInfo?.storageMode || 'local'"
            />
        </main>

        <ImageDetailModal
            :image="detailImage"
            :albums="albums"
            @close="detailImage = null"
            @update="saveImage"
            @delete="deleteCurrent"
            @copy="copy"
        />

        <ToastStack :items="toasts" @dismiss="dismiss" />
    </div>
</template>
