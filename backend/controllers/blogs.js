const pool = require('../config/db');

// 获取博客列表
exports.list = async (req, res) => {
  try {
    const { page = 1, pageSize = 10 } = req.query;
    const offset = (page - 1) * pageSize;
    const [rows] = await pool.query(
      `SELECT b.*, u.username as owner_name, u.avatar as owner_avatar
       FROM blogs b JOIN users u ON b.owner_id = u.id
       WHERE b.status = 1 ORDER BY b.created_at DESC LIMIT ? OFFSET ?`,
      [Number(pageSize), offset]
    );
    const [[{ total }]] = await pool.query('SELECT COUNT(*) as total FROM blogs WHERE status = 1');
    res.json({ code: 200, data: { list: rows, total, page: Number(page), pageSize: Number(pageSize) } });
  } catch (err) {
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
};

// 获取博客详情
exports.detail = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT b.*, u.username as owner_name, u.avatar as owner_avatar, u.bio as owner_bio
       FROM blogs b JOIN users u ON b.owner_id = u.id WHERE b.id = ?`,
      [req.params.blogId]
    );
    if (rows.length === 0) return res.json({ code: 404, message: '博客不存在' });

    const blog = rows[0];
    const canPreviewHidden = req.user && (req.user.id === blog.owner_id || req.user.role === 1);
    if (blog.status !== 1 && !canPreviewHidden) {
      return res.json({ code: 404, message: '博客不存在或已下线' });
    }

    res.json({ code: 200, data: blog });
  } catch (err) {
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
};

// 创建博客
exports.create = async (req, res) => {
  try {
    const { name, description, cover } = req.body;
    if (!name) return res.json({ code: 400, message: '请填写博客名称' });
    // 检查是否已有博客
    const [existing] = await pool.query('SELECT id FROM blogs WHERE owner_id = ?', [req.user.id]);
    if (existing.length > 0) return res.json({ code: 400, message: '每位博主只能创建一个博客' });

    const [result] = await pool.query(
      'INSERT INTO blogs (owner_id, name, description, cover) VALUES (?, ?, ?, ?)',
      [req.user.id, name, description || '', cover || '']
    );
    // 创建默认布局配置
    await pool.query('INSERT INTO blog_layout_configs (blog_id) VALUES (?)', [result.insertId]);
    res.json({ code: 200, message: '创建成功', data: { id: result.insertId } });
  } catch (err) {
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
};

// 更新博客信息
exports.update = async (req, res) => {
  try {
    const { name, description, cover } = req.body;
    const [blog] = await pool.query('SELECT owner_id FROM blogs WHERE id = ?', [req.params.blogId]);
    if (blog.length === 0) return res.json({ code: 404, message: '博客不存在' });
    if (blog[0].owner_id !== req.user.id && req.user.role !== 1) {
      return res.json({ code: 403, message: '无权操作' });
    }
    await pool.query(
      'UPDATE blogs SET name = COALESCE(?, name), description = COALESCE(?, description), cover = COALESCE(?, cover) WHERE id = ?',
      [name, description, cover, req.params.blogId]
    );
    res.json({ code: 200, message: '更新成功' });
  } catch (err) {
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
};

// 获取布局配置
exports.getLayout = async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM blog_layout_configs WHERE blog_id = ?', [req.params.blogId]);
    if (rows.length === 0) return res.json({ code: 404, message: '配置不存在' });
    res.json({ code: 200, data: rows[0] });
  } catch (err) {
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
};

// 更新布局配置
exports.updateLayout = async (req, res) => {
  try {
    const [blog] = await pool.query('SELECT owner_id FROM blogs WHERE id = ?', [req.params.blogId]);
    if (blog.length === 0) return res.json({ code: 404, message: '博客不存在' });
    if (blog[0].owner_id !== req.user.id && req.user.role !== 1) {
      return res.json({ code: 403, message: '无权操作' });
    }
    const fields = [
      'show_article_list', 'show_author_info', 'show_tag_cloud', 'show_word_cloud',
      'show_hot_articles', 'show_stats', 'module_order', 'background_image',
      'primary_color', 'articles_per_page', 'article_sort'
    ];
    const updates = [];
    const values = [];
    for (const field of fields) {
      if (req.body[field] !== undefined) {
        updates.push(`${field} = ?`);
        values.push(field === 'module_order' ? JSON.stringify(req.body[field]) : req.body[field]);
      }
    }
    if (updates.length === 0) return res.json({ code: 400, message: '没有需要更新的字段' });
    values.push(req.params.blogId);
    await pool.query(`UPDATE blog_layout_configs SET ${updates.join(', ')} WHERE blog_id = ?`, values);
    res.json({ code: 200, message: '布局配置更新成功' });
  } catch (err) {
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
};

// 获取当前用户的博客
exports.myBlog = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT b.*, u.username as owner_name FROM blogs b JOIN users u ON b.owner_id = u.id WHERE b.owner_id = ?`,
      [req.user.id]
    );
    if (rows.length === 0) return res.json({ code: 200, data: null });
    res.json({ code: 200, data: rows[0] });
  } catch (err) {
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
};
