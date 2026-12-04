<template>
  <div class="image-upload">
    <div v-if="modelValue" class="preview">
      <img :src="fullUrl(modelValue)" alt="preview" />
      <div class="preview-mask">
        <el-button type="danger" circle size="small" @click="handleRemove"><el-icon><Delete /></el-icon></el-button>
      </div>
    </div>
    <el-upload
      v-else
      class="upload-trigger"
      :show-file-list="false"
      :before-upload="handleUpload"
      action=""
      accept="image/*"
    >
      <div class="upload-placeholder" :style="{ width: width + 'px', height: height + 'px' }">
        <el-icon :size="28"><Plus /></el-icon>
        <span>{{ tip }}</span>
      </div>
    </el-upload>
  </div>
</template>

<script setup>
import { uploadApi } from '../api'
import { ElMessage } from 'element-plus'
import { Plus, Delete } from '@element-plus/icons-vue'

const { modelValue, width, height, tip } = defineProps({
  modelValue: { type: String, default: '' },
  width: { type: Number, default: 120 },
  height: { type: Number, default: 120 },
  tip: { type: String, default: '上传图片' }
})
const emit = defineEmits(['update:modelValue'])

const fullUrl = (url) => {
  if (!url) return ''
  if (url.startsWith('http')) return url
  return `${window.location.origin}${url}`
}

const handleUpload = async (file) => {
  if (file.size > 6 * 1024 * 1024) {
    ElMessage.warning('图片大小不能超过6MB')
    return false
  }
  try {
    const res = await uploadApi.upload(file)
    emit('update:modelValue', res.data.url)
    ElMessage.success('上传成功')
  } catch {
    ElMessage.error('上传失败')
  }
  return false
}

const handleRemove = () => {
  emit('update:modelValue', '')
}
</script>

<style scoped>
.image-upload { display: inline-block; }
.preview {
  position: relative;
  display: inline-block;
  border-radius: 8px;
  overflow: hidden;
  border: 1px solid #dcdfe6;
}
.preview img {
  width: v-bind(width + 'px');
  height: v-bind(height + 'px');
  object-fit: cover;
  display: block;
}
.preview-mask {
  position: absolute;
  inset: 0;
  background: rgba(0,0,0,0.4);
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0;
  transition: opacity 0.2s;
}
.preview:hover .preview-mask { opacity: 1; }
.upload-placeholder {
  border: 1px dashed #dcdfe6;
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: #8c939d;
  cursor: pointer;
  gap: 4px;
  font-size: 12px;
  transition: border-color 0.2s;
}
.upload-placeholder:hover { border-color: #409eff; color: #409eff; }
</style>
