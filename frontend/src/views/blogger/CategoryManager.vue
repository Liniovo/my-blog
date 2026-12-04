<template>
  <el-card header="分类管理">
    <template #header>
      <div style="display: flex; justify-content: space-between; align-items: center;">
        <span>分类管理</span>
        <el-button type="primary" @click="openDialog()">新增分类</el-button>
      </div>
    </template>
    <el-table :data="categories" stripe>
      <el-table-column prop="name" label="名称" />
      <el-table-column prop="sort_order" label="排序" width="80" />
      <el-table-column label="操作" width="160">
        <template #default="{ row }">
          <el-button type="primary" text size="small" @click="openDialog(row)">编辑</el-button>
          <el-button type="danger" text size="small" @click="handleDelete(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <el-dialog v-model="dialogVisible" :title="editItem ? '编辑分类' : '新增分类'" width="400px">
      <el-form :model="form" label-width="60px">
        <el-form-item label="名称"><el-input v-model="form.name" /></el-form-item>
        <el-form-item label="排序"><el-input-number v-model="form.sortOrder" :min="0" /></el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit">确定</el-button>
      </template>
    </el-dialog>
  </el-card>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { categoryApi } from '../../api'
import { ElMessage, ElMessageBox } from 'element-plus'

const props = defineProps({ blog: Object })
const categories = ref([])
const dialogVisible = ref(false)
const editItem = ref(null)
const form = ref({ name: '', sortOrder: 0 })

const load = async () => {
  if (!props.blog) return
  const res = await categoryApi.list(props.blog.id)
  categories.value = res.data
}

const openDialog = (item) => {
  editItem.value = item || null
  form.value = item ? { name: item.name, sortOrder: item.sort_order } : { name: '', sortOrder: 0 }
  dialogVisible.value = true
}

const handleSubmit = async () => {
  if (!form.value.name) return ElMessage.warning('名称不能为空')
  if (editItem.value) {
    await categoryApi.update(editItem.value.id, form.value)
  } else {
    await categoryApi.create(props.blog.id, form.value)
  }
  ElMessage.success('操作成功')
  dialogVisible.value = false
  load()
}

const handleDelete = async (row) => {
  await ElMessageBox.confirm('确定删除该分类？', '提示', { type: 'warning' })
  await categoryApi.remove(row.id)
  ElMessage.success('删除成功')
  load()
}

onMounted(load)
</script>
