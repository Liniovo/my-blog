<template>
  <div>
    <el-card :header="isEdit ? '编辑文章' : '写文章'">
      <el-form :model="form" label-width="80px">
        <el-form-item label="标题" required>
          <el-input v-model="form.title" placeholder="文章标题" />
        </el-form-item>
        <el-form-item label="摘要">
          <el-input v-model="form.summary" type="textarea" :rows="2" placeholder="文章摘要（选填）" />
        </el-form-item>
        <el-form-item label="分类">
          <el-select v-model="form.categoryId" placeholder="选择分类" clearable>
            <el-option v-for="cat in categories" :key="cat.id" :label="cat.name" :value="cat.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="标签">
          <el-select v-model="form.tagIds" multiple placeholder="选择标签" clearable>
            <el-option v-for="tag in tags" :key="tag.id" :label="tag.name" :value="tag.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="封面图">
          <ImageUpload v-model="form.cover" :width="200" :height="120" tip="上传封面图" />
        </el-form-item>
        <el-form-item label="置顶">
          <el-switch v-model="form.isTop" :active-value="1" :inactive-value="0" />
        </el-form-item>
        <el-form-item label="正文" required>
          <div style="border: 1px solid #dcdfe6; border-radius: 4px; width: 100%;">
            <Toolbar :editor="editorRef" :defaultConfig="toolbarConfig" style="border-bottom: 1px solid #dcdfe6;" />
            <Editor v-model="form.content" :defaultConfig="editorConfig" style="height: 400px;" @onCreated="handleCreated" />
          </div>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSubmit(1)" :loading="submitting">发布文章</el-button>
          <el-button @click="handleSubmit(0)" :loading="submitting">保存草稿</el-button>
          <el-button @click="$router.back()">返回</el-button>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<script setup>
import { ref, shallowRef, onMounted, onBeforeUnmount } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Editor, Toolbar } from '@wangeditor/editor-for-vue'
import '@wangeditor/editor/dist/css/style.css'
import { postApi, categoryApi, tagApi, uploadApi } from '../../api'
import { ElMessage } from 'element-plus'
import ImageUpload from '../../components/ImageUpload.vue'

const route = useRoute()
const router = useRouter()
const props = defineProps({ blog: Object })
const isEdit = !!route.params.postId
const editorRef = shallowRef()
const submitting = ref(false)
const categories = ref([])
const tags = ref([])

const form = ref({
  title: '', summary: '', content: '', cover: '',
  categoryId: null, tagIds: [], isTop: 0
})

const toolbarConfig = {}
const editorConfig = {
  placeholder: '请输入文章内容...',
  MENU_CONF: {
    uploadImage: {
      async customUpload(file, insertFn) {
        try {
          const res = await uploadApi.upload(file)
          insertFn(res.data.url, '', '')
        } catch (e) {
          ElMessage.error('图片上传失败')
        }
      }
    }
  }
}

const handleCreated = (editor) => { editorRef.value = editor }
onBeforeUnmount(() => { if (editorRef.value) editorRef.value.destroy() })

const handleSubmit = async (status) => {
  if (!form.value.title || !form.value.content) {
    return ElMessage.warning('标题和内容不能为空')
  }
  submitting.value = true
  try {
    const data = { ...form.value, status }
    if (isEdit) {
      await postApi.update(props.blog.id, route.params.postId, data)
      ElMessage.success('更新成功')
    } else {
      await postApi.create(props.blog.id, data)
      ElMessage.success(status === 1 ? '发布成功' : '已保存草稿')
    }
    router.push('/blogger/posts')
  } catch (e) {} finally { submitting.value = false }
}

onMounted(async () => {
  if (!props.blog) return
  const [catRes, tagRes] = await Promise.all([
    categoryApi.list(props.blog.id),
    tagApi.list(props.blog.id)
  ])
  categories.value = catRes.data
  tags.value = tagRes.data

  if (isEdit) {
    const res = await postApi.detail(props.blog.id, route.params.postId)
    const post = res.data
    form.value = {
      title: post.title,
      summary: post.summary || '',
      content: post.content,
      cover: post.cover || '',
      categoryId: post.category_id,
      tagIds: post.tags?.map(t => t.id) || [],
      isTop: post.is_top
    }
  }
})
</script>
