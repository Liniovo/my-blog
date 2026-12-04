<template>
  <div class="blog-home" :style="[blogHomeStyle, themeVars]">
    <a class="skip-link" href="#blog-main">跳到主要内容</a>

    <header class="navbar">
      <div class="nav-content glass-card">
        <button class="nav-back" @click="$router.push('/')">返回首页</button>
        <div class="nav-title">
          <span class="nav-title-kicker">独立博客空间</span>
          <strong>{{ blog?.name || '博客主页' }}</strong>
        </div>
        <div class="nav-search">
          <el-input
            v-model="searchKeyword"
            placeholder="搜索相关文章..."
            size="large"
            clearable
            @keyup.enter="handleHeaderSearch"
          >
            <template #append>
              <el-button @click="handleHeaderSearch">搜索</el-button>
            </template>
          </el-input>
        </div>
      </div>
    </header>

    <main id="blog-main" class="blog-shell">
      <section class="blog-hero glass-card">
        <div class="hero-copy">
          <span class="section-kicker">可自定义主题的内容首页</span>
          <h1>{{ blog?.name || '博客主页' }}</h1>
          <p>{{ blog?.description || blog?.owner_bio || '展示作者的文章、专题栏目和最新内容。' }}</p>

          <div class="hero-author">
            <el-avatar :size="54" :src="blog?.owner_avatar || ''" />
            <div>
              <strong>{{ blog?.owner_name || '匿名作者' }}</strong>
              <small>{{ blog?.owner_bio || '持续分享文章与观点' }}</small>
            </div>
          </div>
        </div>

        <div class="hero-stats">
          <div v-for="item in summaryStats" :key="item.label" class="hero-stat-card">
            <span>{{ item.label }}</span>
            <strong>{{ item.value }}</strong>
            <small>{{ item.description }}</small>
          </div>
        </div>
      </section>

      <section class="blog-main" :class="{ 'sidebar-left': layoutZones.sidebarPosition === 'left' }">
        <div class="content-area">
          <template v-for="mod in layoutZones.main" :key="'main-' + mod">
            <template v-if="mod === 'article_list' && layout?.show_article_list !== 0">
              <section class="content-module glass-card module-card" :style="getModuleCardStyle('article_list')">
                <div class="module-head">
                  <div>
                    <span class="section-kicker">内容浏览</span>
                    <h3>文章列表</h3>
                    <p>按分类和标签筛选，快速找到感兴趣的文章</p>
                  </div>
                  <button class="filter-reset" @click="resetFilters">重置筛选</button>
                </div>

                <div class="category-tabs" v-if="categories.length > 0">
                  <button class="filter-chip" :class="{ active: !selectedCategory }" @click="selectCategory(null)">全部</button>
                  <button
                    v-for="cat in categories"
                    :key="cat.id"
                    class="filter-chip"
                    :class="{ active: selectedCategory === cat.id }"
                    @click="selectCategory(cat.id)"
                  >
                    {{ cat.name }}
                  </button>
                </div>
              </section>

              <div v-if="posts.length === 0" class="empty-state glass-card module-card" :style="getModuleCardStyle('article_list')">当前条件下暂无文章，试试切换分类或标签。</div>

              <article v-for="post in posts" :key="post.id" class="post-card glass-card module-card" :style="getModuleCardStyle('article_list')" @click="openPost(post.id)">
                <img v-if="post.cover" :src="post.cover" :alt="post.title" class="post-cover" />

                <div class="post-info">
                  <div class="post-topline">
                    <span class="meta-badge">{{ post.category_name || '未分类' }}</span>
                    <span class="meta-date">{{ formatDate(post.published_at) }}</span>
                  </div>

                  <div class="post-title-row">
                    <el-tag v-if="post.is_top" type="danger" size="small">置顶</el-tag>
                    <h4>{{ post.title }}</h4>
                  </div>

                  <p class="post-summary">{{ post.summary || '作者暂未填写摘要，但这篇文章值得点进去继续阅读。' }}</p>

                  <div class="post-meta">
                    <span>{{ post.view_count || 0 }} 阅读</span>
                    <span>{{ post.like_count || 0 }} 点赞</span>
                    <span>{{ post.favorite_count || 0 }} 收藏</span>
                    <span>{{ post.comment_count || 0 }} 评论</span>
                  </div>

                  <div class="post-tags" v-if="post.tags && post.tags.length">
                    <span v-for="tag in post.tags" :key="tag.id" class="tag-pill">{{ tag.name }}</span>
                  </div>
                </div>
              </article>

              <el-pagination
                v-if="total > pageSize"
                background
                layout="prev, pager, next"
                :total="total"
                :page-size="pageSize"
                v-model:current-page="page"
                @current-change="loadPosts"
                class="page-pagination"
              />
            </template>

            <section v-if="mod === 'author_info' && layout?.show_author_info" class="content-module glass-card module-card" :style="getModuleCardStyle('author_info')">
              <div class="author-banner">
                <el-avatar :size="72" :src="blog?.owner_avatar || ''" />
                <div class="author-banner-copy">
                  <h3>{{ blog?.owner_name }}</h3>
                  <p>{{ blog?.owner_bio || '作者还没有填写简介。' }}</p>
                </div>
              </div>
            </section>

            <section v-if="mod === 'tag_cloud' && layout?.show_tag_cloud && tags.length > 0" class="content-module glass-card module-card" :style="getModuleCardStyle('tag_cloud')">
              <div class="module-head slim-head">
                <div>
                  <h3>标签云</h3>
                  <p>点击标签可以快速过滤相应内容。</p>
                </div>
              </div>
              <div class="tag-cloud">
                <button
                  v-for="tag in tags"
                  :key="tag.id"
                  class="filter-chip"
                  :class="{ active: selectedTag === tag.id }"
                  @click="selectTag(tag.id)"
                >
                  {{ tag.name }}
                </button>
              </div>
            </section>

            <section v-if="mod === 'hot_articles' && layout?.show_hot_articles" class="content-module glass-card module-card" :style="getModuleCardStyle('hot_articles')">
              <div class="module-head slim-head">
                <div>
                  <h3>推荐文章</h3>
                  <p>{{ recommendationDescription }}</p>
                </div>
              </div>
              <div class="hot-list">
                <button v-for="(post, index) in recommendedPosts" :key="post.id" class="hot-item" @click="openPost(post.id)">
                  <span class="hot-rank" :class="{ active: index < 3 }">{{ index + 1 }}</span>
                  <span class="hot-copy">
                    <strong>{{ post.title }}</strong>
                    <small>{{ post.view_count || 0 }} 阅读</small>
                  </span>
                </button>
              </div>
            </section>

            <section v-if="mod === 'stats' && layout?.show_stats" class="content-module glass-card module-card" :style="getModuleCardStyle('stats')">
              <div class="module-head slim-head">
                <div>
                  <h3>博客数据</h3>
                  <p>展示博客阅读与互动数据</p>
                </div>
              </div>
              <div class="stats-grid">
                <div v-for="item in summaryStats" :key="item.label" class="stat-tile">
                  <span>{{ item.label }}</span>
                  <strong>{{ item.value }}</strong>
                </div>
              </div>
            </section>

            <section v-if="mod === 'word_cloud' && layout?.show_word_cloud" class="content-module glass-card module-card" :style="getModuleCardStyle('word_cloud')">
              <div class="module-head slim-head">
                <div>
                  <h3>词云图</h3>
                  <p>以词云形式展示文章标签分布</p>
                </div>
              </div>
              <div v-if="tags.length > 0" class="word-cloud">
                <button
                  v-for="(tag, index) in tags.slice(0, 14)"
                  :key="tag.id"
                  class="word-item"
                  :style="getWordStyle(index)"
                  @click="selectTag(tag.id)"
                >
                  {{ tag.name }}
                </button>
              </div>
              <div v-else class="empty-module">暂无标签数据可展示。</div>
            </section>
          </template>
        </div>

        <aside class="sidebar" v-if="layoutZones.sidebar.length > 0">
          <template v-for="mod in layoutZones.sidebar" :key="'side-' + mod">
            <section class="sidebar-card glass-card module-card" :style="getModuleCardStyle('author_info')" v-if="mod === 'author_info' && layout?.show_author_info">
              <div class="sidebar-author">
                <el-avatar :size="60" :src="blog?.owner_avatar || ''" />
                <h3>{{ blog?.owner_name }}</h3>
                <p>{{ blog?.owner_bio || '作者还没有填写简介。' }}</p>
              </div>
            </section>

            <section class="sidebar-card glass-card module-card" :style="getModuleCardStyle('tag_cloud')" v-if="mod === 'tag_cloud' && layout?.show_tag_cloud && tags.length > 0">
              <div class="sidebar-head">
                <h4>标签云</h4>
              </div>
              <div class="tag-cloud compact-tags">
                <button
                  v-for="tag in tags"
                  :key="tag.id"
                  class="filter-chip"
                  :class="{ active: selectedTag === tag.id }"
                  @click="selectTag(tag.id)"
                >
                  {{ tag.name }}
                </button>
              </div>
            </section>

            <section class="sidebar-card glass-card module-card" :style="getModuleCardStyle('hot_articles')" v-if="mod === 'hot_articles' && layout?.show_hot_articles">
              <div class="sidebar-head">
                <h4>推荐文章</h4>
              </div>
              <div class="hot-list compact-list">
                <button v-for="(post, index) in recommendedPosts" :key="post.id" class="hot-item" @click="openPost(post.id)">
                  <span class="hot-rank" :class="{ active: index < 3 }">{{ index + 1 }}</span>
                  <span class="hot-copy">
                    <strong>{{ post.title }}</strong>
                    <small>{{ post.view_count || 0 }} 阅读</small>
                  </span>
                </button>
              </div>
            </section>

            <section class="sidebar-card glass-card module-card" :style="getModuleCardStyle('stats')" v-if="mod === 'stats' && layout?.show_stats">
              <div class="sidebar-head">
                <h4>博客数据</h4>
              </div>
              <div class="stats-grid compact-stats">
                <div v-for="item in summaryStats" :key="item.label" class="stat-tile">
                  <span>{{ item.label }}</span>
                  <strong>{{ item.value }}</strong>
                </div>
              </div>
            </section>

            <section class="sidebar-card glass-card module-card" :style="getModuleCardStyle('word_cloud')" v-if="mod === 'word_cloud' && layout?.show_word_cloud">
              <div class="sidebar-head">
                <h4>词云图</h4>
              </div>
              <div v-if="tags.length > 0" class="word-cloud compact-cloud">
                <button
                  v-for="(tag, index) in tags.slice(0, 10)"
                  :key="tag.id"
                  class="word-item"
                  :style="getWordStyle(index)"
                  @click="selectTag(tag.id)"
                >
                  {{ tag.name }}
                </button>
              </div>
              <div v-else class="empty-module">暂无标签数据可展示。</div>
            </section>

            <section class="sidebar-card glass-card module-card" :style="getModuleCardStyle('article_list')" v-if="mod === 'article_list' && layout?.show_article_list !== 0">
              <div class="sidebar-head">
                <h4>最新文章</h4>
              </div>
              <div class="compact-posts">
                <button v-for="post in posts.slice(0, 5)" :key="'side-post-' + post.id" class="compact-post" @click="openPost(post.id)">
                  <span class="compact-dot"></span>
                  <span class="compact-copy">
                    <strong>{{ post.title }}</strong>
                    <small>{{ formatDate(post.published_at) }}</small>
                  </span>
                </button>
              </div>
            </section>
          </template>
        </aside>
      </section>
    </main>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { blogApi, categoryApi, postApi, tagApi } from '../../api'

