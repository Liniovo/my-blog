const router = require('express').Router();
const ctrl = require('../controllers/comments');
const { verifyToken } = require('../middleware/auth');

router.get('/posts/:postId/comments', ctrl.list);
router.post('/posts/:postId/comments', verifyToken, ctrl.create);
router.delete('/comments/:commentId', verifyToken, ctrl.remove);
router.get('/blogs/:blogId/comments', verifyToken, ctrl.blogComments);

module.exports = router;
