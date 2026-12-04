<template>
  <el-card header="博客设置">
    <el-form v-if="blog" :model="form" label-width="80px">
      <el-form-item label="博客名称">
        <el-input v-model="form.name" />
      </el-form-item>
      <el-form-item label="博客简介">
        <el-input v-model="form.description" type="textarea" :rows="3" />
      </el-form-item>
      <el-form-item label="封面图">
        <ImageUpload v-model="form.cover" :width="200" :height="120" tip="上传封面图" />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" @click="handleSave" :loading="saving">保存</el-button>
      </el-form-item>
    </el-form>
    <div v-else style="text-align: center; color: #999; padding: 40px;">请先创建博客</div>
  </el-card>
</template>

<script setup>
import { ref, watch } from 'vue'
import { blogApi } from '../../api'
import { ElMessage } from 'element-plus'
import ImageUpload from '../../components/ImageUpload.vue'

const props = defineProps({ blog: Object })
const emit = defineEmits(['reload-blog'])
const form = ref({ name: '', description: '', cover: '' })
const saving = ref(false)

watch(() => props.blog, (b) => {
  if (b) form.value = { name: b.name, description: b.description || '', cover: b.cover || '' }
}, { immediate: true })

const handleSave = async () => {
  saving.value = true
  try {
    await blogApi.update(props.blog.id, form.value)
    ElMessage.success('保存成功')
    emit('reload-blog')
  } catch (e) {} finally { saving.value = false }
}
</script>
