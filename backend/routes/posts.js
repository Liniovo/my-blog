const router = require('express').Router();
const ctrl = require('../controllers/posts');
const { verifyToken, optionalAuth } = require('../middleware/auth');

// 公开接口
router.get('/posts/search', ctrl.search);
router.get('/posts/hot', ctrl.hot);
router.get('/blogs/:blogId/posts', ctrl.list);
router.get('/blogs/:blogId/recommendations', optionalAuth, ctrl.recommend);
router.get('/blogs/:blogId/posts/:postId', optionalAuth, ctrl.detail);

// 点赞/收藏（需要登录）
router.post('/posts/:postId/like', verifyToken, ctrl.toggleLike);
router.post('/posts/:postId/favorite', verifyToken, ctrl.toggleFavorite);

// 获取当前用户的收藏列表
router.get('/favorites', verifyToken, ctrl.getFavorites);

// 博主管理接口
router.get('/blogs/:blogId/manage/stats', verifyToken, ctrl.blogStats);
router.get('/blogs/:blogId/manage/posts', verifyToken, ctrl.myList);
router.post('/blogs/:blogId/posts', verifyToken, ctrl.create);  
router.put('/blogs/:blogId/posts/:postId', verifyToken, ctrl.update);
router.delete('/blogs/:blogId/posts/:postId', verifyToken, ctrl.remove);
router.delete('/blogs/:blogId/posts/:postId/permanent', verifyToken, ctrl.permanentRemove);
router.put('/blogs/:blogId/posts/:postId/restore', verifyToken, ctrl.restore);

module.exports = router;
