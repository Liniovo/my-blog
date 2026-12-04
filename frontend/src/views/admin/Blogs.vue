<template>
  <el-card header="博客管理">
    <el-table :data="blogs" stripe v-loading="loading">
      <el-table-column prop="id" label="ID" width="60" />
      <el-table-column prop="name" label="博客名称" min-width="150" />
      <el-table-column prop="owner_name" label="博主" width="120" />
      <el-table-column prop="description" label="简介" min-width="200" show-overflow-tooltip />
      <el-table-column label="状态" width="80">
        <template #default="{ row }">
          <el-tag :type="row.status === 1 ? 'success' : 'danger'" size="small">{{ row.status === 1 ? '正常' : '下线' }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="100">
        <template #default="{ row }">
          <el-button v-if="row.status === 1" type="danger" text size="small" @click="toggleStatus(row, 0)">下线</el-button>
          <el-button v-else type="success" text size="small" @click="toggleStatus(row, 1)">恢复</el-button>
        </template>
      </el-table-column>
    </el-table>
    <el-pagination v-if="total > pageSize" background layout="prev, pager, next" :total="total" :page-size="pageSize" :current-page="page" @update:current-page="page = $event" @current-change="load" style="margin-top: 16px; justify-content: flex-end; display: flex;" />
  </el-card>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { adminApi } from '../../api'
import { ElMessage } from 'element-plus'

const blogs = ref([])
const total = ref(0)
const page = ref(1)
const pageSize = 20
const loading = ref(false)

const load = async () => {
  loading.value = true
  try {
    const res = await adminApi.blogList({ page: page.value, pageSize })
    blogs.value = res.data.list
    total.value = res.data.total
  } catch (e) {} finally { loading.value = false }
}

const toggleStatus = async (row, status) => {
  await adminApi.updateBlogStatus(row.id, { status })
  ElMessage.success(status === 1 ? '已恢复' : '已下线')
  load()
}

onMounted(load)
</script>
