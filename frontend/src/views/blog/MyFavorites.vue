<template>
  <div class="favorites-page">
    <a class="skip-link" href="#favorites-main">跳到主要内容</a>

    <header class="navbar">
      <div class="nav-content glass-card">
        <div class="brand-block" @click="$router.push('/')">
          <span class="brand-kicker">Campus Blog</span>
          <h1 class="logo">博客平台</h1>
        </div>

        <div class="nav-title">
          <span class="nav-title-kicker">个人中心</span>
          <strong>我的收藏</strong>
        </div>

        <div class="nav-right">
          <el-button @click="$router.push('/search')">继续发现</el-button>
          <span class="nav-count">共 {{ formatNumber(total) }} 篇收藏</span>
        </div>
      </div>
    </header>

    <main id="favorites-main" class="main-content">
      <section class="content-section">
        <div class="section-heading">
          <div>
            <span class="section-kicker">收藏列表</span>
            <h2>按时间整理的文章记录</h2>
            <p>点击卡片即可进入原文页面继续阅读。</p>
          </div>
          <span class="page-caption">当前第 {{ page }} 页，共 {{ formatNumber(posts.length) }} 条记录</span>
        </div>

        <div v-if="loading" class="status-card glass-card loading-state">
          <el-icon class="is-loading"><Loading /></el-icon>
          <strong>正在加载收藏内容</strong>
          <p>马上为你整理最近收藏的文章。</p>
        </div>

        <div v-else-if="posts.length === 0" class="status-card glass-card empty-state">
          <el-empty description="暂无收藏文章">
            <el-button type="primary" @click="$router.push('/')">去首页逛逛</el-button>
          </el-empty>
        </div>

        <div v-else class="favorites-list">
          <article v-for="post in posts" :key="post.id" class="favorite-card glass-card" @click="goToPost(post)">
            <div
              class="card-cover"
              :style="{ backgroundImage: post.cover ? `url(${post.cover})` : fallbackCoverGradient }"
            >
              <span class="cover-badge">已收藏</span>
            </div>

            <div class="card-content">
              <div class="card-topline">
                <div class="card-meta">
                  <span class="meta-pill">{{ post.blog_name }}</span>
                  <span class="author-name">{{ post.author_name }}</span>
                </div>
                <span class="publish-date">{{ formatDate(post.published_at) }}</span>
              </div>

              <h3 class="card-title">{{ post.title }}</h3>
              <p class="card-summary">{{ post.summary || '作者暂未填写摘要，但这篇文章已经被你收入收藏列表。' }}</p>

              <div class="card-stats">
                <span class="stat-item">
                  <el-icon><View /></el-icon>
                  {{ formatNumber(post.view_count) }} 阅读
                </span>
                <span class="stat-item">
                  <el-icon><Star /></el-icon>
                  {{ formatNumber(post.like_count) }} 点赞
                </span>
                <span class="stat-item">
                  <el-icon><Collection /></el-icon>
                  {{ formatNumber(post.favorite_count) }} 收藏
                </span>
              </div>

              <div class="card-footer">
                <span class="favorite-time">收藏于 {{ formatDate(post.favorited_at) }}</span>
                <span class="read-more">阅读全文</span>
              </div>
            </div>
          </article>
        </div>

        <div v-if="total > pageSize" class="pagination">
          <el-pagination
            background
            layout="prev, pager, next"
            :total="total"
            :page-size="pageSize"
            v-model:current-page="page"
            @current-change="loadFavorites"
          />
        </div>
      </section>
    </main>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { Collection, Loading, Star, View } from '@element-plus/icons-vue'
import { postApi } from '../../api'

const router = useRouter()
const posts = ref([])
const total = ref(0)
const page = ref(1)
const pageSize = 10
const loading = ref(false)

const fallbackCoverGradient = 'linear-gradient(135deg, #4f46e5 0%, #8b5cf6 55%, #0ea5e9 100%)'

const formatNumber = (value) => new Intl.NumberFormat('zh-CN').format(Number(value || 0))

const formatDate = (dateStr) => {
  if (!dateStr) return '--'
  const date = new Date(dateStr)
  return date.toLocaleDateString('zh-CN', { year: 'numeric', month: 'short', day: 'numeric' })
}

const loadFavorites = async () => {
  loading.value = true
  try {
    const res = await postApi.getFavorites({ page: page.value, pageSize })
    posts.value = res.data.list || []
    total.value = res.data.total || 0
  } catch (e) {
    console.error('加载收藏失败:', e)
    const msg = e?.response?.data?.message || e.message || '加载收藏失败'
    ElMessage.error(msg)
  } finally {
    loading.value = false
  }
}

