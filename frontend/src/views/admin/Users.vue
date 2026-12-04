<template>
  <el-card header="用户管理">
    <el-table :data="users" stripe v-loading="loading">
      <el-table-column prop="id" label="ID" width="60" />
      <el-table-column label="用户" min-width="150">
        <template #default="{ row }">
          <div style="display: flex; align-items: center; gap: 8px;">
            <el-avatar :size="28" :src="row.avatar || ''" />
            {{ row.username }}
          </div>
        </template>
      </el-table-column>
      <el-table-column prop="email" label="邮箱" min-width="180" />
      <el-table-column label="角色" width="100">
        <template #default="{ row }">
          <el-tag :type="row.role === 1 ? 'danger' : row.role === 2 ? 'warning' : 'info'" size="small">
            {{ row.role === 1 ? '管理员' : row.role === 2 ? '博主' : '读者' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="状态" width="80">
        <template #default="{ row }">
          <el-tag :type="row.status === 1 ? 'success' : 'danger'" size="small">{{ row.status === 1 ? '正常' : '封禁' }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="注册时间" width="120">
        <template #default="{ row }">{{ new Date(row.created_at).toLocaleDateString('zh-CN') }}</template>
      </el-table-column>
      <el-table-column label="操作" width="200">
        <template #default="{ row }">
          <template v-if="row.role !== 1">
            <el-button v-if="row.status === 1" type="danger" text size="small" @click="toggleStatus(row, 0)">封禁</el-button>
            <el-button v-else type="success" text size="small" @click="toggleStatus(row, 1)">解封</el-button>
            <el-dropdown @command="(cmd) => changeRole(row, cmd)" style="margin-left: 8px;">
              <el-button type="primary" text size="small">改角色</el-button>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item :command="2">设为博主</el-dropdown-item>
                  <el-dropdown-item :command="3">设为读者</el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </template>
        </template>
      </el-table-column>
    </el-table>
    <el-pagination v-if="total > pageSize" background layout="prev, pager, next" :total="total" :page-size="pageSize" v-model:current-page="page" @current-change="load" style="margin-top: 16px; justify-content: flex-end; display: flex;" />
  </el-card>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { adminApi } from '../../api'
import { ElMessage } from 'element-plus'

const users = ref([])
const total = ref(0)
const page = ref(1)
const pageSize = 20
const loading = ref(false)

const load = async () => {
  loading.value = true
  try {
    const res = await adminApi.userList({ page: page.value, pageSize })
    users.value = res.data.list
    total.value = res.data.total
  } catch (e) {} finally { loading.value = false }
}

const toggleStatus = async (row, status) => {
  await adminApi.updateUserStatus(row.id, { status })
  ElMessage.success(status === 1 ? '已解封' : '已封禁')
  load()
}

const changeRole = async (row, role) => {
  await adminApi.updateUserRole(row.id, { role })
  ElMessage.success('角色已修改')
  load()
}

onMounted(load)
</script>
