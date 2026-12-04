import { createRouter, createWebHistory } from 'vue-router'

const routes = [
  { path: '/login', component: () => import('../views/auth/Login.vue') },
  { path: '/register', component: () => import('../views/auth/Register.vue') },
  // 博客前台
  { path: '/', component: () => import('../views/blog/Home.vue') },
  { path: '/search', component: () => import('../views/blog/Search.vue') },
  { path: '/favorites', component: () => import('../views/blog/MyFavorites.vue'), meta: { requireAuth: true } },
  { path: '/blog/:blogId', component: () => import('../views/blog/BlogHome.vue') },
  { path: '/blog/:blogId/post/:postId', component: () => import('../views/blog/PostDetail.vue') },
  // 博主后台
  {
    path: '/blogger',
    component: () => import('../views/blogger/Layout.vue'),
    meta: { requireAuth: true, requireRole: 2 },
    children: [
      { path: '', redirect: '/blogger/dashboard' },
      { path: 'dashboard', component: () => import('../views/blogger/Dashboard.vue') },
      { path: 'posts', component: () => import('../views/blogger/PostList.vue') },
      { path: 'post/create', component: () => import('../views/blogger/PostEditor.vue') },
      { path: 'post/edit/:postId', component: () => import('../views/blogger/PostEditor.vue') },
      { path: 'categories', component: () => import('../views/blogger/CategoryManager.vue') },
      { path: 'tags', component: () => import('../views/blogger/TagManager.vue') },
      { path: 'comments', component: () => import('../views/blogger/CommentManager.vue') },
      { path: 'layout', component: () => import('../views/blogger/LayoutConfig.vue') },
      { path: 'blog-settings', component: () => import('../views/blogger/BlogSettings.vue') },
      { path: 'profile', component: () => import('../views/blogger/Profile.vue') }
    ]
  },
  // 管理员后台
  {
    path: '/admin',
    component: () => import('../views/admin/Layout.vue'),
    meta: { requireAuth: true, requireRole: 1 },
    children: [
      { path: '', redirect: '/admin/dashboard' },
      { path: 'dashboard', component: () => import('../views/admin/Dashboard.vue') },
      { path: 'users', component: () => import('../views/admin/Users.vue') },
      { path: 'applications', component: () => import('../views/admin/Applications.vue') },
      { path: 'blogs', component: () => import('../views/admin/Blogs.vue') },
      { path: 'posts', component: () => import('../views/admin/Posts.vue') },
      { path: 'configs', component: () => import('../views/admin/Configs.vue') },
      { path: 'profile', component: () => import('../views/admin/Profile.vue') }
    ]
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

// 路由守卫
router.beforeEach((to, from, next) => {
  const token = localStorage.getItem('token')
  const user = JSON.parse(localStorage.getItem('user') || 'null')

  if (to.meta.requireAuth && !token) {
    return next('/login')
  }
  if (to.meta.requireRole) {
    if (!user || user.role > to.meta.requireRole) {
      return next('/')
    }
  }
  next()
})

export default router
