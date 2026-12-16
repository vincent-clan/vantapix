<script setup lang="ts">
import "~/assets/app.css";
const { t } = useI18n();
useHead({
  title: () => t("隐私 · Vantapix"),
  bodyAttrs: { class: "console-body" },
});
</script>

<template>
  <main class="legal-page">
    <header class="legal-page__head">
      <a class="console-brand" href="/"
        ><span class="console-brand__mark">V</span
        ><span class="console-brand__name"
          >Vantapix <small>{{ t("self-hosted image host") }}</small></span
        ></a
      >
      <LocaleSwitch />
      <a class="legal-page__back" href="/">{{ t("返回登录") }}</a>
    </header>

    <article class="legal-page__body">
      <h1>{{ t("隐私") }}</h1>
      <p>
        {{ t("Vantapix 是一个自托管程序。部署它的人就是运营者，图片、元数据和访问日志都在那台机器上。") }}
      </p>

      <h2>{{ t("这个程序收集什么") }}</h2>
      <p>
        {{
          t(
            "程序本身不接第三方分析、广告或追踪脚本。管理员登录会设置一个签名的会话 cookie；上传和图片地址会经过你的反向代理，代理可能记录 IP、时间和请求路径。",
          )
        }}
      </p>

      <h2>{{ t("图片是公开的") }}</h2>
      <p>
        {{
          t(
            "每张图片的直链都是公开地址。拿到 URL 的人可以打开它。不要把私密图片上传到公开实例；需要访问控制时，在反向代理或网络层加限制。",
          )
        }}
      </p>

      <h2>{{ t("密码与令牌") }}</h2>
      <p>
        {{
          t(
            "管理员密码来自环境变量，API 令牌只保存 SHA-256 哈希。会话 cookie 是 HttpOnly、SameSite=Lax；HTTPS 部署时加 Secure。",
          )
        }}
      </p>

      <h2>{{ t("删除", undefined, "heading") }}</h2>
      <p>
        {{
          t(
            "在控制台删除图片会同时删除原图和缩略图。删除相册不会删除图片。备份由部署者负责。",
          )
        }}
      </p>
    </article>

    <footer class="legal-page__foot">
      <a href="/terms">{{ t("条款") }}</a>
      <a href="/license">{{ t("许可") }}</a>
      <a href="/credits">{{ t("图片来源") }}</a>
    </footer>
  </main>
</template>
