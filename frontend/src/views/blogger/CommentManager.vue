<template>
  <el-card header="评论管理">
    <el-table :data="comments" stripe v-loading="loading">
      <el-table-column label="文章" min-width="150">
        <template #default="{ row }">{{ row.post_title }}</template>
      </el-table-column>
      <el-table-column label="评论者" width="100">
        <template #default="{ row }">
          <div style="display: flex; align-items: center; gap: 4px;">
            <el-avatar :size="20" :src="row.avatar || ''" />{{ row.username }}
          </div>
        </template>
      </el-table-column>
      <el-table-column prop="content" label="内容" min-width="200" show-overflow-tooltip />
      <el-table-column label="状态" width="80">
        <template #default="{ row }">
          <el-tag :type="row.status === 1 ? 'success' : 'warning'" size="small">{{ row.status === 1 ? '显示' : '待审核' }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="时间" width="120">
        <template #default="{ row }">{{ new Date(row.created_at).toLocaleDateString('zh-CN') }}</template>
      </el-table-column>
      <el-table-column label="操作" width="80">
        <template #default="{ row }">
          <el-button type="danger" text size="small" @click="handleDelete(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>
    <el-pagination v-if="total > pageSize" background layout="prev, pager, next" :total="total" :page-size="pageSize" v-model:current-page="page" @current-change="load" style="margin-top: 16px; justify-content: flex-end; display: flex;" />
  </el-card>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { commentApi } from '../../api'
import { ElMessage, ElMessageBox } from 'element-plus'

const props = defineProps({ blog: Object })
const comments = ref([])
const total = ref(0)
const page = ref(1)
const pageSize = 20
const loading = ref(false)

const load = async () => {
  if (!props.blog) return
  loading.value = true
  try {
    const res = await commentApi.blogComments(props.blog.id, { page: page.value, pageSize })
    comments.value = res.data.list
    total.value = res.data.total
  } catch (e) {} finally { loading.value = false }
}

const handleDelete = async (row) => {
  await ElMessageBox.confirm('确定删除该评论？', '提示', { type: 'warning' })
  await commentApi.remove(row.id)
  ElMessage.success('删除成功')
  load()
}

onMounted(load)
</script>