const goToPost = (post) => {
  router.push(`/blog/${post.blog_id}/post/${post.id}`)
}

onMounted(loadFavorites)
</script>

<style scoped>
.favorites-page {
  min-height: 100vh;
  padding: 16px 16px 40px;
}

.navbar {
  position: sticky;
  top: 16px;
  z-index: 100;
  margin-bottom: 26px;
}

.nav-content {
  max-width: 1320px;
  margin: 0 auto;
  padding: 14px 18px;
  display: flex;
  align-items: center;
  gap: 18px;
}

.brand-block {
  min-width: 138px;
  cursor: pointer;
}

.brand-kicker {
  display: block;
  font-size: 11px;
  letter-spacing: 0.12em;
  color: #6366f1;
  text-transform: uppercase;
  margin-bottom: 4px;
}

.logo {
  font-size: 24px;
  line-height: 1;
  color: #0f172a;
}

.nav-title {
  display: flex;
  flex-direction: column;
  min-width: 140px;
}

.nav-title-kicker {
  font-size: 12px;
  color: #64748b;
}

.nav-title strong {
  margin-top: 2px;
  font-size: 20px;
  color: #0f172a;
}

.nav-right {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 12px;
}

.nav-count {
  color: #64748b;
  font-size: 14px;
  white-space: nowrap;
}

.main-content {
  max-width: 1320px;
  margin: 0 auto;
}

.content-section {
  margin-bottom: 34px;
}

.status-card {
  padding: 42px 20px;
  text-align: center;
}

.loading-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
}

.loading-state .el-icon {
  font-size: 32px;
  color: #4f46e5;
}

.loading-state strong {
  font-size: 18px;
  color: #0f172a;
}

.loading-state p {
  color: #64748b;
}

.favorites-list {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.favorite-card {
  display: grid;
  grid-template-columns: 240px minmax(0, 1fr);
  gap: 20px;
  padding: 20px;
  cursor: pointer;
  transition: box-shadow 0.22s ease, border-color 0.22s ease, transform 0.22s ease;
}

.favorite-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 24px 48px rgba(15, 23, 42, 0.12);
  border-color: rgba(79, 70, 229, 0.22);
}

.card-cover {
  position: relative;
  min-height: 164px;
  border-radius: 22px;
  background-size: cover;
  background-position: center;
  overflow: hidden;
}

.card-cover::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(180deg, rgba(15, 23, 42, 0.08), rgba(15, 23, 42, 0.32));
}

.cover-badge {
  position: absolute;
  left: 14px;
  top: 14px;
  z-index: 1;
  display: inline-flex;
  padding: 6px 12px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.18);
  color: #ffffff;
  font-size: 12px;
  letter-spacing: 0.08em;
}

.card-content {
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.card-topline {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.card-meta {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.meta-pill {
  padding: 8px 12px;
  border-radius: 999px;
  background: rgba(79, 70, 229, 0.08);
  color: #4f46e5;
  font-size: 12px;
  font-weight: 600;
}

.author-name,
.publish-date,
.favorite-time {
  color: #64748b;
  font-size: 13px;
}

.card-title {
  margin: 16px 0 12px;
  font-size: 28px;
  line-height: 1.35;
  color: #0f172a;
}

.card-summary {
  color: #475569;
  line-height: 1.8;
  font-size: 15px;
}

.card-stats {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  margin-top: 18px;
}

.stat-item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: #64748b;
  font-size: 13px;
}

.card-footer {
  margin-top: auto;
  padding-top: 20px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.read-more {
  color: #4f46e5;
  font-size: 14px;
  font-weight: 600;
}

.pagination {
  display: flex;
  justify-content: center;
  margin-top: 26px;
}

@media (max-width: 1200px) {
  .favorite-card {
    grid-template-columns: 1fr;
  }

  .card-cover {
    min-height: 220px;
  }
}

@media (max-width: 768px) {
  .favorites-page {
    padding: 12px 12px 32px;
  }

  .navbar {
    top: 12px;
  }

  .nav-content {
    flex-wrap: wrap;
    padding: 14px;
  }

  .nav-right {
    width: 100%;
    margin-left: 0;
    justify-content: space-between;
  }

  .favorite-card {
    padding: 18px;
  }

  .card-topline,
  .card-footer {
    flex-direction: column;
    align-items: flex-start;
  }

  .card-title {
    font-size: 22px;
  }
}

@media (max-width: 480px) {
  .logo {
    font-size: 20px;
  }

  .nav-right {
    flex-direction: column;
    align-items: stretch;
  }

  .nav-count {
    text-align: center;
  }
}
</style>
