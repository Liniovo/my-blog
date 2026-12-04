const router = require('express').Router();
const ctrl = require('../controllers/tags');
const { verifyToken } = require('../middleware/auth');

router.get('/blogs/:blogId/tags', ctrl.list);
router.post('/blogs/:blogId/tags', verifyToken, ctrl.create);
router.put('/tags/:tagId', verifyToken, ctrl.update);
router.delete('/tags/:tagId', verifyToken, ctrl.remove);

module.exports = router;
