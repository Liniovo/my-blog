<template>
  <div>
    <el-card>
      <template #header>
        <div style="display: flex; justify-content: space-between; align-items: center;">
          <span>文章管理</span>
          <el-button type="primary" @click="$router.push('/blogger/post/create')">写文章</el-button>
        </div>
      </template>
      <el-tabs v-model="statusFilter" @tab-change="loadPosts">
        <el-tab-pane label="全部" name="all" />
        <el-tab-pane label="已发布" name="1" />
        <el-tab-pane label="草稿" name="0" />
        <el-tab-pane label="回收站" name="2" />
      </el-tabs>
      <el-table :data="posts" stripe v-loading="loading">
        <el-table-column prop="title" label="标题" min-width="200">
          <template #default="{ row }">
            <el-tag v-if="row.is_top" type="danger" size="small" style="margin-right: 4px;">置顶</el-tag>
            {{ row.title }}
          </template>
        </el-table-column>
        <el-table-column prop="category_name" label="分类" width="100" />
        <el-table-column label="标签" width="160">
          <template #default="{ row }">
            <el-tag v-for="t in row.tags" :key="t.id" size="small" style="margin: 2px;">{{ t.name }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="view_count" label="阅读" width="70" />
        <el-table-column prop="like_count" label="点赞" width="70" />
        <el-table-column prop="favorite_count" label="收藏" width="70" />
        <el-table-column prop="comment_count" label="评论" width="70" />
        <el-table-column label="状态" width="80">
          <template #default="{ row }">
            <el-tag :type="row.status === 1 ? 'success' : row.status === 0 ? 'info' : 'danger'" size="small">
              {{ row.status === 1 ? '已发布' : row.status === 0 ? '草稿' : '回收站' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="220">
          <template #default="{ row }">
            <template v-if="row.status !== 2">
              <el-button type="primary" text size="small" @click="$router.push(`/blogger/post/edit/${row.id}`)">编辑</el-button>
              <el-button type="danger" text size="small" @click="handleDelete(row)">删除</el-button>
            </template>
            <template v-else>
              <el-button type="success" text size="small" @click="handleRestore(row)">恢复</el-button>
              <el-button type="danger" text size="small" @click="handlePermanentDelete(row)">彻底删除</el-button>
            </template>
          </template>
        </el-table-column>
      </el-table>
      <el-pagination v-if="total > pageSize" background layout="prev, pager, next" :total="total" :page-size="pageSize" v-model:current-page="page" @current-change="loadPosts" style="margin-top: 16px; justify-content: flex-end; display: flex;" />
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { postApi } from '../../api'
import { ElMessage, ElMessageBox } from 'element-plus'

const props = defineProps({ blog: Object })
const posts = ref([])
const total = ref(0)
const page = ref(1)
const pageSize = 10
const loading = ref(false)
const statusFilter = ref('all')

const loadPosts = async () => {
  if (!props.blog) return
  loading.value = true
  const params = { page: page.value, pageSize }
  if (statusFilter.value !== 'all') params.status = statusFilter.value
  try {
    const res = await postApi.myList(props.blog.id, params)
    posts.value = res.data.list
    total.value = res.data.total
  } catch (e) {} finally { loading.value = false }
}

const handleDelete = async (row) => {
  await ElMessageBox.confirm('确定将该文章移入回收站？', '提示', { type: 'warning' })
  await postApi.remove(props.blog.id, row.id)
  ElMessage.success('已移入回收站')
  loadPosts()
}

const handlePermanentDelete = async (row) => {
  await ElMessageBox.confirm('确定彻底删除该文章？此操作不可恢复！', '警告', { type: 'error', confirmButtonText: '彻底删除', cancelButtonText: '取消' })
  await postApi.permanentRemove(props.blog.id, row.id)
  ElMessage.success('彻底删除成功')
  loadPosts()
}

const handleRestore = async (row) => {
  await ElMessageBox.confirm('确定恢复该文章？', '提示', { type: 'info' })
  await postApi.restore(props.blog.id, row.id)
  ElMessage.success('恢复成功')
  loadPosts()
}

onMounted(loadPosts)
</script>
