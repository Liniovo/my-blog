const pool = require('../config/db');

// 获取文章评论列表
exports.list = async (req, res) => {
  try {
    const { postId } = req.params;
    const [rows] = await pool.query(
      `SELECT c.*, u.username, u.avatar FROM comments c
       JOIN users u ON c.user_id = u.id
       WHERE c.post_id = ? AND c.status = 1 ORDER BY c.created_at ASC`,
      [postId]
    );
    // 构建树形评论
    const map = {};
    const tree = [];
    for (const c of rows) {
      c.children = [];
      map[c.id] = c;
    }
    for (const c of rows) {
      if (c.parent_id && map[c.parent_id]) {
        map[c.parent_id].children.push(c);
      } else {
        tree.push(c);
      }
    }
    res.json({ code: 200, data: tree });
  } catch (err) {
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
};

// 发表评论
exports.create = async (req, res) => {
  try {
    const { postId } = req.params;
    const { content, parentId } = req.body;
    if (!content) return res.json({ code: 400, message: '评论内容不能为空' });

    const [post] = await pool.query('SELECT blog_id FROM posts WHERE id = ? AND status = 1', [postId]);
    if (post.length === 0) return res.json({ code: 404, message: '文章不存在' });

    const [result] = await pool.query(
      'INSERT INTO comments (post_id, blog_id, user_id, parent_id, content) VALUES (?, ?, ?, ?, ?)',
      [postId, post[0].blog_id, req.user.id, parentId || null, content]
    );
    // 更新文章评论数
    await pool.query('UPDATE posts SET comment_count = comment_count + 1 WHERE id = ?', [postId]);

    res.json({ code: 200, message: '评论成功', data: { id: result.insertId } });
  } catch (err) {
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
};

// 删除评论
exports.remove = async (req, res) => {
  try {
    const { commentId } = req.params;
    const [comment] = await pool.query('SELECT * FROM comments WHERE id = ?', [commentId]);
    if (comment.length === 0) return res.json({ code: 404, message: '评论不存在' });

    // 评论者本人或博客博主或超管可删
    const [blog] = await pool.query('SELECT owner_id FROM blogs WHERE id = ?', [comment[0].blog_id]);
    const canDelete = comment[0].user_id === req.user.id
      || (blog.length > 0 && blog[0].owner_id === req.user.id)
      || req.user.role === 1;
    if (!canDelete) return res.json({ code: 403, message: '无权操作' });

    await pool.query('UPDATE comments SET status = 2 WHERE id = ?', [commentId]);
    await pool.query('UPDATE posts SET comment_count = GREATEST(comment_count - 1, 0) WHERE id = ?', [comment[0].post_id]);
    res.json({ code: 200, message: '删除成功' });
  } catch (err) {
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
};

// 博主获取博客下所有评论
exports.blogComments = async (req, res) => {
  try {
    const { blogId } = req.params;
    const { page = 1, pageSize = 20 } = req.query;
    const offset = (page - 1) * pageSize;

    const [blog] = await pool.query('SELECT owner_id FROM blogs WHERE id = ?', [blogId]);
    if (blog.length === 0) return res.json({ code: 404, message: '博客不存在' });
    if (blog[0].owner_id !== req.user.id && req.user.role !== 1) return res.json({ code: 403, message: '无权操作' });

    const [rows] = await pool.query(
      `SELECT c.*, u.username, u.avatar, p.title as post_title
       FROM comments c JOIN users u ON c.user_id = u.id JOIN posts p ON c.post_id = p.id
       WHERE c.blog_id = ? AND c.status != 2 ORDER BY c.created_at DESC LIMIT ? OFFSET ?`,
      [blogId, Number(pageSize), offset]
    );
    const [[{ total }]] = await pool.query(
      'SELECT COUNT(*) as total FROM comments WHERE blog_id = ? AND status != 2', [blogId]
    );
    res.json({ code: 200, data: { list: rows, total, page: Number(page), pageSize: Number(pageSize) } });
  } catch (err) {
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
};
