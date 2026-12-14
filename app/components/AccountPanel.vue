<script setup lang="ts">
import type { SessionUser, StatsView } from "~~/shared/types";

const props = defineProps<{
  user: SessionUser;
  stats: StatsView;
}>();
const emit = defineEmits<{
  password: [payload: { current: string; next: string }];
}>();

const current = ref("");
const next = ref("");
const confirm = ref("");
const formError = ref("");

function submit() {
  formError.value = "";
  if (!current.value) {
    formError.value = "输入当前密码。";
    return;
  }
  if (next.value.length < 8) {
    formError.value = "新密码至少 8 个字符。";
    return;
  }
  if (next.value !== confirm.value) {
    formError.value = "两次输入的新密码不一致。";
    return;
  }
  emit("password", { current: current.value, next: next.value });
  current.value = "";
  next.value = "";
  confirm.value = "";
}
</script>

<template>
  <section class="console-content" aria-labelledby="account-title">
    <div class="console-section-head">
      <div>
        <h2 id="account-title">账户</h2>
        <p>
          当前登录的账号、配额和密码。修改密码后，其他浏览器里的旧会话仍会继续有效，直到退出。
        </p>
      </div>
    </div>

    <div class="account-grid">
      <section class="panel">
        <h3>账号信息</h3>
        <dl class="account-facts">
          <div>
            <dt>用户名</dt>
            <dd>@{{ user.username }}</dd>
          </div>
          <div>
            <dt>显示名称</dt>
            <dd>{{ user.displayName }}</dd>
          </div>
          <div>
            <dt>角色</dt>
            <dd>{{ user.role === "admin" ? "管理员" : "普通用户" }}</dd>
          </div>
          <div>
            <dt>存储策略</dt>
            <dd>{{ user.storageName }}</dd>
          </div>
          <div>
            <dt>已用空间</dt>
            <dd>{{ formatBytes(stats.bytes) }} · {{ stats.images }} 张图片</dd>
          </div>
          <div>
            <dt>配额</dt>
            <dd>
              {{
                user.quotaBytes === null ? "不限" : formatBytes(user.quotaBytes)
              }}
            </dd>
          </div>
        </dl>
      </section>

      <section class="panel">
        <h3>修改密码</h3>
        <form class="account-form" @submit.prevent="submit">
          <p v-if="formError" class="form-error" role="alert">
            {{ formError }}
          </p>
          <label class="c-field">
            <span class="c-label">当前密码</span>
            <input
              v-model="current"
              class="c-input"
              type="password"
              autocomplete="current-password"
              required
            />
          </label>
          <label class="c-field">
            <span class="c-label">新密码</span>
            <input
              v-model="next"
              class="c-input"
              type="password"
              autocomplete="new-password"
              minlength="8"
              required
            />
          </label>
          <label class="c-field">
            <span class="c-label">确认新密码</span>
            <input
              v-model="confirm"
              class="c-input"
              type="password"
              autocomplete="new-password"
              minlength="8"
              required
            />
          </label>
          <button class="c-btn c-btn--primary" type="submit">保存新密码</button>
        </form>
      </section>
    </div>
  </section>
</template>
