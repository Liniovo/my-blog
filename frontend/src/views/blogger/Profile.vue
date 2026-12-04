<template>
  <el-card header="个人信息">
    <el-form :model="form" label-width="80px">
      <el-form-item label="邮箱"><el-input v-model="form.email" /></el-form-item>
      <el-form-item label="用户名"><el-input v-model="form.username" /></el-form-item>
      <el-form-item label="头像">
        <ImageUpload v-model="form.avatar" :width="100" :height="100" tip="上传头像" />
      </el-form-item>
      <el-form-item label="个人简介"><el-input v-model="form.bio" type="textarea" :rows="3" /></el-form-item>
      <el-form-item>
        <el-button type="primary" @click="handleSave" :loading="saving">保存</el-button>
      </el-form-item>
    </el-form>

    <el-divider>修改密码</el-divider>
    <el-form :model="pwdForm" label-width="80px">
      <el-form-item label="旧密码"><el-input v-model="pwdForm.oldPassword" type="password" show-password /></el-form-item>
      <el-form-item label="新密码"><el-input v-model="pwdForm.newPassword" type="password" show-password /></el-form-item>
      <el-form-item>
        <el-button type="warning" @click="handleChangePwd" :loading="changingPwd">修改密码</el-button>
      </el-form-item>
    </el-form>
  </el-card>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useUserStore } from '../../stores/user'
import { authApi } from '../../api'
import { ElMessage } from 'element-plus'
import ImageUpload from '../../components/ImageUpload.vue'

const userStore = useUserStore()
const form = ref({ email: '', username: '', avatar: '', bio: '' })
const pwdForm = ref({ oldPassword: '', newPassword: '' })
const saving = ref(false)
const changingPwd = ref(false)

onMounted(async () => {
  try {
    const res = await authApi.getProfile()
    form.value = { email: res.data.email || '', username: res.data.username, avatar: res.data.avatar || '', bio: res.data.bio || '' }
    await userStore.fetchProfile()
  } catch (e) {
    ElMessage.error(e?.message || '获取个人信息失败')
  }
})

const handleSave = async () => {
  saving.value = true
  try {
    await authApi.updateProfile(form.value)
    await userStore.fetchProfile()
    ElMessage.success('保存成功')
  } catch (e) {
    ElMessage.error(e?.message || '保存失败')
  } finally { saving.value = false }
}

const handleChangePwd = async () => {
  if (!pwdForm.value.oldPassword || !pwdForm.value.newPassword) return ElMessage.warning('请填写完整')
  changingPwd.value = true
  try {
    await authApi.changePassword(pwdForm.value)
    ElMessage.success('密码修改成功')
    pwdForm.value = { oldPassword: '', newPassword: '' }
  } catch (e) {
    ElMessage.error(e?.message || '密码修改失败')
  } finally { changingPwd.value = false }
}
</script>
