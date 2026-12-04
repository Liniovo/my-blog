<template>
  <div class="home-page">
    <a class="skip-link" href="#home-main">跳到主要内容</a>

    <header class="navbar">
      <div class="nav-content glass-card">
        <div class="brand-block" @click="$router.push('/')">
          <span class="brand-kicker">Campus Blog</span>
          <h1 class="logo">博客平台</h1>
        </div>

        <div class="nav-search">
          <el-input
            v-model="searchKeyword"
            placeholder="搜索文章、作者或博客..."
            clearable
            size="large"
            @keyup.enter="handleSearch"
          >
            <template #append>
              <el-button @click="handleSearch">搜索</el-button>
            </template>
          </el-input>
        </div>

        <div class="nav-right">
          <template v-if="userStore.isLoggedIn">
            <el-dropdown @command="handleCommand">
              <span class="nav-user">
                <el-avatar :size="36" :src="userStore.user?.avatar || ''" />
                <span class="nav-user-copy">
                  <strong>{{ userStore.user?.username }}</strong>
                  <small>{{ userStore.user?.email || userRoleLabel }}</small>
                </span>
              </span>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item v-if="userStore.isAdmin" command="admin">管理后台</el-dropdown-item>
                  <el-dropdown-item v-if="userStore.isBlogger" command="blogger">博主后台</el-dropdown-item>
                  <el-dropdown-item v-if="!userStore.isAdmin && !userStore.isBlogger" command="apply">申请成为博主</el-dropdown-item>
                  <el-dropdown-item command="favorites">我的收藏</el-dropdown-item>
                  <el-dropdown-item command="profile">个人信息</el-dropdown-item>
                  <el-dropdown-item command="logout" divided>退出登录</el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </template>
          <template v-else>
            <el-button type="primary" @click="$router.push('/login')">登录</el-button>
            <el-button @click="$router.push('/register')">注册</el-button>
          </template>
        </div>
      </div>
    </header>

    <main id="home-main" class="main-content">
      <section class="hero-panel glass-card">
        <div class="hero-copy">
          <span class="section-kicker">内容发现与创作入口</span>
          <h2>发现优质内容，开启阅读之旅</h2>
          <p>发现优质创作者，阅读精彩文章，或快速进入创作管理工作台。</p>

          <div class="hero-actions">
            <el-button type="primary" size="large" @click="handlePrimaryAction">探索内容</el-button>
            <el-button size="large" @click="handleSecondaryAction">{{ secondaryActionText }}</el-button>
          </div>

          <div class="hero-metrics">
            <div v-for="item in overviewStats" :key="item.label" class="hero-metric-card">
              <span class="metric-label">{{ item.label }}</span>
              <strong class="metric-value">{{ item.value }}</strong>
              <span class="metric-desc">{{ item.description }}</span>
            </div>
          </div>
        </div>

        <div class="hero-aside">
          <div class="hero-spotlight">
            <span class="spotlight-label">今日焦点</span>
            <h3>{{ featuredHotPosts[0]?.title || '等待新的热门文章出现' }}</h3>
            <p>
              {{ featuredHotPosts[0]?.blog_name || '平台内容中心' }}
              <span v-if="featuredHotPosts[0]"> · {{ formatNumber(featuredHotPosts[0].view_count) }} 阅读</span>
            </p>
          </div>

          <div class="hero-list-card">
            <div class="hero-list-head">
              <h3>热度快览</h3>
              <span>Top 3</span>
            </div>
            <button
              v-for="(post, index) in featuredHotPosts"
              :key="post.id"
              class="hero-list-item"
              @click="openPost(post)"
            >
              <span class="hero-list-rank">{{ index + 1 }}</span>
              <span class="hero-list-copy">
                <strong>{{ post.title }}</strong>
                <small>{{ formatNumber(post.view_count || 0) }} 阅读 · {{ formatNumber(post.like_count || 0) }} 点赞</small>
              </span>
            </button>
          </div>
        </div>
      </section>

      <section id="discover-section" class="content-section">
        <div class="section-heading">
          <div>
            <span class="section-kicker">精选博客空间</span>
            <h2>浏览你感兴趣的博客主页</h2>
            <p>展示精选博客的封面、作者和简介信息</p>
          </div>
          <span class="page-caption">共 {{ formatNumber(total) }} 个博客空间</span>
        </div>

        <div class="blog-grid">
          <article v-for="blog in blogs" :key="blog.id" class="blog-card" @click="openBlog(blog.id)">
            <div
              class="blog-cover"
              :style="{ backgroundImage: blog.cover ? `url(${blog.cover})` : 'linear-gradient(135deg, #4f46e5 0%, #ec4899 100%)' }"
            >
              <span class="cover-badge">精选空间</span>
              <div class="cover-overlay">
                <strong>{{ blog.name }}</strong>
                <small>{{ blog.owner_name || '匿名作者' }}</small>
              </div>
            </div>

            <div class="blog-info">
              <div class="blog-topline">
                <h3>{{ blog.name }}</h3>
                <span class="blog-link">进入博客</span>
              </div>
              <p class="blog-desc">{{ blog.description || '展示作者的文章、专题栏目和最新内容。' }}</p>
              <div class="blog-meta">
                <div class="meta-author">
                  <el-avatar :size="28" :src="blog.owner_avatar || ''" />
                  <span>{{ blog.owner_name }}</span>
                </div>
                <span class="meta-pill">独立空间</span>
              </div>
            </div>
          </article>
        </div>

        <div class="pagination" v-if="total > pageSize">
          <el-pagination
            background
            layout="prev, pager, next"
            :total="total"
            :page-size="pageSize"
            v-model:current-page="page"
            @current-change="loadBlogs"
          />
        </div>
      </section>

      <section class="content-section insights-section">
        <div class="section-heading">
          <div>
            <span class="section-kicker">读者观察站</span>
            <h2>平台热门内容一览</h2>
            <p>展示阅读热度、点赞偏好和收藏倾向</p>
          </div>
          <span class="page-caption">图表数据来自平台热门文章榜单</span>
        </div>

        <div class="insights-grid">
          <section class="rank-panel glass-card">
            <div class="panel-head">
              <div>
                <h3>文章排行榜</h3>
                <p>面向读者的高热文章入口，兼顾阅读、点赞、收藏和最新发布。</p>
              </div>
              <el-radio-group v-model="hotSort" size="small" @change="loadHotPosts">
                <el-radio-button value="views">按阅读量</el-radio-button>
                <el-radio-button value="likes">按点赞量</el-radio-button>
                <el-radio-button value="favorites">按收藏量</el-radio-button>
                <el-radio-button value="newest">按发布时间</el-radio-button>
              </el-radio-group>
            </div>

            <div class="hot-list">
              <button v-for="(post, index) in hotPosts" :key="post.id" class="hot-item" @click="openPost(post)">
                <span class="hot-rank" :class="{ top3: index < 3 }">{{ index + 1 }}</span>
                <span class="hot-info">
                  <strong>{{ post.title }}</strong>
                  <small>
                    {{ post.author_name }} · {{ post.blog_name }} · {{ formatDateTime(post.published_at) }} 发布 · {{ formatNumber(post.view_count || 0) }} 阅读 ·
                    {{ formatNumber(post.like_count || 0) }} 点赞 · {{ formatNumber(post.favorite_count || 0) }} 收藏
                  </small>
                </span>
              </button>
            </div>
          </section>

          <div class="charts-column">
            <section class="chart-panel glass-card">
              <div class="panel-head">
                <div>
                  <h3>热度条形图</h3>
                  <p>以条形图展示文章的阅读量、点赞量和评论量</p>
                </div>
                <div class="chart-switcher">
                  <button
                    v-for="item in chartMetricOptions"
                    :key="item.value"
                    class="chip-button"
                    :class="{ active: chartMetric === item.value }"
                    @click="chartMetric = item.value"
                  >
                    {{ item.label }}
                  </button>
                </div>
              </div>
              <div ref="readerBarChartEl" class="chart-box"></div>
            </section>

            <section class="chart-panel glass-card compact-panel">
              <div class="panel-head compact-head">
                <div>
                  <h3>热榜占比</h3>
                  <p>展示各博客在{{ currentChartMetricLabel }}维度下的内容分布</p>
                </div>
              </div>
              <div ref="readerPieChartEl" class="chart-box compact"></div>
            </section>
          </div>
        </div>
      </section>
    </main>

    <el-dialog v-model="profileVisible" title="个人信息" width="500px">
      <el-form :model="profileForm" label-width="80px">
        <el-form-item label="用户名"><el-input v-model="profileForm.username" /></el-form-item>
        <el-form-item label="头像">
          <ImageUpload v-model="profileForm.avatar" :width="100" :height="100" tip="上传头像" />
        </el-form-item>
        <el-form-item label="个人简介"><el-input v-model="profileForm.bio" type="textarea" :rows="3" /></el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="profileVisible = false">取消</el-button>
        <el-button type="primary" @click="saveProfile" :loading="profileSaving">保存</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="applyVisible" title="申请成为博主" width="420px">
      <el-input v-model="applyReason" type="textarea" :rows="5" placeholder="请描述你的写作方向、计划和申请理由..." />
      <template #footer>
        <el-button @click="applyVisible = false">取消</el-button>
        <el-button type="primary" @click="submitApply" :loading="applyLoading">提交申请</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import * as echarts from 'echarts'
