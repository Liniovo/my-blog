<template>
  <div class="post-detail-page">
    <header class="navbar">
      <div class="nav-content">
        <h1 class="logo" @click="$router.push(`/blog/${blogId}`)">← 返回博客</h1>
        <span class="blog-title">{{ post?.title }}</span>
      </div>
    </header>

    <main class="detail-main" v-if="post">
      <article class="article">
        <h1 class="article-title">{{ post.title }}</h1>
        <div class="article-meta">
          <el-avatar :size="32" :src="post.author_avatar || ''" />
          <span>{{ post.author_name }}</span>
          <span>·</span>
          <span>{{ formatDate(post.published_at) }}</span>
          <span>·</span>
          <span>{{ post.view_count }} 阅读</span>
          <span v-if="post.category_name">·</span>
          <el-tag v-if="post.category_name" size="small">{{ post.category_name }}</el-tag>
        </div>
        <div class="article-tags" v-if="post.tags && post.tags.length">
          <el-tag v-for="tag in post.tags" :key="tag.id" size="small" type="info" style="margin-right: 4px;">{{ tag.name }}</el-tag>
        </div>
        <div class="article-content" v-html="post.content"></div>

        <!-- 点赞收藏区域 -->
        <div class="article-actions">
          <div class="action-btn" :class="{ active: post.isLiked }" @click="handleLike">
            <el-icon :size="22"><StarFilled v-if="post.isLiked" /><Star v-else /></el-icon>
            <span>点赞 {{ post.like_count || 0 }}</span>
          </div>
          <div class="action-btn" :class="{ active: post.isFavorited }" @click="handleFavorite">
            <el-icon :size="22"><CollectionTag v-if="post.isFavorited" /><Collection v-else /></el-icon>
            <span>收藏 {{ post.favorite_count || 0 }}</span>
          </div>
        </div>
      </article>

      <!-- 相关推荐 -->
      <div class="related" v-if="post.relatedPosts && post.relatedPosts.length > 0">
        <h3>相关文章推荐</h3>
        <div v-for="rp in post.relatedPosts" :key="rp.id" class="related-item" @click="$router.push(`/blog/${blogId}/post/${rp.id}`)">
          <span>{{ rp.title }}</span>
          <span class="related-views">{{ rp.view_count }} 阅读</span>
        </div>
      </div>

      <!-- 评论区 -->
      <div class="comments-section">
        <h3>评论 ({{ totalComments }})</h3>
        <div class="comment-input" v-if="userStore.isLoggedIn">
          <el-input v-model="commentContent" type="textarea" :rows="3" placeholder="说点什么..." />
          <el-button type="primary" @click="submitComment" :loading="commentLoading" style="margin-top: 8px;">发表评论</el-button>
        </div>
        <div v-else class="login-tip">
          <router-link to="/login">登录</router-link> 后发表评论
        </div>

        <div class="comment-list">
          <div v-for="comment in comments" :key="comment.id" class="comment-item">
            <div class="comment-header">
              <el-avatar :size="32" :src="comment.avatar || ''" />
              <span class="comment-user">{{ comment.username }}</span>
              <span class="comment-time">{{ formatDate(comment.created_at) }}</span>
              <el-button v-if="canDeleteComment(comment)" type="danger" text size="small" @click="deleteComment(comment.id)">删除</el-button>
            </div>
            <div class="comment-body">{{ comment.content }}</div>
            <el-button type="primary" text size="small" @click="replyTo = comment; replyContent = ''">回复</el-button>

            <!-- 回复输入框 -->
            <div v-if="replyTo?.id === comment.id" class="reply-input">
              <el-input v-model="replyContent" size="small" placeholder="回复..." />
              <el-button size="small" type="primary" @click="submitReply(comment.id)" :loading="commentLoading">回复</el-button>
              <el-button size="small" @click="replyTo = null">取消</el-button>
            </div>

            <!-- 子评论 -->
            <div v-for="child in comment.children" :key="child.id" class="comment-item child-comment">
              <div class="comment-header">
                <el-avatar :size="24" :src="child.avatar || ''" />
                <span class="comment-user">{{ child.username }}</span>
                <span class="comment-time">{{ formatDate(child.created_at) }}</span>
                <el-button v-if="canDeleteComment(child)" type="danger" text size="small" @click="deleteComment(child.id)">删除</el-button>
              </div>
              <div class="comment-body">{{ child.content }}</div>
            </div>
          </div>
        </div>
      </div>
    </main>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useUserStore } from '../../stores/user'
