const pool = require('../config/db');


//获取标签列表
exports.list = async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM tags WHERE blog_id = ? ORDER BY id', [req.params.blogId]);
    res.json({ code: 200, data: rows });
  } catch (err) {
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
};


//创建标签
exports.create = async (req, res) => {
  try {
    const { name } = req.body;
    if (!name) return res.json({ code: 400, message: '标签名称不能为空' });
    const [blog] = await pool.query('SELECT owner_id FROM blogs WHERE id = ?', [req.params.blogId]);
    if (blog.length === 0) return res.json({ code: 404, message: '博客不存在' });
    if (blog[0].owner_id !== req.user.id) return res.json({ code: 403, message: '无权操作' });

    const [result] = await pool.query(
      'INSERT INTO tags (blog_id, name) VALUES (?, ?)', [req.params.blogId, name]
    );
    res.json({ code: 200, message: '创建成功', data: { id: result.insertId } });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.json({ code: 400, message: '标签已存在' });
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
};


//更新标签
exports.update = async (req, res) => {
  try {
    const { name } = req.body;
    const [tag] = await pool.query(
      'SELECT t.blog_id, b.owner_id FROM tags t JOIN blogs b ON t.blog_id = b.id WHERE t.id = ?',
      [req.params.tagId]
    );
    if (tag.length === 0) return res.json({ code: 404, message: '标签不存在' });
    if (tag[0].owner_id !== req.user.id) return res.json({ code: 403, message: '无权操作' });

    await pool.query('UPDATE tags SET name = ? WHERE id = ?', [name, req.params.tagId]);
    res.json({ code: 200, message: '更新成功' });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.json({ code: 400, message: '标签已存在' });
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
};

// 删除标签
exports.remove = async (req, res) => {
  try {
    const [tag] = await pool.query(
      'SELECT t.blog_id, b.owner_id FROM tags t JOIN blogs b ON t.blog_id = b.id WHERE t.id = ?',
      [req.params.tagId]
    );
    if (tag.length === 0) return res.json({ code: 404, message: '标签不存在' });
    if (tag[0].owner_id !== req.user.id) return res.json({ code: 403, message: '无权操作' });

    await pool.query('DELETE FROM tags WHERE id = ?', [req.params.tagId]);
    res.json({ code: 200, message: '删除成功' });
  } catch (err) {
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
};
