<template>
  <el-card>
    <template #header>
      <div style="display: flex; justify-content: space-between; align-items: center;">
        <span>标签管理</span>
        <el-button type="primary" @click="openDialog()">新增标签</el-button>
      </div>
    </template>
    <div class="tag-list">
      <el-tag v-for="tag in tags" :key="tag.id" closable size="large" style="margin: 6px;" @close="handleDelete(tag)" @click="openDialog(tag)">
        {{ tag.name }}
      </el-tag>
    </div>
    <div v-if="tags.length === 0" style="text-align: center; color: #999; padding: 40px;">暂无标签</div>

    <el-dialog v-model="dialogVisible" :title="editItem ? '编辑标签' : '新增标签'" width="400px">
      <el-form :model="form" label-width="60px">
        <el-form-item label="名称"><el-input v-model="form.name" placeholder="标签名称" /></el-form-item>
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
import { tagApi } from '../../api'
import { ElMessage, ElMessageBox } from 'element-plus'

const props = defineProps({ blog: Object })
const tags = ref([])
const dialogVisible = ref(false)
const editItem = ref(null)
const form = ref({ name: '' })

const load = async () => {
  if (!props.blog) return
  const res = await tagApi.list(props.blog.id)
  tags.value = res.data
}

const openDialog = (item) => {
  editItem.value = item || null
  form.value = { name: item?.name || '' }
  dialogVisible.value = true
}

const handleSubmit = async () => {
  if (!form.value.name) return ElMessage.warning('名称不能为空')
  if (editItem.value) {
    await tagApi.update(editItem.value.id, form.value)
  } else {
    await tagApi.create(props.blog.id, form.value)
  }
  ElMessage.success('操作成功')
  dialogVisible.value = false
  load()
}

const handleDelete = async (tag) => {
  await ElMessageBox.confirm(`确定删除标签「${tag.name}」？`, '提示', { type: 'warning' })
  await tagApi.remove(tag.id)
  ElMessage.success('删除成功')
  load()
}

onMounted(load)
</script>