import { postApi, commentApi } from '../../api'
import { ElMessage } from 'element-plus'
import { Star, StarFilled, Collection, CollectionTag } from '@element-plus/icons-vue'

const route = useRoute()
const userStore = useUserStore()
const blogId = computed(() => route.params.blogId)
const postId = computed(() => route.params.postId)
const post = ref(null)
const comments = ref([])
const totalComments = computed(() => {
  const countChildren = (items) => items.reduce((total, item) => total + 1 + countChildren(item.children || []), 0)
  return countChildren(comments.value)
})
const commentContent = ref('')
const commentLoading = ref(false)
const replyTo = ref(null)
const replyContent = ref('')

const formatDate = (d) => d ? new Date(d).toLocaleDateString('zh-CN') : ''

const canDeleteComment = (c) => {
  if (!userStore.user) return false
  return c.user_id === userStore.user.id || post.value?.canManageComments || userStore.isAdmin
}

const loadPost = async () => {
  post.value = null
  const res = await postApi.detail(blogId.value, postId.value)
  post.value = res.data
}

const loadComments = async () => {
  const res = await commentApi.list(postId.value)
  comments.value = res.data
}

const handleLike = async () => {
  if (!userStore.isLoggedIn) return ElMessage.warning('请先登录')
  const res = await postApi.toggleLike(postId.value)
  post.value.isLiked = res.data.liked
  post.value.like_count = post.value.like_count + (res.data.liked ? 1 : -1)
  ElMessage.success(res.message)
}

const handleFavorite = async () => {
  if (!userStore.isLoggedIn) return ElMessage.warning('请先登录')
  const res = await postApi.toggleFavorite(postId.value)
  post.value.isFavorited = res.data.favorited
  post.value.favorite_count = post.value.favorite_count + (res.data.favorited ? 1 : -1)
  ElMessage.success(res.message)
}

const submitComment = async () => {
  if (!commentContent.value.trim()) return
  commentLoading.value = true
  try {
    await commentApi.create(postId.value, { content: commentContent.value })
    commentContent.value = ''
    ElMessage.success('评论成功')
    await loadComments()
  } catch (e) {
    ElMessage.error(e?.message || '评论失败')
  } finally { commentLoading.value = false }
}

const submitReply = async (parentId) => {
  if (!replyContent.value.trim()) return
  commentLoading.value = true
  try {
    await commentApi.create(postId.value, { content: replyContent.value, parentId })
    replyTo.value = null
    replyContent.value = ''
    ElMessage.success('回复成功')
    await loadComments()
  } catch (e) {
    ElMessage.error(e?.message || '回复失败')
  } finally { commentLoading.value = false }
}

const deleteComment = async (id) => {
  await commentApi.remove(id)
  ElMessage.success('删除成功')
  await loadComments()
}

// 监听路由参数变化，点击相关文章时重新加载
watch(() => route.params.postId, async (newId, oldId) => {
  if (newId && newId !== oldId) {
    window.scrollTo(0, 0)
    await loadPost()
    await loadComments()
  }
})

onMounted(async () => {
  await loadPost()
  await loadComments()
})
</script>

