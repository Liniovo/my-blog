import request from '../utils/request'

// ========== 认证 ==========
export const authApi = {
  login: (data) => request.post('/auth/login', data),
  register: (data) => request.post('/auth/register', data),
  getProfile: () => request.get('/auth/profile'),
  updateProfile: (data) => request.put('/auth/profile', data),
  changePassword: (data) => request.put('/auth/password', data),
  applyBlogger: (data) => request.post('/auth/apply-blogger', data)
}

// ========== 博客 ==========
export const blogApi = {
  list: (params) => request.get('/blogs', { params }),
  detail: (blogId) => request.get(`/blogs/${blogId}`),
  myBlog: () => request.get('/blogs/my'),
  create: (data) => request.post('/blogs', data),
  update: (blogId, data) => request.put(`/blogs/${blogId}`, data),
  getLayout: (blogId) => request.get(`/blogs/${blogId}/layout`),
  updateLayout: (blogId, data) => request.put(`/blogs/${blogId}/layout`, data)
}

// ========== 文章 ==========
export const postApi = {
  list: (blogId, params) => request.get(`/blogs/${blogId}/posts`, { params }),
  recommend: (blogId, params) => request.get(`/blogs/${blogId}/recommendations`, { params }),
  detail: (blogId, postId) => request.get(`/blogs/${blogId}/posts/${postId}`),
  create: (blogId, data) => request.post(`/blogs/${blogId}/posts`, data),
  update: (blogId, postId, data) => request.put(`/blogs/${blogId}/posts/${postId}`, data),
  remove: (blogId, postId) => request.delete(`/blogs/${blogId}/posts/${postId}`),
  permanentRemove: (blogId, postId) => request.delete(`/blogs/${blogId}/posts/${postId}/permanent`),
  restore: (blogId, postId) => request.put(`/blogs/${blogId}/posts/${postId}/restore`),
  blogStats: (blogId) => request.get(`/blogs/${blogId}/manage/stats`),
  myList: (blogId, params) => request.get(`/blogs/${blogId}/manage/posts`, { params }),
  search: (params) => request.get('/posts/search', { params }),
  hot: (params) => request.get('/posts/hot', { params }),
  toggleLike: (postId) => request.post(`/posts/${postId}/like`),
  toggleFavorite: (postId) => request.post(`/posts/${postId}/favorite`),
  getFavorites: (params) => request.get('/favorites', { params })
}

// ========== 分类 ==========
export const categoryApi = {
  list: (blogId) => request.get(`/blogs/${blogId}/categories`),
  create: (blogId, data) => request.post(`/blogs/${blogId}/categories`, data),
  update: (categoryId, data) => request.put(`/categories/${categoryId}`, data),
  remove: (categoryId) => request.delete(`/categories/${categoryId}`)
}

// ========== 标签 ==========
export const tagApi = {
  list: (blogId) => request.get(`/blogs/${blogId}/tags`),
  create: (blogId, data) => request.post(`/blogs/${blogId}/tags`, data),
  update: (tagId, data) => request.put(`/tags/${tagId}`, data),
  remove: (tagId) => request.delete(`/tags/${tagId}`)
}

// ========== 评论 ==========
export const commentApi = {
  list: (postId) => request.get(`/posts/${postId}/comments`),
  create: (postId, data) => request.post(`/posts/${postId}/comments`, data),
  remove: (commentId) => request.delete(`/comments/${commentId}`),
  blogComments: (blogId, params) => request.get(`/blogs/${blogId}/comments`, { params })
}

// ========== 管理员 ==========
export const adminApi = {
  stats: () => request.get('/admin/stats'),
  userList: (params) => request.get('/admin/users', { params }),
  updateUserStatus: (userId, data) => request.put(`/admin/users/${userId}/status`, data),
  updateUserRole: (userId, data) => request.put(`/admin/users/${userId}/role`, data),
  applicationList: (params) => request.get('/admin/applications', { params }),
  reviewApplication: (id, data) => request.put(`/admin/applications/${id}`, data),
  blogList: (params) => request.get('/admin/blogs', { params }),
  updateBlogStatus: (blogId, data) => request.put(`/admin/blogs/${blogId}/status`, data),
  postList: (params) => request.get('/admin/posts', { params }),
  deletePost: (postId) => request.delete(`/admin/posts/${postId}`),
  getConfigs: () => request.get('/admin/configs'),
  updateConfigs: (data) => request.put('/admin/configs', data)
}

// ========== AI 助手 ==========
export const aiApi = {
  // 获取布局建议
  getLayoutSuggestion: (params) => request.post('/ai/layout-suggestion', params),
  // 生成背景图
  generateBackgroundImage: (params) => request.post('/ai/generate-image', params)
}

// ========== 上传 ==========
export const uploadApi = {
  upload: (file) => {
    const formData = new FormData()
    formData.append('file', file)
    return request.post('/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    })
  }
}
