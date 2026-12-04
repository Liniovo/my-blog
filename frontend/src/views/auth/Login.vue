<template>
  <div class="auth-page">
    <div class="auth-shell glass-card">
      <section class="auth-brand">
        <span class="section-kicker">Campus Blog Platform</span>
        <h1>欢迎回到工作台</h1>
        <p>登录后即可访问你的个人空间。</p>

        <div class="brand-metrics">
          <div class="brand-chip">
            <strong>前台</strong>
            <span>发现优质内容</span>
          </div>
          <div class="brand-chip">
            <strong>后台</strong>
            <span>管理数据看板</span>
          </div>
          <div class="brand-chip">
            <strong>主题</strong>
            <span>统一的视觉风格与页面层次</span>
          </div>
        </div>
      </section>

      <section class="auth-panel">
        <div class="panel-head">
          <h2>登录账号</h2>
          <p>输入用户名和密码，继续进入你的阅读、管理或创作空间。</p>
        </div>

        <el-form :model="form" :rules="rules" ref="formRef" label-width="0">
          <el-form-item prop="username">
            <el-input v-model="form.username" placeholder="用户名" prefix-icon="User" size="large" />
          </el-form-item>
          <el-form-item prop="password">
            <el-input v-model="form.password" type="password" placeholder="密码" prefix-icon="Lock" size="large" show-password @keyup.enter="handleLogin" />
          </el-form-item>
          <el-form-item>
            <el-button type="primary" size="large" class="submit-btn" :loading="loading" @click="handleLogin">登录</el-button>
          </el-form-item>
        </el-form>

        <div class="auth-footer">
          还没有账号？<router-link to="/register">立即注册</router-link>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useUserStore } from '../../stores/user'

const router = useRouter()
const userStore = useUserStore()
const formRef = ref()
const loading = ref(false)
const form = ref({ username: '', password: '' })

const rules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }]
}

const handleLogin = async () => {
  await formRef.value.validate()
  loading.value = true
  try {
    await userStore.login(form.value.username, form.value.password)
    ElMessage.success('登录成功')
    const user = userStore.user
    if (user.role === 1) router.push('/admin')
    else if (user.role === 2) router.push('/blogger')
    else router.push('/')
  } catch (error) {
    ElMessage.error(error?.message || '登录失败')
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.auth-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
}

.auth-shell {
  width: min(1080px, 100%);
  display: grid;
  grid-template-columns: minmax(0, 1.1fr) minmax(360px, 0.9fr);
  overflow: hidden;
}

.auth-brand {
  padding: 48px;
  background: linear-gradient(145deg, #111827 0%, #312e81 62%, #4f46e5 100%);
  color: #ffffff;
}

.auth-brand h1 {
  margin: 18px 0 14px;
  font-size: clamp(22px, 3vw, 42px);
  line-height: 1.25;
  word-break: keep-all;
}

.auth-brand p {
  max-width: 520px;
  color: rgba(255, 255, 255, 0.82);
  line-height: 1.8;
}

.brand-metrics {
  display: grid;
  gap: 14px;
  margin-top: 34px;
}

.brand-chip {
  padding: 18px 20px;
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.08);
}

.brand-chip strong,
.brand-chip span {
  display: block;
}

.brand-chip strong {
  margin-bottom: 6px;
}

.brand-chip span {
  color: rgba(255, 255, 255, 0.76);
}

.auth-panel {
  padding: 42px;
  background: rgba(255, 255, 255, 0.9);
}

.panel-head {
  margin-bottom: 28px;
}

.panel-head h2 {
  font-size: 30px;
  color: #0f172a;
}

.panel-head p {
  margin-top: 10px;
  color: #64748b;
  line-height: 1.7;
}

.submit-btn {
  width: 100%;
}

.auth-footer {
  margin-top: 16px;
  color: #64748b;
}

.auth-footer a {
  color: #4f46e5;
  text-decoration: none;
}

@media (max-width: 900px) {
  .auth-shell {
    grid-template-columns: 1fr;
  }

  .auth-brand,
  .auth-panel {
    padding: 28px;
  }
}
</style>