<style scoped>
.navbar { background: #fff; box-shadow: 0 2px 8px rgba(0,0,0,0.06); padding: 0 20px; position: sticky; top: 0; z-index: 100; }
.nav-content { max-width: 900px; margin: 0 auto; display: flex; align-items: center; height: 60px; gap: 20px; }
.logo { font-size: 16px; color: #409eff; cursor: pointer; white-space: nowrap; }
.blog-title { font-size: 16px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.detail-main { max-width: 900px; margin: 30px auto; padding: 0 20px; }
.article { background: #fff; border-radius: 12px; padding: 40px; box-shadow: 0 2px 12px rgba(0,0,0,0.06); }
.article-title { font-size: 28px; margin-bottom: 16px; line-height: 1.4; }
.article-meta { display: flex; align-items: center; gap: 8px; color: #999; font-size: 14px; margin-bottom: 12px; flex-wrap: wrap; }
.article-tags { margin-bottom: 20px; }
.article-content { line-height: 1.8; font-size: 16px; color: #333; }
.article-content :deep(img) { max-width: 100%; border-radius: 8px; margin: 12px 0; }
.article-content :deep(pre) { background: #f5f7fa; padding: 16px; border-radius: 8px; overflow-x: auto; }
.article-content :deep(code) { background: #f5f7fa; padding: 2px 6px; border-radius: 4px; font-size: 14px; }
.article-content :deep(blockquote) { border-left: 4px solid #409eff; padding-left: 16px; color: #666; margin: 12px 0; }

/* 点赞收藏 */
.article-actions { display: flex; gap: 24px; justify-content: center; margin-top: 32px; padding-top: 24px; border-top: 1px solid #f0f0f0; }
.action-btn { display: flex; align-items: center; gap: 6px; padding: 10px 24px; border-radius: 24px; background: #f5f7fa; cursor: pointer; transition: all 0.3s; user-select: none; font-size: 14px; color: #666; }
.action-btn:hover { background: #ecf5ff; color: #409eff; }
.action-btn.active { background: #ecf5ff; color: #409eff; }

.related { background: #fff; border-radius: 12px; padding: 24px; margin-top: 20px; box-shadow: 0 2px 12px rgba(0,0,0,0.06); }
.related h3 { font-size: 18px; margin-bottom: 12px; }
.related-item { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #f0f0f0; cursor: pointer; }
.related-item:hover { color: #409eff; }
.related-views { color: #999; font-size: 12px; }

.comments-section { background: #fff; border-radius: 12px; padding: 24px; margin-top: 20px; box-shadow: 0 2px 12px rgba(0,0,0,0.06); }
.comments-section h3 { font-size: 18px; margin-bottom: 16px; }
.comment-input { margin-bottom: 20px; }
.login-tip { color: #999; margin-bottom: 20px; }
.login-tip a { color: #409eff; }
.comment-item { padding: 16px 0; border-bottom: 1px solid #f5f5f5; }
.comment-header { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; flex-wrap: wrap; }
.comment-user { font-weight: bold; font-size: 14px; }
.comment-time { color: #999; font-size: 12px; }
.comment-body { font-size: 14px; line-height: 1.6; margin-left: 40px; }
.child-comment { margin-left: 40px; padding: 12px 0; }
.reply-input { display: flex; gap: 8px; margin-top: 8px; margin-left: 40px; flex-wrap: wrap; }

/* 响应式适配 */
@media (max-width: 768px) {
  .nav-content { gap: 10px; }
  .blog-title { display: none; }
  .detail-main { padding: 0 12px; margin: 16px auto; }
  .article { padding: 20px 16px; }
  .article-title { font-size: 20px; }
  .article-content { font-size: 15px; }
  .article-actions { gap: 12px; }
  .action-btn { padding: 8px 16px; font-size: 13px; }
  .comment-body { margin-left: 0; }
  .child-comment { margin-left: 20px; }
  .reply-input { margin-left: 0; }
  .related-item { flex-direction: column; gap: 4px; }
}
</style>
