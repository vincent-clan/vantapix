<script setup lang="ts">
import "~/assets/app.css";
import type { SessionView, SiteView } from "~~/shared/types";
import { apiMessage } from "~/utils/format";

const { t } = useI18n();
const username = ref("");
const displayName = ref("");
const password = ref("");
const confirmPassword = ref("");
const error = ref("");
const busy = ref(false);
const { data: session } = await useFetch<SessionView>("/api/auth/session");
const { data: site } = await useFetch<SiteView>("/api/site");

if (session.value?.authenticated) {
  await navigateTo("/app");
}

const siteName = computed(() => site.value?.siteName || "Vantapix");
const registrationEnabled = computed(
  () => site.value?.registrationEnabled === true,
);
const developer = computed(
  () =>
    site.value?.developer || {
      name: "Vincent-the-gamer",
      url: "https://github.com/Vincent-the-gamer",
    },
);

useHead({
  title: () => t("注册 {site}", { site: siteName.value }),
  bodyAttrs: { class: "console-body" },
});

async function submit() {
  if (busy.value) return;
  error.value = "";
  const cleanUsername = username.value.trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9_.-]{2,31}$/.test(cleanUsername)) {
    error.value = t(
      "用户名需为 3–32 位小写字母、数字、下划线、点或短横线。",
    );
    return;
  }
  if (password.value.length < 8) {
    error.value = t("密码至少 8 个字符。");
    return;
  }
  if (password.value !== confirmPassword.value) {
    error.value = t("两次输入的密码不一致。");
    return;
  }
  busy.value = true;
  try {
    await $fetch("/api/auth/register", {
      method: "POST",
      body: {
        username: cleanUsername,
        displayName: displayName.value.trim(),
        password: password.value,
      },
    });
    await navigateTo("/app");
  } catch (reason: unknown) {
    error.value = apiMessage(reason, t("注册失败，请稍后再试。"));
  } finally {
    busy.value = false;
  }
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
        <h1>{{ t("创建 {site} 账号。", { site: siteName }) }}</h1>
        <p>
          {{
            t(
              "注册后即可管理自己的图片、相册和 API 令牌。",
            )
          }}
        </p>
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

    <section class="console-login__panel" aria-labelledby="register-title">
      <form
        v-if="registrationEnabled"
        class="login-form"
        @submit.prevent="submit"
      >
        <div class="login-form__head">
          <p class="console-login__eyebrow">{{ t("PUBLIC REGISTRATION") }}</p>
          <h2 id="register-title">{{ t("注册账号") }}</h2>
          <p>{{ t("创建一个普通用户账号，注册后会自动登录。") }}</p>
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
            :placeholder="t('例如 studio-1')"
          />
        </label>

        <label class="c-field">
          <span class="c-label">{{ t("显示名称（可选）") }}</span>
          <input
            v-model="displayName"
            class="c-input"
            type="text"
            autocomplete="nickname"
            maxlength="48"
            :placeholder="t('例如 设计组')"
          />
        </label>

        <label class="c-field">
          <span class="c-label">{{ t("密码") }}</span>
          <input
            v-model="password"
            class="c-input"
            type="password"
            autocomplete="new-password"
            required
            minlength="8"
            :placeholder="t('至少 8 个字符')"
          />
        </label>

        <label class="c-field">
          <span class="c-label">{{ t("确认密码") }}</span>
          <input
            v-model="confirmPassword"
            class="c-input"
            type="password"
            autocomplete="new-password"
            required
            :placeholder="t('再次输入密码')"
          />
        </label>

        <button class="c-btn c-btn--primary" type="submit" :disabled="busy">
          {{ busy ? t("正在注册…") : t("注册并登录") }}
        </button>

        <p class="login-form__switch">
          {{ t("已有账号？") }}<a href="/">{{ t("返回登录") }}</a>
        </p>
      </form>

      <div v-else class="login-form">
        <div class="login-form__head">
          <p class="console-login__eyebrow">{{ t("PUBLIC REGISTRATION") }}</p>
          <h2 id="register-title">{{ t("暂时未开放注册") }}</h2>
          <p>
            {{ t("管理员尚未开启公开注册，请联系管理员创建账号。") }}
          </p>
        </div>
        <a class="c-btn c-btn--primary" href="/">{{ t("返回登录") }}</a>
      </div>
    </section>
  </main>
</template>