import { ElMessage } from 'element-plus'
import { useUserStore } from '../../stores/user'
import { authApi, blogApi, postApi } from '../../api'
import ImageUpload from '../../components/ImageUpload.vue'

const router = useRouter()
const userStore = useUserStore()

const blogs = ref([])
const hotPosts = ref([])
const hotSort = ref('views')
const page = ref(1)
const pageSize = 12
const total = ref(0)
const searchKeyword = ref('')
const applyVisible = ref(false)
const applyReason = ref('')
const applyLoading = ref(false)
const profileVisible = ref(false)
const profileForm = ref({ username: '', avatar: '', bio: '' })
const profileSaving = ref(false)

const chartMetric = ref('views')
const chartMetricOptions = [
  { label: '阅读热度', value: 'views' },
  { label: '点赞偏好', value: 'likes' },
  { label: '收藏倾向', value: 'favorites' }
]
const chartSources = ref({ views: [], likes: [], favorites: [] })
const readerBarChartEl = ref(null)
const readerPieChartEl = ref(null)
let charts = []

const formatNumber = (value) => new Intl.NumberFormat('zh-CN').format(Number(value || 0))
const formatDateTime = (value) => {
  if (!value) return '暂无时间'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '暂无时间'
  const pad = (num) => String(num).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

const userRoleLabel = computed(() => {
  if (userStore.isAdmin) return '管理员'
  if (userStore.isBlogger) return '博主'
  return '读者'
})

const currentChartMetricLabel = computed(() => chartMetricOptions.find((item) => item.value === chartMetric.value)?.label || '阅读热度')
const currentChartPosts = computed(() => chartSources.value[chartMetric.value] || [])
const featuredHotPosts = computed(() => {
  const source = chartSources.value.views.length ? chartSources.value.views : hotPosts.value
  return source.slice(0, 3)
})

const overviewStats = computed(() => [
  {
    label: `收录博客 ${formatNumber(total.value || blogs.value.length)}`,
    description: '--平台入驻博客总数'
  },
  {
    label: `本页作者 ${formatNumber(new Set(blogs.value.map((blog) => blog.owner_name).filter(Boolean)).size)}`,
    description: '--当前页面活跃创作者'
  },
  {
    label: `热榜阅读 ${formatNumber((chartSources.value.views || []).reduce((sum, post) => sum + (post.view_count || 0), 0))}`,
    description: '--热门文章累计阅读量'
  }
])

const secondaryActionText = computed(() => {
  if (!userStore.isLoggedIn) return '立即注册'
  if (userStore.isAdmin) return '进入管理后台'
  if (userStore.isBlogger) return '进入博主后台'
  return '完善个人资料'
})

const getMetricValue = (post, metric = chartMetric.value) => {
  if (metric === 'likes') return post.like_count || 0
  if (metric === 'favorites') return post.favorite_count || 0
  return post.view_count || 0
}

const openBlog = (blogId) => {
  router.push(`/blog/${blogId}`)
}

const openPost = (post) => {
  router.push(`/blog/${post.blog_id}/post/${post.id}`)
}

const scrollToDiscover = () => {
  document.getElementById('discover-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

const openProfileDialog = () => {
  const user = userStore.user
  profileForm.value = {
    username: user?.username || '',
    avatar: user?.avatar || '',
    bio: user?.bio || ''
  }
  profileVisible.value = true
}

const disposeCharts = () => {
  charts.forEach((chart) => chart.dispose())
  charts = []
}

const handleResize = () => {
  charts.forEach((chart) => chart.resize())
}

const renderReaderCharts = () => {
  nextTick(() => {
    disposeCharts()

    const source = currentChartPosts.value.slice(0, 6)
    const barLabels = source.map((post) => (post.title || '').slice(0, 10) + ((post.title || '').length > 10 ? '...' : ''))
    const barValues = source.map((post) => getMetricValue(post))

    if (readerBarChartEl.value) {
      const barChart = echarts.init(readerBarChartEl.value)
      barChart.setOption({
        tooltip: {
          trigger: 'axis',
          axisPointer: { type: 'shadow' },
          formatter: (params) => {
            const item = params[0]
            return `${item.name}<br/>${currentChartMetricLabel.value}: ${formatNumber(item.value)}`
          }
        },
        grid: { left: 20, right: 20, top: 10, bottom: 70, containLabel: true },
        xAxis: {
          type: 'category',
          data: barLabels,
          axisLabel: { color: '#64748b', interval: 0, rotate: 12 }
        },
        yAxis: {
          type: 'value',
          axisLabel: { color: '#64748b' },
          splitLine: { lineStyle: { color: 'rgba(148, 163, 184, 0.18)' } }
        },
        series: [{
          type: 'bar',
          data: barValues,
          barMaxWidth: 34,
          itemStyle: {
            borderRadius: [10, 10, 0, 0],
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: '#4f46e5' },
              { offset: 1, color: '#8b5cf6' }
            ])
          }
        }]
      })
      charts.push(barChart)
    }

    if (readerPieChartEl.value) {
      const pieChart = echarts.init(readerPieChartEl.value)
      pieChart.setOption({
        tooltip: { trigger: 'item', formatter: '{b}<br/>{c} ({d}%)' },
        legend: { bottom: 0, type: 'scroll', textStyle: { color: '#64748b' } },
        series: [{
          type: 'pie',
          radius: ['42%', '68%'],
          center: ['50%', '42%'],
          itemStyle: { borderColor: '#fff', borderWidth: 4 },
          label: { formatter: '{b|{b}}\n{c|{c}}', rich: { b: { fontSize: 11, color: '#475569' }, c: { fontSize: 12, fontWeight: '700', color: '#0f172a' } } },
          data: source.length
            ? source.map((post, index) => ({
                name: (post.title || '').slice(0, 9) + ((post.title || '').length > 9 ? '...' : ''),
                value: getMetricValue(post),
                itemStyle: {
                  color: ['#4f46e5', '#8b5cf6', '#ec4899', '#f97316', '#14b8a6', '#0ea5e9'][index % 6]
                }
              }))
            : [{ name: '暂无数据', value: 1, itemStyle: { color: '#cbd5e1' } }]
        }]
      })
      charts.push(pieChart)
    }
  })
}