const route = useRoute()
const router = useRouter()
const blogId = route.params.blogId

const blog = ref(null)
const layout = ref(null)
const posts = ref([])
const categories = ref([])
const tags = ref([])
const recommendedPosts = ref([])
const hasLoginSession = ref(false)
const page = ref(1)
const total = ref(0)
const selectedCategory = ref(null)
const selectedTag = ref(null)
const searchKeyword = ref('')

const pageSize = computed(() => layout.value?.articles_per_page || 10)
const themeColor = computed(() => layout.value?.primary_color || '#4f46e5')
const DEFAULT_FONT_COLOR = '#0f172a'
const DEFAULT_SURFACE_COLOR = '#ffffff'

const defaultMainOrder = ['article_list']
const defaultSidebarOrder = ['author_info', 'tag_cloud', 'hot_articles', 'stats']

const hexToRgba = (hex, alpha) => {
  if (!hex || typeof hex !== 'string') return `rgba(15, 23, 42, ${alpha})`
  const normalized = hex.replace('#', '')
  const fullHex = normalized.length === 3 ? normalized.split('').map((char) => char + char).join('') : normalized
  if (!/^[0-9a-fA-F]{6}$/.test(fullHex)) return `rgba(15, 23, 42, ${alpha})`
  const numeric = Number.parseInt(fullHex, 16)
  const red = (numeric >> 16) & 255
  const green = (numeric >> 8) & 255
  const blue = numeric & 255
  return `rgba(${red}, ${green}, ${blue}, ${alpha})`
}

