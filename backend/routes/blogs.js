const router = require('express').Router();
const ctrl = require('../controllers/blogs');
const { verifyToken, optionalAuth } = require('../middleware/auth');
const { requireRole, ROLES } = require('../middleware/role');

router.get('/', ctrl.list);  // 获取博客列表
router.get('/my', verifyToken, ctrl.myBlog);  
router.get('/:blogId', optionalAuth, ctrl.detail);  
router.post('/', verifyToken, requireRole(ROLES.BLOGGER, ROLES.ADMIN), ctrl.create);  
router.put('/:blogId', verifyToken, ctrl.update);
router.get('/:blogId/layout', ctrl.getLayout);
router.put('/:blogId/layout', verifyToken, ctrl.updateLayout);

module.exports = router;
