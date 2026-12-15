<script setup lang="ts">
import { APP_VERSION, DEVELOPER } from "~~/shared/site";
import type { StorageMode } from "~~/shared/types";

defineProps<{
  siteName: string;
  description: string;
  icp: string;
  storageMode?: StorageMode;
}>();
</script>

<template>
  <section class="console-content" aria-labelledby="about-title">
    <div class="console-section-head">
      <div>
        <h2 id="about-title">关于</h2>
        <p>
          {{
            description ||
            `${siteName} 是一个自有部署的图床控制台。功能、数据和账号都在自己的机器上。`
          }}
        </p>
      </div>
    </div>

    <div class="about-grid">
      <section class="panel about-card">
        <p class="console-kicker">DEVELOPER</p>
        <h3>Vincent-the-gamer</h3>
        <p>项目作者与维护者。问题、建议和部署反馈都走 GitHub。</p>
        <a
          class="about-link"
          :href="DEVELOPER.url"
          target="_blank"
          rel="noopener noreferrer"
          >{{ DEVELOPER.url }}</a
        >
      </section>

      <section class="panel">
        <h3>项目信息</h3>
        <dl class="account-facts">
          <div>
            <dt>版本</dt>
            <dd>v{{ APP_VERSION }}</dd>
          </div>
          <div>
            <dt>许可</dt>
            <dd>GPL-3.0</dd>
          </div>
          <div v-if="icp">
            <dt>ICP</dt>
            <dd>{{ icp }}</dd>
          </div>
          <div>
            <dt>运行时</dt>
            <dd>Nuxt 4 · Nitro</dd>
          </div>
          <div>
            <dt>图片处理</dt>
            <dd>Sharp</dd>
          </div>
          <div>
            <dt>存储</dt>
            <dd>
              {{
                storageMode === "netlify"
                  ? "Netlify Blobs"
                  : "本地磁盘策略"
              }}
            </dd>
          </div>
          <div>
            <dt>数据</dt>
            <dd>
              <template v-if="storageMode === 'netlify'">
                Netlify Blobs <code>db.json</code> + 图片与头像
              </template>
              <template v-else>
                <code>.data/db.json</code> + 原图目录
              </template>
            </dd>
          </div>
        </dl>
      </section>
    </div>
  </section>
</template>