const getParsedModuleOrder = () => {
  let order = layout.value?.module_order
  if (typeof order === 'string') {
    try {
      order = JSON.parse(order)
    } catch {
      order = null
    }
  }
  return order
}

const layoutTheme = computed(() => {
  const order = getParsedModuleOrder()
  const theme = order && typeof order === 'object' && !Array.isArray(order) ? order.theme || {} : {}
  return {
    fontColor: theme.fontColor || DEFAULT_FONT_COLOR,
    surfaceColor: theme.backgroundColor || DEFAULT_SURFACE_COLOR
  }
})

const moduleThemeMap = computed(() => {
  const order = getParsedModuleOrder()
  return order && typeof order === 'object' && !Array.isArray(order) ? order.moduleStyles || {} : {}
})

const getModuleTheme = (key) => {
  const style = moduleThemeMap.value[key] || {}
  return {
    fontColor: style.fontColor || layoutTheme.value.fontColor,
    backgroundColor: style.backgroundColor || layoutTheme.value.surfaceColor
  }
}

const getModuleCardStyle = (key) => {
  const moduleTheme = getModuleTheme(key)
  return {
    '--module-font': moduleTheme.fontColor,
    '--module-font-muted': hexToRgba(moduleTheme.fontColor, 0.76),
    '--module-font-soft': hexToRgba(moduleTheme.fontColor, 0.56),
    '--module-border': hexToRgba(moduleTheme.fontColor, 0.12),
    '--module-surface-soft': hexToRgba(moduleTheme.backgroundColor, 0.84),
    '--module-surface-strong': hexToRgba(moduleTheme.backgroundColor, 0.95)
  }
}

