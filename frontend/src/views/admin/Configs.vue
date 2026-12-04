<template>
  <el-card header="系统配置">
    <el-form v-if="configs" :model="configs" label-width="120px">
      <el-form-item label="平台名称">
        <el-input v-model="configs.site_name" />
      </el-form-item>
      <el-form-item label="全站公告">
        <el-input v-model="configs.site_notice" type="textarea" :rows="3" />
      </el-form-item>
      <el-form-item label="开放注册">
        <el-switch v-model="configs.allow_register" active-value="1" inactive-value="0" />
      </el-form-item>
      <el-form-item label="评论默认审核">
        <el-switch v-model="configs.comment_audit" active-value="1" inactive-value="0" />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" @click="handleSave" :loading="saving">保存配置</el-button>
      </el-form-item>
    </el-form>
  </el-card>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { adminApi } from '../../api'
import { ElMessage } from 'element-plus'

const configs = ref(null)
const saving = ref(false)

onMounted(async () => {
  const res = await adminApi.getConfigs()
  configs.value = res.data
})

const handleSave = async () => {
  saving.value = true
  try {
    await adminApi.updateConfigs(configs.value)
    ElMessage.success('配置保存成功')
  } catch (e) {} finally { saving.value = false }
}
</script>
