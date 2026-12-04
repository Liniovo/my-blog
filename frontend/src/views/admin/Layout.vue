<template>
  <div class="dashboard-shell">
    <aside v-if="!isMobile" class="dashboard-aside admin-aside">
      <div class="brand-card">
        <span class="brand-eyebrow">System Console</span>
        <h2>管理后台</h2>
        <p>管理平台用户、博客、文章和系统配置</p>
      </div>

      <el-scrollbar class="dashboard-scroll">
        <el-menu :default-active="$route.path" router class="dashboard-menu">
          <el-menu-item v-for="item in menuItems" :key="item.path" :index="item.path">
            <el-icon><component :is="item.icon" /></el-icon>
            <span>{{ item.label }}</span>
          </el-menu-item>
        </el-menu>
      </el-scrollbar>

      <div class="aside-footer">
        <span>当前登录</span>
        <strong>{{ userStore.user?.username || '管理员' }}</strong>
      </div>
    </aside>

    <el-drawer v-if="isMobile" v-model="sidebarVisible" direction="ltr" :size="280" :with-header="false">
      <div class="drawer-body">
        <div class="brand-card mobile-brand">
          <span class="brand-eyebrow">System Console</span>
          <h2>管理后台</h2>
        </div>
        <el-menu :default-active="$route.path" router class="dashboard-menu" @select="sidebarVisible = false">
          <el-menu-item v-for="item in menuItems" :key="item.path" :index="item.path">
            <el-icon><component :is="item.icon" /></el-icon>
            <span>{{ item.label }}</span>
          </el-menu-item>
        </el-menu>
      </div>
    </el-drawer>

    <div class="dashboard-content">
      <header class="topbar glass-card">
        <div class="topbar-left">
          <el-button v-if="isMobile" circle :icon="Expand" @click="sidebarVisible = true" />
          <div>
            <span class="topbar-kicker">Platform Center</span>
            <h1>{{ currentTitle }}</h1>
          </div>
        </div>

        <div class="topbar-actions">
          <el-button plain @click="$router.push('/')">返回首页</el-button>
          <el-dropdown @command="handleCommand">
            <span class="topbar-user">
              <el-avatar :size="34" :src="userStore.user?.avatar || ''" />
              <span class="topbar-user-copy">
                <strong>{{ userStore.user?.username }}</strong>
                <small>管理员</small>
              </span>
            </span>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="logout">退出登录</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </header>

      <main class="dashboard-main">
        <router-view />
      </main>
    </div>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUserStore } from '../../stores/user'
import { DataAnalysis, Document, Expand, Reading, Setting, Tickets, User, UserFilled } from '@element-plus/icons-vue'

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()

const sidebarVisible = ref(false)
const isMobile = ref(window.innerWidth <= 768)

const menuItems = [
  { path: '/admin/dashboard', label: '数据概览', icon: DataAnalysis },
  { path: '/admin/users', label: '用户管理', icon: User },
  { path: '/admin/applications', label: '博主申请', icon: Tickets },
  { path: '/admin/blogs', label: '博客管理', icon: Reading },
  { path: '/admin/posts', label: '文章管理', icon: Document },
  { path: '/admin/configs', label: '系统配置', icon: Setting },
  { path: '/admin/profile', label: '个人信息', icon: UserFilled }
]

const currentTitle = computed(() => menuItems.find((item) => route.path.startsWith(item.path))?.label || '平台管理')

const onResize = () => {
  isMobile.value = window.innerWidth <= 768
  if (!isMobile.value) sidebarVisible.value = false
}

const handleCommand = (cmd) => {
  if (cmd === 'logout') {
    userStore.logout()
    router.push('/login')
  }
}

onMounted(() => {
  window.addEventListener('resize', onResize)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', onResize)
})
</script>

<style scoped>
.dashboard-shell {
  min-height: 100vh;
  display: grid;
  grid-template-columns: 280px minmax(0, 1fr);
  gap: 18px;
  padding: 16px;
}

.dashboard-aside {
  display: flex;
  flex-direction: column;
  padding: 22px 18px;
  border-radius: 28px;
  background: linear-gradient(180deg, #0f172a 0%, #111827 60%, #1e1b4b 100%);
  color: #ffffff;
  box-shadow: 0 24px 48px rgba(15, 23, 42, 0.22);
}

.brand-card {
  padding: 20px;
  border-radius: 22px;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.08);
}

.brand-eyebrow,
.topbar-kicker {
  display: inline-flex;
  font-size: 11px;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}

.brand-eyebrow {
  color: rgba(255, 255, 255, 0.68);
}

.brand-card h2 {
  font-size: 28px;
  margin: 14px 0 10px;
}

.brand-card p {
  color: rgba(255, 255, 255, 0.74);
  line-height: 1.7;
}

.dashboard-scroll {
  flex: 1;
  margin: 22px 0;
}

.aside-footer {
  padding: 18px 20px;
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.06);
}

.aside-footer span,
.topbar-user-copy small {
  display: block;
  color: #94a3b8;
  font-size: 12px;
}

.aside-footer strong,
.topbar-user-copy strong {
  display: block;
  margin-top: 6px;
}

.dashboard-content {
  min-width: 0;
}

.topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 16px 20px;
  margin-bottom: 18px;
}

.topbar-left,
.topbar-actions,
.topbar-user {
  display: flex;
  align-items: center;
  gap: 14px;
}

.topbar-kicker {
  color: #6366f1;
  margin-bottom: 4px;
}

.topbar-left h1 {
  font-size: 28px;
  color: #0f172a;
}

.topbar-user {
  cursor: pointer;
}

.dashboard-main {
  min-width: 0;
}

.drawer-body {
  padding: 16px;
}

.mobile-brand {
  margin-bottom: 16px;
  background: linear-gradient(180deg, #0f172a 0%, #1e1b4b 100%);
  color: #ffffff;
}

:deep(.dashboard-menu.el-menu) {
  border-right: 0;
  background: transparent;
}

:deep(.dashboard-menu .el-menu-item) {
  height: 48px;
  margin-bottom: 8px;
  border-radius: 14px;
  color: #94a3b8;
}

:deep(.dashboard-menu .el-menu-item:hover) {
  background: rgba(255, 255, 255, 0.08);
  color: #ffffff;
}

:deep(.dashboard-menu .el-menu-item.is-active) {
  background: linear-gradient(135deg, rgba(79, 70, 229, 0.9), rgba(236, 72, 153, 0.85));
  color: #ffffff;
}

:deep(.dashboard-menu .el-menu-item .el-icon) {
  margin-right: 10px;
}

@media (max-width: 768px) {
  .dashboard-shell {
    grid-template-columns: 1fr;
    padding: 12px;
  }

  .topbar {
    padding: 14px 16px;
  }

  .topbar-left h1 {
    font-size: 22px;
  }

  .topbar-user-copy {
    display: none;
  }
}

@media (max-width: 480px) {
  .topbar {
    flex-direction: column;
    align-items: stretch;
  }

  .topbar-actions {
    justify-content: space-between;
  }
}
</style>