const themeVars = computed(() => ({
  '--theme-color': themeColor.value,
  '--theme-color-soft': hexToRgba(themeColor.value, 0.12),
  '--theme-color-medium': hexToRgba(themeColor.value, 0.2),
  '--theme-color-strong': hexToRgba(themeColor.value, 0.34),
  '--theme-text': layoutTheme.value.fontColor,
  '--theme-text-muted': hexToRgba(layoutTheme.value.fontColor, 0.76),
  '--theme-text-soft': hexToRgba(layoutTheme.value.fontColor, 0.56),
  '--theme-text-faint': hexToRgba(layoutTheme.value.fontColor, 0.38),
  '--theme-surface': layoutTheme.value.surfaceColor,
  '--theme-surface-soft': hexToRgba(layoutTheme.value.surfaceColor, 0.84),
  '--theme-surface-strong': hexToRgba(layoutTheme.value.surfaceColor, 0.94),
  '--theme-border': hexToRgba(layoutTheme.value.fontColor, 0.12)
}))

const blogHomeStyle = computed(() => {
  const styles = {
    minHeight: '100vh',
    backgroundColor: layoutTheme.value.surfaceColor,
    color: layoutTheme.value.fontColor
  }
  if (layout.value?.background_image) {
    styles.backgroundImage = `linear-gradient(180deg, ${hexToRgba(layoutTheme.value.surfaceColor, 0.82)}, ${hexToRgba(layoutTheme.value.surfaceColor, 0.94)}), url(${layout.value.background_image})`
    styles.backgroundSize = 'cover'
    styles.backgroundAttachment = 'fixed'
    styles.backgroundPosition = 'center'
  }
  return styles
})

const layoutZones = computed(() => {
  const order = getParsedModuleOrder()

  if (order && typeof order === 'object' && !Array.isArray(order) && order.main) {
    return {
      main: order.main || defaultMainOrder,
      sidebar: order.sidebar || defaultSidebarOrder,
      sidebarPosition: order.sidebarPosition || 'right'
    }
  }

  const sidebarOrder = Array.isArray(order) && order.length > 0 ? order : defaultSidebarOrder
  return { main: defaultMainOrder, sidebar: sidebarOrder, sidebarPosition: 'right' }
})