const loadBlogs = async () => {
  const res = await blogApi.list({ page: page.value, pageSize })
  blogs.value = res.data.list || []
  total.value = res.data.total || 0
}

const loadHotPosts = async () => {
  const res = await postApi.hot({ limit: 10, sort: hotSort.value })
  hotPosts.value = res.data || []
}

const loadReaderChartSources = async () => {
  const [viewsRes, likesRes, favoritesRes] = await Promise.all([
    postApi.hot({ limit: 6, sort: 'views' }),
    postApi.hot({ limit: 6, sort: 'likes' }),
    postApi.hot({ limit: 6, sort: 'favorites' })
  ])

  chartSources.value = {
    views: viewsRes.data || [],
    likes: likesRes.data || [],
    favorites: favoritesRes.data || []
  }
}

const handleSearch = () => {
  if (searchKeyword.value.trim()) {
    router.push({ path: '/search', query: { q: searchKeyword.value } })
    return
  }
  scrollToDiscover()
}

const handlePrimaryAction = () => {
  if (searchKeyword.value.trim()) {
    handleSearch()
    return
  }
  scrollToDiscover()
}

const handleSecondaryAction = () => {
  if (!userStore.isLoggedIn) {
    router.push('/register')
    return
  }
  if (userStore.isAdmin) {
    router.push('/admin')
    return
  }
  if (userStore.isBlogger) {
    router.push('/blogger')
    return
  }
  openProfileDialog()
}

