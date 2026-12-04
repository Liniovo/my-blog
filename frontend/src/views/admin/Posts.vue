<template>
  <el-card header="文章管理">
    <el-table :data="posts" stripe v-loading="loading">
      <el-table-column prop="id" label="ID" width="60" />
      <el-table-column prop="title" label="标题" min-width="200" show-overflow-tooltip />
      <el-table-column prop="author_name" label="作者" width="100" />
      <el-table-column prop="blog_name" label="博客" width="120" />
      <el-table-column prop="view_count" label="阅读" width="70" />
      <el-table-column label="状态" width="80">
        <template #default="{ row }">
          <el-tag :type="row.status === 1 ? 'success' : row.status === 0 ? 'info' : 'danger'" size="small">
            {{ row.status === 1 ? '发布' : row.status === 0 ? '草稿' : '已删' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="80">
        <template #default="{ row }">
          <el-button v-if="row.status !== 2" type="danger" text size="small" @click="handleDelete(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>
    <el-pagination v-if="total > pageSize" background layout="prev, pager, next" :total="total" :page-size="pageSize" v-model:current-page="page" @current-change="load" style="margin-top: 16px; justify-content: flex-end; display: flex;" />
  </el-card>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { adminApi } from '../../api'
import { ElMessage, ElMessageBox } from 'element-plus'

const posts = ref([])
const total = ref(0)
const page = ref(1)
const pageSize = 20
const loading = ref(false)

const load = async () => {
  loading.value = true
  try {
    const res = await adminApi.postList({ page: page.value, pageSize })
    posts.value = res.data.list
    total.value = res.data.total
  } catch (e) {} finally { loading.value = false }
}

const handleDelete = async (row) => {
  await ElMessageBox.confirm('确定删除该文章？', '提示', { type: 'warning' })
  await adminApi.deletePost(row.id)
  ElMessage.success('删除成功')
  load()
}

onMounted(load)
</script>