const summaryStats = computed(() => [
  {
    label: '文章总数',
    value: total.value,
    description: '当前博客已发布的内容量'
  },
  {
    label: '分类数量',
    value: categories.value.length,
    description: '帮助读者更快浏览主题'
  },
  {
    label: '标签数量',
    value: tags.value.length,
    description: '帮助读者快速查找相关内容'
  },
  {
    label: '推荐内容',
    value: recommendedPosts.value.length,
    description: hasLoginSession.value ? '基于互动行为生成推荐结果' : '登录后可获得更精准的推荐内容'
  }
])

const recommendationDescription = computed(() => (
  hasLoginSession.value
    ? '基于你的点赞、收藏和评论行为生成个性化推荐'
    : '当前展示站内推荐结果，登录后可获得更精准的个性化推荐'
))

const formatDate = (value) => (value ? new Date(value).toLocaleDateString('zh-CN') : '')

const getWordStyle = (index) => {
  const sizes = ['15px', '18px', '22px', '17px', '20px', '24px']
  return {
    fontSize: sizes[index % sizes.length],
    background: index % 2 === 0 ? 'var(--theme-color-soft)' : 'var(--module-surface-soft, var(--theme-surface-soft))',
    color: index % 2 === 0 ? 'var(--theme-color)' : 'var(--module-font-muted, var(--theme-text-muted))'
  }
}

const loadPosts = async () => {
  const params = { page: page.value, pageSize: pageSize.value, sort: layout.value?.article_sort || 'latest' }
  if (selectedCategory.value) params.categoryId = selectedCategory.value
  if (selectedTag.value) params.tagId = selectedTag.value
  const res = await postApi.list(blogId, params)
  posts.value = res.data.list || []
  total.value = res.data.total || 0
}

const loadRecommendations = async () => {
  const res = await postApi.recommend(blogId, { limit: 5 })
  recommendedPosts.value = res.data || []
}

const selectCategory = async (categoryId) => {
  selectedCategory.value = categoryId
  page.value = 1
  await loadPosts()
}

const selectTag = async (tagId) => {
  selectedTag.value = selectedTag.value === tagId ? null : tagId
  page.value = 1
  await loadPosts()
}

const resetFilters = async () => {
  selectedCategory.value = null
  selectedTag.value = null
  page.value = 1
  await loadPosts()
}

const handleHeaderSearch = () => {
  if (!searchKeyword.value.trim()) return
  router.push({ path: '/search', query: { q: searchKeyword.value } })
}

const openPost = (postId) => {
  router.push(`/blog/${blogId}/post/${postId}`)
}

onMounted(async () => {
  hasLoginSession.value = !!localStorage.getItem('token')

  const [blogRes, layoutRes, categoryRes, tagRes] = await Promise.all([
    blogApi.detail(blogId),
    blogApi.getLayout(blogId),
    categoryApi.list(blogId),
    tagApi.list(blogId)
  ])

  blog.value = blogRes.data
  layout.value = layoutRes.data
  categories.value = categoryRes.data || []
  tags.value = tagRes.data || []

  await Promise.all([loadPosts(), loadRecommendations()])
})
</script>

<style scoped>
.blog-home {
  min-height: 100vh;
  padding: 16px;
  color: var(--theme-text);
}

.glass-card {
  background: linear-gradient(180deg, var(--theme-surface-strong), var(--theme-surface-soft));
  border-color: var(--theme-border);
}

.module-card {
  background: linear-gradient(180deg, var(--module-surface-strong, var(--theme-surface-strong)), var(--module-surface-soft, var(--theme-surface-soft)));
  border-color: var(--module-border, var(--theme-border));
  color: var(--module-font, var(--theme-text));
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
  gap: 16px;
}

.nav-back {
  border: 0;
  border-radius: 999px;
  padding: 11px 16px;
  background: var(--theme-color-soft);
  color: var(--theme-color);
  cursor: pointer;
}

.nav-title {
  display: flex;
  flex-direction: column;
  min-width: 160px;
}

.nav-title-kicker {
  font-size: 11px;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--theme-color);
  margin-bottom: 4px;
}

.nav-title strong {
  font-size: 18px;
  color: var(--theme-text);
}

.nav-search {
  flex: 1;
}

.blog-shell {
  max-width: 1320px;
  margin: 0 auto;
}