const handleCommand = (cmd) => {
  if (cmd === 'admin') router.push('/admin')
  else if (cmd === 'blogger') router.push('/blogger')
  else if (cmd === 'apply') applyVisible.value = true
  else if (cmd === 'favorites') router.push('/favorites')
  else if (cmd === 'profile') openProfileDialog()
  else if (cmd === 'logout') {
    userStore.logout()
    ElMessage.success('已退出登录')
  }
}

const saveProfile = async () => {
  profileSaving.value = true
  try {
    await authApi.updateProfile(profileForm.value)
    await userStore.fetchProfile()
    ElMessage.success('保存成功')
    profileVisible.value = false
  } catch (error) {
  } finally {
    profileSaving.value = false
  }
}

const submitApply = async () => {
  applyLoading.value = true
  try {
    await authApi.applyBlogger({ reason: applyReason.value })
    ElMessage.success('申请已提交，请等待管理员审核')
    applyVisible.value = false
    applyReason.value = ''
  } catch (error) {
  } finally {
    applyLoading.value = false
  }
}

watch(currentChartPosts, renderReaderCharts, { deep: true })

onMounted(async () => {
  await Promise.all([loadBlogs(), loadHotPosts(), loadReaderChartSources()])
  renderReaderCharts()
  window.addEventListener('resize', handleResize)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', handleResize)
  disposeCharts()
})
</script>

