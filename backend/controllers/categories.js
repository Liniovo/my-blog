const pool = require('../config/db');

// 获取博客分类列表
exports.list = async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT * FROM categories WHERE blog_id = ? ORDER BY sort_order, id', [req.params.blogId]
    );
    res.json({ code: 200, data: rows });
  } catch (err) {
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
};

// 创建分类
exports.create = async (req, res) => {
  try {
    const { name, sortOrder } = req.body;
    if (!name) return res.json({ code: 400, message: '分类名称不能为空' });
    const [blog] = await pool.query('SELECT owner_id FROM blogs WHERE id = ?', [req.params.blogId]);
    if (blog.length === 0) return res.json({ code: 404, message: '博客不存在' });
    if (blog[0].owner_id !== req.user.id) return res.json({ code: 403, message: '无权操作' });

    const [result] = await pool.query(
      'INSERT INTO categories (blog_id, name, sort_order) VALUES (?, ?, ?)',
      [req.params.blogId, name, sortOrder || 0]
    );
    res.json({ code: 200, message: '创建成功', data: { id: result.insertId } });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.json({ code: 400, message: '分类名称已存在' });
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
};

// 更新分类
exports.update = async (req, res) => {
  try {
    const { name, sortOrder } = req.body;
    const [cat] = await pool.query(
      'SELECT c.blog_id, b.owner_id FROM categories c JOIN blogs b ON c.blog_id = b.id WHERE c.id = ?',
      [req.params.categoryId]
    );
    if (cat.length === 0) return res.json({ code: 404, message: '分类不存在' });
    if (cat[0].owner_id !== req.user.id) return res.json({ code: 403, message: '无权操作' });

    await pool.query(
      'UPDATE categories SET name = COALESCE(?, name), sort_order = COALESCE(?, sort_order) WHERE id = ?',
      [name, sortOrder, req.params.categoryId]
    );
    res.json({ code: 200, message: '更新成功' });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.json({ code: 400, message: '分类名称已存在' });
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
};

// 删除分类
exports.remove = async (req, res) => {
  try {
    const [cat] = await pool.query(
      'SELECT c.blog_id, b.owner_id FROM categories c JOIN blogs b ON c.blog_id = b.id WHERE c.id = ?',
      [req.params.categoryId]
    );
    if (cat.length === 0) return res.json({ code: 404, message: '分类不存在' });
    if (cat[0].owner_id !== req.user.id) return res.json({ code: 403, message: '无权操作' });

    await pool.query('DELETE FROM categories WHERE id = ?', [req.params.categoryId]);
    res.json({ code: 200, message: '删除成功' });
  } catch (err) {
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
};