.blog-hero {
  display: grid;
  grid-template-columns: minmax(0, 1.25fr) minmax(320px, 0.95fr);
  gap: 22px;
  padding: 28px;
  margin-bottom: 30px;
  position: relative;
  overflow: hidden;
}

.blog-hero::after {
  content: '';
  position: absolute;
  inset: auto -40px -60px auto;
  width: 220px;
  height: 220px;
  border-radius: 999px;
  background: radial-gradient(circle, var(--theme-color-medium), transparent 70%);
}

.hero-copy {
  position: relative;
  z-index: 1;
}

.hero-copy h1 {
  margin: 18px 0 14px;
  font-size: clamp(32px, 4vw, 46px);
  color: var(--theme-text);
  line-height: 1.1;
}

.hero-copy p {
  max-width: 720px;
  color: var(--theme-text-muted);
  line-height: 1.8;
}

.hero-author {
  display: inline-flex;
  align-items: center;
  gap: 14px;
  margin-top: 26px;
  padding: 14px 18px;
  border-radius: 18px;
  background: var(--theme-surface-soft);
  border: 1px solid var(--theme-border);
}

.hero-author strong {
  display: block;
  color: var(--theme-text);
  margin-bottom: 4px;
}

.hero-author small {
  color: var(--theme-text-soft);
}

.hero-stats {
  position: relative;
  z-index: 1;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.hero-stat-card {
  padding: 20px;
  border-radius: 20px;
  background: linear-gradient(180deg, var(--theme-surface-strong), var(--theme-surface-soft));
  border: 1px solid var(--theme-border);
}

.hero-stat-card span,
.stat-tile span {
  display: block;
  color: var(--theme-text-soft);
  font-size: 13px;
}

.hero-stat-card strong,
.stat-tile strong {
  display: block;
  margin: 12px 0 8px;
  font-size: 32px;
  line-height: 1;
  color: var(--theme-color);
}

.hero-stat-card small {
  color: var(--theme-text-muted);
  line-height: 1.6;
}

.blog-main {
  display: flex;
  gap: 22px;
}

.blog-main.sidebar-left {
  flex-direction: row-reverse;
}

.content-area {
  flex: 1;
  min-width: 0;
}

.sidebar {
  width: 320px;
  flex-shrink: 0;
}

.content-module,
.sidebar-card,
.post-card {
  padding: 22px;
  margin-bottom: 18px;
}

.module-head,
.sidebar-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
}

.module-head h3,
.sidebar-head h4 {
  font-size: 22px;
  color: var(--module-font, var(--theme-text));
}

.module-head p,
.sidebar-head p,
.author-banner-copy p,
.sidebar-author p,
.empty-module {
  margin-top: 10px;
  color: var(--module-font-soft, var(--theme-text-soft));
  line-height: 1.7;
}

.slim-head h3 {
  font-size: 18px;
}

.filter-reset {
  border: 0;
  border-radius: 999px;
  padding: 10px 14px;
  background: var(--module-surface-soft, var(--theme-surface-soft));
  color: var(--module-font-muted, var(--theme-text-muted));
  border: 1px solid var(--module-border, var(--theme-border));
  cursor: pointer;
}

.category-tabs,
.tag-cloud,
.word-cloud {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 18px;
}

.filter-chip,
.tag-pill,
.word-item {
  border: 1px solid var(--module-border, var(--theme-border));
  border-radius: 999px;
  padding: 10px 14px;
  background: var(--module-surface-soft, var(--theme-surface-soft));
  color: var(--module-font-muted, var(--theme-text-muted));
  cursor: pointer;
}

.filter-chip.active {
  background: var(--theme-color);
  color: #ffffff;
  box-shadow: 0 14px 30px var(--theme-color-medium);
}

.empty-state {
  padding: 40px 24px;
  margin-bottom: 18px;
  text-align: center;
  color: var(--module-font-soft, var(--theme-text-soft));
}

.post-card {
  display: flex;
  gap: 18px;
  cursor: pointer;
}

.post-cover {
  width: 220px;
  height: 150px;
  object-fit: cover;
  border-radius: 18px;
  flex-shrink: 0;
}

.post-info {
  flex: 1;
  min-width: 0;
}