<style scoped>
.home-page {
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

.nav-search {
  flex: 1;
}

.nav-right {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 10px;
}

.nav-user {
  display: inline-flex;
  align-items: center;
  gap: 12px;
  cursor: pointer;
}

.nav-user-copy {
  display: flex;
  flex-direction: column;
  line-height: 1.3;
}

.nav-user-copy strong {
  font-size: 14px;
  color: #0f172a;
}

.nav-user-copy small {
  font-size: 12px;
  color: #64748b;
}

.main-content {
  max-width: 1320px;
  margin: 0 auto;
}

.hero-panel {
  display: grid;
  grid-template-columns: minmax(0, 1.45fr) minmax(320px, 0.95fr);
  gap: 22px;
  padding: 28px;
  margin-bottom: 34px;
}

.hero-copy h2 {
  margin: 18px 0 14px;
  font-size: clamp(34px, 4vw, 52px);
  line-height: 1.1;
  color: #0f172a;
}

.hero-copy p {
  max-width: 720px;
  color: #475569;
  line-height: 1.8;
  font-size: 15px;
}

.hero-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 28px;
}

.hero-metrics {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
  margin-top: 28px;
}

.hero-metric-card {
  padding: 20px;
  border-radius: 18px;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.92), rgba(238, 242, 255, 0.88));
  border: 1px solid rgba(148, 163, 184, 0.16);
}

.hero-aside {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.hero-spotlight {
  padding: 22px;
  border-radius: 20px;
  background: linear-gradient(145deg, #1e1b4b, #312e81 60%, #6d28d9 100%);
  color: #ffffff;
  min-height: 220px;
}

.spotlight-label {
  display: inline-flex;
  padding: 6px 12px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.14);
  font-size: 12px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.hero-spotlight h3 {
  margin: 22px 0 12px;
  font-size: 28px;
  line-height: 1.25;
}

.hero-spotlight p {
  color: rgba(255, 255, 255, 0.82);
  line-height: 1.7;
}

.hero-list-card {
  padding: 20px;
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.88);
  border: 1px solid rgba(148, 163, 184, 0.18);
}

.hero-list-head,
.panel-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
}

.hero-list-head {
  margin-bottom: 14px;
}

.hero-list-head h3,
.panel-head h3 {
  font-size: 20px;
  color: #0f172a;
}

.hero-list-head span,
.panel-head p {
  color: #64748b;
}

.hero-list-item {
  width: 100%;
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 14px 0;
  border: 0;
  border-top: 1px solid rgba(226, 232, 240, 0.88);
  background: transparent;
  text-align: left;
  cursor: pointer;
}

.hero-list-item:first-of-type {
  border-top: 0;
}

.hero-list-rank {
  width: 30px;
  height: 30px;
  flex-shrink: 0;
  border-radius: 10px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: rgba(79, 70, 229, 0.1);
  color: #4f46e5;
  font-weight: 700;
}

.hero-list-copy {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.hero-list-copy strong {
  color: #0f172a;
  line-height: 1.5;
}

.hero-list-copy small {
  color: #64748b;
}

.content-section {
  margin-bottom: 34px;
}

.blog-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 20px;
}

