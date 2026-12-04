<template>
  <el-card header="博主申请审核">
    <el-table :data="applications" stripe>
      <el-table-column prop="username" label="申请人" width="120" />
      <el-table-column prop="email" label="邮箱" width="180" />
      <el-table-column prop="reason" label="申请理由" min-width="200" show-overflow-tooltip />
      <el-table-column label="状态" width="100">
        <template #default="{ row }">
          <el-tag :type="row.status === 0 ? 'warning' : row.status === 1 ? 'success' : 'danger'" size="small">
            {{ row.status === 0 ? '待审核' : row.status === 1 ? '已通过' : '已拒绝' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="申请时间" width="120">
        <template #default="{ row }">{{ new Date(row.created_at).toLocaleDateString('zh-CN') }}</template>
      </el-table-column>
      <el-table-column label="操作" width="160">
        <template #default="{ row }">
          <template v-if="row.status === 0">
            <el-button type="success" text size="small" @click="review(row, 1)">通过</el-button>
            <el-button type="danger" text size="small" @click="review(row, 2)">拒绝</el-button>
          </template>
        </template>
      </el-table-column>
    </el-table>
  </el-card>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { adminApi } from '../../api'
import { ElMessage } from 'element-plus'

const applications = ref([])

const load = async () => {
  const res = await adminApi.applicationList()
  applications.value = res.data
}

const review = async (row, status) => {
  await adminApi.reviewApplication(row.id, { status })
  ElMessage.success(status === 1 ? '已通过' : '已拒绝')
  load()
}

onMounted(load)
</script>
