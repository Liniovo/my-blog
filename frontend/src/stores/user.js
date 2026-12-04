import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import request from '../utils/request'


export const useUserStore = defineStore('user', () => {
  const token = ref(localStorage.getItem('token') || '')
  const user = ref(JSON.parse(localStorage.getItem('user') || 'null'))

  const persistUser = (nextUser) => {
    user.value = nextUser
    if (nextUser) localStorage.setItem('user', JSON.stringify(nextUser))
    else localStorage.removeItem('user')
  }

  const isLoggedIn = computed(() => !!token.value)
  const isAdmin = computed(() => user.value?.role === 1)
  const isBlogger = computed(() => user.value?.role === 2)

  async function login(username, password) {
    const res = await request.post('/auth/login', { username, password })
    token.value = res.data.token
    persistUser(res.data.user)
    localStorage.setItem('token', res.data.token)
    return res
  }

  async function register(username, email, password) {
    return await request.post('/auth/register', { username, email, password })
  }


  async function fetchProfile() {
    const res = await request.get('/auth/profile')
    persistUser({ ...user.value, ...res.data })
  }

  function logout() {
    token.value = ''
    persistUser(null)
    localStorage.removeItem('token')
  }

  return { token, user, isLoggedIn, isAdmin, isBlogger, login, register, fetchProfile, logout }
})