.blog-card {
  overflow: hidden;
  border-radius: 24px;
  background: rgba(255, 255, 255, 0.9);
  border: 1px solid rgba(148, 163, 184, 0.18);
  box-shadow: 0 16px 40px rgba(15, 23, 42, 0.08);
  cursor: pointer;
  transition: box-shadow 0.22s ease, border-color 0.22s ease;
}

.blog-card:hover {
  box-shadow: 0 24px 48px rgba(15, 23, 42, 0.12);
  border-color: rgba(79, 70, 229, 0.22);
}

.blog-cover {
  position: relative;
  height: 220px;
  padding: 18px;
  background-size: cover;
  background-position: center;
}

.cover-badge {
  display: inline-flex;
  padding: 6px 12px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.16);
  backdrop-filter: blur(8px);
  color: #ffffff;
  font-size: 12px;
  letter-spacing: 0.08em;
}

.cover-overlay {
  position: absolute;
  left: 18px;
  right: 18px;
  bottom: 18px;
  padding: 16px;
  border-radius: 18px;
  background: linear-gradient(180deg, rgba(15, 23, 42, 0.18), rgba(15, 23, 42, 0.74));
  color: #ffffff;
}

.cover-overlay strong {
  display: block;
  font-size: 22px;
  margin-bottom: 6px;
}

.cover-overlay small {
  color: rgba(255, 255, 255, 0.82);
}

.blog-info {
  padding: 20px;
}

.blog-topline {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.blog-topline h3 {
  font-size: 18px;
  color: #0f172a;
}

.blog-link {
  color: #4f46e5;
  font-size: 13px;
  white-space: nowrap;
}

.blog-desc {
  margin: 14px 0 18px;
  color: #475569;
  line-height: 1.75;
  min-height: 52px;
}

.blog-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.meta-author {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  color: #334155;
}

.meta-pill {
  padding: 8px 12px;
  border-radius: 999px;
  background: rgba(79, 70, 229, 0.08);
  color: #4f46e5;
  font-size: 12px;
}

.pagination {
  display: flex;
  justify-content: center;
  margin-top: 26px;
}

.insights-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.06fr) minmax(380px, 0.94fr);
  gap: 20px;
}

.rank-panel,
.chart-panel {
  padding: 22px;
}

.charts-column {
  display: grid;
  gap: 20px;
}

.compact-panel {
  min-height: 360px;
}

.chart-switcher {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 10px;
}

.hot-list {
  margin-top: 18px;
}

.hot-item {
  width: 100%;
  display: flex;
  align-items: flex-start;
  gap: 14px;
  padding: 16px 0;
  border: 0;
  border-top: 1px solid rgba(226, 232, 240, 0.86);
  background: transparent;
  text-align: left;
  cursor: pointer;
}

.hot-item:first-of-type {
  border-top: 0;
  padding-top: 4px;
}

.hot-rank {
  width: 34px;
  height: 34px;
  flex-shrink: 0;
  border-radius: 12px;
  background: rgba(148, 163, 184, 0.16);
  color: #64748b;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-weight: 700;
}

.hot-rank.top3 {
  background: linear-gradient(135deg, #4f46e5, #ec4899);
  color: #ffffff;
}

.hot-info {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}

.hot-info strong {
  color: #0f172a;
  line-height: 1.55;
}

.hot-info small {
  color: #64748b;
  line-height: 1.7;
}

@media (max-width: 1200px) {
  .hero-panel,
  .insights-grid {
    grid-template-columns: 1fr;
  }

  .blog-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 768px) {
  .home-page {
    padding: 12px 12px 32px;
  }

  .navbar {
    top: 12px;
  }

  .nav-content {
    flex-wrap: wrap;
    padding: 14px;
  }

  .nav-search {
    order: 3;
    width: 100%;
  }

  .nav-user-copy {
    display: none;
  }

  .hero-panel,
  .rank-panel,
  .chart-panel {
    padding: 18px;
  }

  .hero-copy h2 {
    font-size: 30px;
  }

  .hero-metrics,
  .blog-grid {
    grid-template-columns: 1fr;
  }

  .panel-head,
  .hero-list-head {
    flex-direction: column;
  }

  .chart-switcher {
    justify-content: flex-start;
  }
}

@media (max-width: 480px) {
  .logo {
    font-size: 20px;
  }

  .hero-copy h2 {
    font-size: 26px;
  }

  .cover-overlay strong {
    font-size: 18px;
  }
}
</style>
