<script setup lang="ts">
import "~/assets/app.css";
import type { SessionView, SiteView } from "~~/shared/types";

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
  title: () => `登录 ${siteName.value}`,
  bodyAttrs: { class: "console-body" },
});

async function submit() {
  if (busy.value) return;
  error.value = "";
  if (!username.value.trim()) {
    error.value = "输入用户名。";
    return;
  }
  if (!password.value) {
    error.value = "输入密码。";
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
    error.value = apiMessage(reason, "账号或密码不正确。");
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
          >{{ siteName }} <small>self-hosted image host</small></span
        >
      </a>

      <div class="console-login__copy">
        <p class="console-login__eyebrow">SELF-HOSTED IMAGE HOST</p>
        <h1>
          登录 <span>{{ siteName }}</span
          ><br />控制台。
        </h1>
        <p>
          {{
            site?.description ||
            "管理图片、相册、用户、存储策略和站点设置。原图、缩略图与直链都留在自己的磁盘上。"
          }}
        </p>

        <div class="login-preview" aria-hidden="true">
          <div class="login-preview__bar">
            <i /><i /><i />
            <span>localhost:3000 / 概览</span>
          </div>
          <div class="login-preview__body">
            <div class="login-preview__side">
              <span class="is-on">概览</span>
              <span>图片</span>
              <span>相册</span>
              <span>用户</span>
              <span>存储</span>
              <span>设置</span>
            </div>
            <div class="login-preview__main">
              <div class="login-preview__stats">
                <span><b>128</b>图片</span>
                <span><b>12</b>相册</span>
                <span><b>3</b>用户</span>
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
          >开发者 {{ developer.name }}</a
        >
      </div>
    </section>

    <section class="console-login__panel" aria-labelledby="login-title">
      <form class="login-form" @submit.prevent="submit">
        <div class="login-form__head">
          <p class="console-login__eyebrow">CONSOLE ACCESS</p>
          <h2 id="login-title">账号登录</h2>
          <p>用管理员创建的账号进入控制台。</p>
        </div>

        <p v-if="error" class="login-form__error" role="alert">
          {{ error }}
        </p>

        <label class="c-field">
          <span class="c-label">用户名</span>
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
          <span class="c-label">密码</span>
          <input
            v-model="password"
            class="c-input"
            type="password"
            autocomplete="current-password"
            required
            placeholder="输入密码"
          />
        </label>

        <button
          class="c-btn c-btn--primary"
          type="submit"
          :disabled="busy"
        >
          {{ busy ? "正在验证…" : "进入控制台" }}
        </button>

        <p class="login-form__hint">
          初始管理员为 <code>admin</code>，密码来自
          <code>.env</code> 的
          <code>VANTAPIX_ADMIN_PASSWORD</code
          >。首次登录后点侧栏的“账户”修改。
        </p>

        <div class="login-form__foot">
          <span>{{ siteName }} v{{ site?.version || "1.0.0" }}</span>
          <span v-if="site?.icp">{{ site.icp }}</span>
          <span v-else>{{
            site?.storageMode === "netlify"
              ? "Netlify · Blobs"
              : "自托管 · 本地磁盘"
          }}</span>
        </div>
      </form>
    </section>
  </main>
</template>
