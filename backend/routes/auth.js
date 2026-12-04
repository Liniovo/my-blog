const router = require('express').Router();
const ctrl = require('../controllers/auth');
const { verifyToken } = require('../middleware/auth');

router.post('/register', ctrl.register);
router.post('/login', ctrl.login);
router.get('/profile', verifyToken, ctrl.getProfile);  // 获取用户信息
router.put('/profile', verifyToken, ctrl.updateProfile);
router.put('/password', verifyToken, ctrl.changePassword);
router.post('/apply-blogger', verifyToken, ctrl.applyBlogger);

module.exports = router;
