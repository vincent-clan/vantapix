<script setup lang="ts">
import "~/assets/app.css";
import type { SessionView, SiteView } from "~~/shared/types";

const { t } = useI18n();
const route = useRoute();
const username = ref("admin");
const password = ref("");
const error = ref("");
const busy = ref(false);
const { data: session } = await useFetch<SessionView>("/api/auth/session");
const { data: site } = await useFetch<SiteView>("/api/site");

if (session.value?.authenticated) {
  await navigateTo("/app");
}

const siteName = computed(() => site.value?.siteName || "Vantapix");
const developer = computed(
  () =>
    site.value?.developer || {
      name: "Vincent-the-gamer",
      url: "https://github.com/Vincent-the-gamer",
    },
);
const next = computed(() => {
  const value = String(route.query.next || "/app");
  return value.startsWith("/") && !value.startsWith("//") ? value : "/app";
});

useHead({
  title: () => t("登录 {site}", { site: siteName.value }),
  bodyAttrs: { class: "console-body" },
});

async function submit() {
  if (busy.value) return;
  error.value = "";
  if (!username.value.trim()) {
    error.value = t("输入用户名。");
    return;
  }
  if (!password.value) {
    error.value = t("输入密码。");
    return;
  }
  busy.value = true;
  try {
    await $fetch("/api/auth/login", {
      method: "POST",
      body: { username: username.value.trim(), password: password.value },
    });
    await navigateTo(next.value);
  } catch (reason: unknown) {
    error.value = apiMessage(reason, t("账号或密码不正确。"));
  } finally {
    busy.value = false;
  }
}

function apiMessage(reason: unknown, fallback: string): string {
  const value = reason as {
    data?: { statusMessage?: string; message?: string };
    statusMessage?: string;
    message?: string;
  };
  return (
    value?.data?.statusMessage ||
    value?.statusMessage ||
    value?.data?.message ||
    value?.message ||
    fallback
  );
}
</script>

<template>
  <main class="console-login">
    <section class="console-login__intro">
      <a class="console-brand" href="/">
        <span class="console-brand__mark">V</span>
        <span class="console-brand__name"
          >{{ siteName }} <small>{{ t("self-hosted image host") }}</small></span
        >
      </a>

      <div class="console-login__copy">
        <p class="console-login__eyebrow">{{ t("SELF-HOSTED IMAGE HOST") }}</p>
        <h1>{{ t("登录 {site} 控制台。", { site: siteName }) }}</h1>
        <p>
          {{
            site?.description ||
            t(
              "管理图片、相册、用户、存储策略和站点设置。原图、缩略图与直链都留在自己的磁盘上。",
            )
          }}
        </p>

        <div class="login-preview" aria-hidden="true">
          <div class="login-preview__bar">
            <i /><i /><i />
            <span>{{ t("localhost:3000 / 概览") }}</span>
          </div>
          <div class="login-preview__body">
            <div class="login-preview__side">
              <span class="is-on">{{ t("概览") }}</span>
              <span>{{ t("图片") }}</span>
              <span>{{ t("相册") }}</span>
              <span>{{ t("用户") }}</span>
              <span>{{ t("存储") }}</span>
              <span>{{ t("设置") }}</span>
            </div>
            <div class="login-preview__main">
              <div class="login-preview__stats">
                <span><b>128</b>{{ t("图片") }}</span>
                <span><b>12</b>{{ t("相册") }}</span>
                <span><b>3</b>{{ t("用户") }}</span>
              </div>
              <div class="login-preview__thumbs">
                <img src="/demo/lx-06-640.webp" alt="" />
                <img src="/demo/lx-02-480.webp" alt="" />
                <img src="/demo/lx-15-480.webp" alt="" />
                <img src="/demo/lx-18-480.webp" alt="" />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="console-login__meta">
        <span>Nuxt 4</span>
        <span>Nitro</span>
        <span>Sharp</span>
        <a
          :href="developer.url"
          target="_blank"
          rel="noopener noreferrer"
          >{{ t("开发者 {name}", { name: developer.name }) }}</a
        >
        <LocaleSwitch />
      </div>
    </section>

    <section class="console-login__panel" aria-labelledby="login-title">
      <form class="login-form" @submit.prevent="submit">
        <div class="login-form__head">
          <p class="console-login__eyebrow">{{ t("CONSOLE ACCESS") }}</p>
          <h2 id="login-title">{{ t("账号登录") }}</h2>
          <p>{{ t("使用已有账号进入控制台。") }}</p>
        </div>

        <p v-if="error" class="login-form__error" role="alert">
          {{ error }}
        </p>

        <label class="c-field">
          <span class="c-label">{{ t("用户名") }}</span>
          <input
            v-model="username"
            class="c-input"
            type="text"
            autocomplete="username"
            autocapitalize="none"
            spellcheck="false"
            required
            autofocus
            placeholder="admin"
          />
        </label>

        <label class="c-field">
          <span class="c-label">{{ t("密码") }}</span>
          <input
            v-model="password"
            class="c-input"
            type="password"
            autocomplete="current-password"
            required
            :placeholder="t('输入密码')"
          />
        </label>

        <button
          class="c-btn c-btn--primary"
          type="submit"
          :disabled="busy"
        >
          {{ busy ? t("正在验证…") : t("进入控制台") }}
        </button>

        <p v-if="site?.registrationEnabled" class="login-form__switch">
          {{ t("还没有账号？") }}<a href="/register">{{ t("注册账号") }}</a>
        </p>

        <p class="login-form__hint">
          {{
            t(
              "初始管理员为 admin，密码来自 .env 中的 VANTAPIX_ADMIN_PASSWORD；首次登录后请在“账户”页面修改。",
            )
          }}
        </p>

        <div class="login-form__foot">
          <span>{{ siteName }} v{{ site?.version || "1.0.0" }}</span>
          <span v-if="site?.icp">{{ site.icp }}</span>
          <span v-else>{{
            site?.storageMode === "netlify"
              ? t("Netlify · Blobs")
              : t("自托管 · 本地磁盘")
          }}</span>
        </div>
      </form>
    </section>
  </main>
</template>