.post-topline,
.post-meta,
.author-banner {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.meta-badge {
  padding: 7px 12px;
  border-radius: 999px;
  background: var(--theme-color-soft);
  color: var(--theme-color);
  font-size: 12px;
}

.meta-date {
  color: var(--module-font-soft, var(--theme-text-soft));
  font-size: 13px;
}

.post-title-row {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 14px 0 12px;
}

.post-title-row h4 {
  font-size: 24px;
  color: var(--module-font, var(--theme-text));
  line-height: 1.4;
}

.post-summary {
  color: var(--module-font-muted, var(--theme-text-muted));
  line-height: 1.8;
}

.post-meta {
  margin-top: 16px;
  color: var(--module-font-soft, var(--theme-text-soft));
  font-size: 13px;
}

.post-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 16px;
}

.tag-pill {
  cursor: default;
}

.page-pagination {
  display: flex;
  justify-content: center;
  margin: 6px 0 20px;
}

.author-banner {
  gap: 18px;
}

.author-banner-copy h3,
.sidebar-author h3 {
  font-size: 22px;
  color: var(--module-font, var(--theme-text));
}

.hot-list {
  margin-top: 18px;
}

.hot-item,
.compact-post {
  width: 100%;
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 14px 0;
  border: 0;
  border-top: 1px solid var(--module-border, var(--theme-border));
  background: transparent;
  text-align: left;
  cursor: pointer;
}

.hot-item:first-of-type,
.compact-post:first-of-type {
  border-top: 0;
}

.hot-rank {
  width: 32px;
  height: 32px;
  border-radius: 12px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: var(--module-surface-soft, var(--theme-surface-soft));
  color: var(--module-font-soft, var(--theme-text-soft));
  font-weight: 700;
  flex-shrink: 0;
  border: 1px solid var(--module-border, var(--theme-border));
}

.hot-rank.active {
  background: var(--theme-color);
  color: #ffffff;
}

.hot-copy,
.compact-copy {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.hot-copy strong,
.compact-copy strong {
  color: var(--module-font, var(--theme-text));
  line-height: 1.5;
}

.hot-copy small,
.compact-copy small {
  color: var(--module-font-soft, var(--theme-text-soft));
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
  margin-top: 18px;
}

.stat-tile {
  padding: 18px;
  border-radius: 18px;
  background: linear-gradient(180deg, var(--theme-surface-strong), var(--theme-surface-soft));
  border: 1px solid var(--theme-border);
}

.module-card .stat-tile {
  background: linear-gradient(180deg, var(--module-surface-strong, var(--theme-surface-strong)), var(--module-surface-soft, var(--theme-surface-soft)));
  border: 1px solid var(--module-border, var(--theme-border));
}

.module-card .stat-tile span {
  color: var(--module-font-soft, var(--theme-text-soft));
}

.module-card .stat-tile strong {
  color: var(--module-font, var(--theme-text));
}

.sidebar-author {
  text-align: center;
}

.sidebar-author :deep(.el-avatar) {
  margin-bottom: 14px;
}

.compact-tags,
.compact-cloud {
  margin-top: 14px;
}

.compact-stats {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  margin-top: 14px;
}

.compact-posts {
  margin-top: 12px;
}

.compact-dot {
  width: 8px;
  height: 8px;
  margin-top: 7px;
  border-radius: 999px;
  background: var(--theme-color);
  flex-shrink: 0;
}

@media (max-width: 1200px) {
  .blog-hero,
  .blog-main {
    grid-template-columns: 1fr;
    flex-direction: column;
  }

  .sidebar {
    width: 100%;
  }

  .stats-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 768px) {
  .blog-home {
    padding: 12px;
  }

  .navbar {
    top: 12px;
  }

  .nav-content {
    flex-wrap: wrap;
    padding: 14px;
  }

  .nav-search {
    width: 100%;
    order: 3;
  }

  .blog-hero,
  .content-module,
  .sidebar-card,
  .post-card {
    padding: 18px;
  }

  .hero-stats,
  .stats-grid,
  .compact-stats {
    grid-template-columns: 1fr;
  }

  .post-card {
    flex-direction: column;
  }

  .post-cover {
    width: 100%;
    height: 190px;
  }

  .post-title-row h4 {
    font-size: 20px;
  }
}

@media (max-width: 480px) {
  .hero-copy h1 {
    font-size: 28px;
  }

  .nav-title strong {
    font-size: 16px;
  }

  .module-head,
  .sidebar-head {
    flex-direction: column;
  }
}
</style>
