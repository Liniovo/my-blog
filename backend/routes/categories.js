const router = require('express').Router();
const ctrl = require('../controllers/categories');
const { verifyToken } = require('../middleware/auth');

router.get('/blogs/:blogId/categories', ctrl.list);
router.post('/blogs/:blogId/categories', verifyToken, ctrl.create);
router.put('/categories/:categoryId', verifyToken, ctrl.update);
router.delete('/categories/:categoryId', verifyToken, ctrl.remove);

module.exports = router;
