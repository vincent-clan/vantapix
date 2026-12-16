<script setup lang="ts">
import "~/assets/app.css";
const { t } = useI18n();
useHead({
  title: () => t("条款 · Vantapix"),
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
      <h1>{{ t("条款") }}</h1>
      <p>
        {{
          t(
            "Vantapix 以 GPL-3.0 发布。它不是托管服务，也不替任何实例的运营者承担责任。",
          )
        }}
      </p>

      <h2>{{ t("软件") }}</h2>
      <p>
        {{
          t(
            "你可以运行、修改和分发它，条件见 GPL-3.0。软件按现状提供，没有可用性、数据保留或适销性的保证。",
          )
        }}
      </p>

      <h2>{{ t("你的实例") }}</h2>
      <p>
        {{
          t(
            "你负责服务器、域名、证书、备份和访问控制。上传内容的法律责任属于上传者和实例运营者。不要用公开实例存放违法内容或未经授权的他人作品。",
          )
        }}
      </p>

      <h2>{{ t("数据") }}</h2>
      <p>
        {{
          t(
            "图片在 .data/uploads，元数据在 .data/db.json。删除前请先备份。程序没有内置的异地复制或对象存储同步。",
          )
        }}
      </p>

      <h2>{{ t("没有托管承诺") }}</h2>
      <p>
        {{
          t(
            "这个仓库不提供公共上传端点。页面上的 localhost 地址只是部署示例；上线时换成你自己的域名。",
          )
        }}
      </p>
    </article>

    <footer class="legal-page__foot">
      <a href="/privacy">{{ t("隐私") }}</a>
      <a href="/license">{{ t("许可") }}</a>
      <a href="/credits">{{ t("图片来源") }}</a>
    </footer>
  </main>
</template>
