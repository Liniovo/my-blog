<template>
  <div class="search-page">
    <header class="navbar">
      <div class="nav-content">
        <h1 class="logo" @click="$router.push('/')">博客平台</h1>
        <div class="nav-search">
          <el-input v-model="keyword" placeholder="搜索文章..." @keyup.enter="doSearch" clearable>
            <template #append>
              <el-button @click="doSearch" icon="Search" />
            </template>
          </el-input>
        </div>
      </div>
    </header>
    <main class="main-content">
      <h2>搜索结果：「{{ $route.query.q }}」共 {{ total }} 篇</h2>
      <div v-if="posts.length === 0 && !loading" class="empty">暂无搜索结果</div>
      <div v-for="post in posts" :key="post.id" class="post-item" @click="$router.push(`/blog/${post.blog_id}/post/${post.id}`)">
        <div class="post-info">
          <h3>{{ post.title }}</h3>
          <p>{{ post.summary || '' }}</p>
          <span class="meta">{{ post.author_name }} · {{ post.blog_name }} · {{ post.view_count }} 阅读 · {{ post.like_count || 0 }} 点赞 · {{ post.favorite_count || 0 }} 收藏</span>
        </div>
        <img v-if="post.cover" :src="post.cover" class="post-cover" />
      </div>
      <el-pagination v-if="total > pageSize" background layout="prev, pager, next" :total="total" :page-size="pageSize" v-model:current-page="page" @current-change="doSearch" style="margin-top: 20px; justify-content: center; display: flex;" />
    </main>
  </div>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { postApi } from '../../api'

const route = useRoute()
const router = useRouter()
const keyword = ref(route.query.q || '')
const posts = ref([])
const total = ref(0)
const page = ref(1)
const pageSize = 10
const loading = ref(false)

const doSearch = async () => {
  if (!keyword.value.trim()) return
  router.replace({ query: { q: keyword.value } })
  loading.value = true
  try {
    const res = await postApi.search({ q: keyword.value, page: page.value, pageSize })
    posts.value = res.data.list
    total.value = res.data.total
  } catch (e) {} finally { loading.value = false }
}

watch(() => route.query.q, (val) => {
  if (val) { keyword.value = val; page.value = 1; doSearch() }
})

onMounted(() => { if (keyword.value) doSearch() })
</script>

<style scoped>
.navbar { background: #fff; box-shadow: 0 2px 8px rgba(0,0,0,0.06); padding: 0 20px; position: sticky; top: 0; z-index: 100; }
.nav-content { max-width: 1200px; margin: 0 auto; display: flex; align-items: center; height: 60px; gap: 20px; }
.logo { font-size: 20px; color: #409eff; cursor: pointer; white-space: nowrap; }
.nav-search { flex: 1; max-width: 500px; }
.main-content { max-width: 800px; margin: 30px auto; padding: 0 20px; }
.main-content h2 { margin-bottom: 20px; font-size: 18px; color: #666; }
.empty { text-align: center; color: #999; padding: 60px 0; }
.post-item { display: flex; background: #fff; border-radius: 8px; padding: 20px; margin-bottom: 12px; cursor: pointer; box-shadow: 0 1px 4px rgba(0,0,0,0.06); }
.post-item:hover h3 { color: #409eff; }
.post-info { flex: 1; min-width: 0; }
.post-info h3 { font-size: 16px; margin-bottom: 8px; }
.post-info p { color: #666; font-size: 14px; margin-bottom: 8px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.meta { color: #999; font-size: 12px; }
.post-cover { width: 120px; height: 80px; object-fit: cover; border-radius: 6px; margin-left: 16px; flex-shrink: 0; }

/* 响应式适配 */
@media (max-width: 768px) {
  .nav-content { gap: 10px; }
  .logo { font-size: 16px; }
  .nav-search { max-width: none; }
  .main-content { padding: 0 12px; margin: 16px auto; }
  .main-content h2 { font-size: 15px; }
  .post-item { flex-direction: column-reverse; padding: 16px; }
  .post-cover { width: 100%; height: 140px; margin-left: 0; margin-bottom: 12px; }
  .post-info h3 { font-size: 15px; }
}
</style>
