<script setup lang="ts">
const { locale, setLocale, t } = useI18n();
</script>

<template>
  <div class="locale-switch" role="group" :aria-label="t('切换语言')">
    <button
      type="button"
      :class="{ 'is-on': locale === 'en' }"
      :aria-pressed="locale === 'en'"
      @click="setLocale('en')"
    >
      EN
    </button>
    <button
      type="button"
      :class="{ 'is-on': locale === 'zh-CN' }"
      :aria-pressed="locale === 'zh-CN'"
      @click="setLocale('zh-CN')"
    >
      中文
    </button>
  </div>
</template>
