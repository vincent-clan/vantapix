<script setup lang="ts">
import "~/assets/app.css";
const { t } = useI18n();
useHead({
  title: () => t("许可 · Vantapix"),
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
      <h1>GPL-3.0</h1>
      <p>
        {{
          t(
            "Vantapix 以 GNU General Public License 第 3 版发布。你可以运行、研究、修改和再分发它；分发修改版时保留同样的许可和源代码提供义务。",
          )
        }}
      </p>
      <p>
        {{ t("软件按现状提供，不附带任何保证。完整条款以仓库根目录的许可文本为准。") }}
      </p>
      <p>
        <a class="legal-page__button" href="/gpl-3.0.txt">{{
          t("阅读完整 GPL-3.0 文本")
        }}</a>
      </p>
    </article>

    <footer class="legal-page__foot">
      <a href="/privacy">{{ t("隐私") }}</a>
      <a href="/terms">{{ t("条款") }}</a>
      <a href="/credits">{{ t("图片来源") }}</a>
    </footer>
  </main>
</template>
