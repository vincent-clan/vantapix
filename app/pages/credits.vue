<script setup lang="ts">
import "~/assets/app.css";
const { t } = useI18n();
const photos: [string, string, string][] = [
  ["01", "1500530855697-b586d89ba3ee", "山谷公路"],
  ["02", "1501785888041-af3ef285b470", "高山湖泊"],
  ["03", "1470770841072-f978cf4d019e", "湖畔木屋"],
  ["04", "1507525428034-b723cf961d3e", "海岸日落"],
  ["05", "1519681393784-d120267933ba", "星空雪山"],
  ["06", "1447752875215-b2761acb3c5d", "森林木桥"],
  ["07", "1500534623283-312aade485b7", "日落山脊"],
  ["08", "1518837695005-2083093ee35b", "海面长浪"],
  ["09", "1464822759023-fed622ff2c3b", "雪山云海"],
  ["10", "1470252649378-9c29740c9fa8", "金色草坡"],
  ["11", "1482192596544-9eb780fc7f66", "雾中森林"],
  ["12", "1480714378408-67cf0d13bc1b", "城市傍晚"],
  ["13", "1493246507139-91e8fad9978e", "雪山倒影"],
  ["14", "1470071459604-3b5ec3a7fe05", "山谷云海"],
  ["15", "1433086966358-54859d0ed716", "瀑布石桥"],
  ["16", "1505765050516-f72dcac9c60e", "云雾雪山"],
  ["17", "1500534314209-a25ddb2bd429", "层叠山峦"],
  ["18", "1469474968028-56623f02e42e", "悬崖山脊"],
];

useHead({
  title: () => t("图片来源 · Vantapix"),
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
      <h1>{{ t("图片来源") }}</h1>
      <p>
        {{
          t(
            "登录页预览和示例图库里的 18 张照片来自 Unsplash，只作为图库、直链和嵌入界面的示例内容。它们不代表客户、用户或项目。照片版权属于各摄影师，使用受 Unsplash License 约束。",
          )
        }}
      </p>
      <ul class="credits-list">
        <li v-for="[number, id, subject] in photos" :key="id">
          <span>{{ number }} · {{ t(subject) }}</span>
          <a
            :href="`https://unsplash.com/photos/${id}`"
            target="_blank"
            rel="noreferrer"
            >unsplash.com/photos/{{ id }}</a
          >
        </li>
      </ul>
    </article>

    <footer class="legal-page__foot">
      <a href="/privacy">{{ t("隐私") }}</a>
      <a href="/terms">{{ t("条款") }}</a>
      <a href="/license">{{ t("许可") }}</a>
    </footer>
  </main>
</template>
