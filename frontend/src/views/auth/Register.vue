<template>
  <div class="auth-page">
    <div class="auth-shell glass-card">
      <section class="auth-brand">
        <span class="section-kicker">Create Your Space</span>
        <h1>注册你的独特账号</h1>
        <p>快速注册，开启你的创作之旅。</p>

        <div class="brand-metrics">
          <div class="brand-chip">
            <strong>创作</strong>
            <span>发布文章、管理分类和标签</span>
          </div>
          <div class="brand-chip">
            <strong>展示</strong>
            <span>个性化博客主页与模块布局</span>
          </div>
          <div class="brand-chip">
            <strong>成长</strong>
            <span>后续可申请成为博主继续创作</span>
          </div>
        </div>
      </section>

      <section class="auth-panel">
        <div class="panel-head">
          <h2>注册账号</h2>
          <p>创建账号后可以浏览文章，也可以申请成为博主发布自己的内容。</p>
        </div>

        <el-form :model="form" :rules="rules" ref="formRef" label-width="0">
          <el-form-item prop="email">
            <el-input v-model="form.email" placeholder="邮箱" prefix-icon="Message" size="large" />
          </el-form-item>
          <el-form-item prop="username">
            <el-input v-model="form.username" placeholder="用户名" prefix-icon="User" size="large" />
          </el-form-item>
          <el-form-item prop="password">
            <el-input v-model="form.password" type="password" placeholder="密码" prefix-icon="Lock" size="large" show-password />
          </el-form-item>
          <el-form-item prop="confirmPassword">
            <el-input v-model="form.confirmPassword" type="password" placeholder="确认密码" prefix-icon="Lock" size="large" show-password />
          </el-form-item>
          <el-form-item>
            <el-button type="primary" size="large" class="submit-btn" :loading="loading" @click="handleRegister">注册</el-button>
          </el-form-item>
        </el-form>

        <div class="auth-footer">
          已有账号？<router-link to="/login">立即登录</router-link>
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
const form = ref({ email: '', username: '', password: '', confirmPassword: '' })

const validatePass2 = (rule, value, callback) => {
  if (value !== form.value.password) callback(new Error('两次密码不一致'))
  else callback()
}

const rules = {
  email: [
    { required: true, message: '请输入邮箱', trigger: 'blur' },
    { type: 'email', message: '请输入正确的邮箱格式', trigger: 'blur' }
  ],
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, message: '密码不少于6位', trigger: 'blur' }
  ],
  confirmPassword: [
    { required: true, message: '请确认密码', trigger: 'blur' },
    { validator: validatePass2, trigger: 'blur' }
  ]
}

const handleRegister = async () => {
  await formRef.value.validate()
  loading.value = true
  try {
    await userStore.register(form.value.username, form.value.email, form.value.password)
    ElMessage.success('注册成功，请登录')
    router.push('/login')
  } catch (error) {
    ElMessage.error(error?.message || '注册失败')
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
  background: linear-gradient(145deg, #0f172a 0%, #1e1b4b 55%, #ec4899 100%);
  color: #ffffff;
}

.auth-brand h1 {
  margin: 18px 0 14px;
  font-size: clamp(34px, 4vw, 50px);
  line-height: 1.1;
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
