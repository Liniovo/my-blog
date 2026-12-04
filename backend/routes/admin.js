const router = require('express').Router();
const ctrl = require('../controllers/admin');
const { verifyToken } = require('../middleware/auth');
const { requireRole, ROLES } = require('../middleware/role');

router.use(verifyToken, requireRole(ROLES.ADMIN));

router.get('/stats', ctrl.stats);
router.get('/users', ctrl.userList);
router.put('/users/:userId/status', ctrl.updateUserStatus);
router.put('/users/:userId/role', ctrl.updateUserRole);
router.get('/applications', ctrl.applicationList);
router.put('/applications/:id', ctrl.reviewApplication);
router.get('/blogs', ctrl.blogList);
router.put('/blogs/:blogId/status', ctrl.updateBlogStatus);
router.get('/posts', ctrl.postList);
router.delete('/posts/:postId', ctrl.deletePost);
router.get('/configs', ctrl.getConfigs);
router.put('/configs', ctrl.updateConfigs);

module.exports = router;
