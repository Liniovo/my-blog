const pool = require('../config/db');

// 用户列表
exports.userList = async (req, res) => {
  try {
    const { page = 1, pageSize = 20, role, status } = req.query;
    const offset = (page - 1) * pageSize;
    let where = '1=1';
    const params = [];
    if (role) { where += ' AND role = ?'; params.push(Number(role)); }
    if (status !== undefined) { where += ' AND status = ?'; params.push(Number(status)); }

    const [rows] = await pool.query(
      `SELECT id, username, email, avatar, bio, role, status, created_at FROM users WHERE ${where} ORDER BY id DESC LIMIT ? OFFSET ?`,
      [...params, Number(pageSize), offset]
    );
    const [[{ total }]] = await pool.query(`SELECT COUNT(*) as total FROM users WHERE ${where}`, params);
    res.json({ code: 200, data: { list: rows, total, page: Number(page), pageSize: Number(pageSize) } });
  } catch (err) {
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
};

// 封禁/解封用户
exports.updateUserStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const [user] = await pool.query('SELECT role FROM users WHERE id = ?', [req.params.userId]);
    if (user.length === 0) return res.json({ code: 404, message: '用户不存在' });
    if (user[0].role === 1) return res.json({ code: 400, message: '不能封禁管理员' });

    await pool.query('UPDATE users SET status = ? WHERE id = ?', [status, req.params.userId]);
    res.json({ code: 200, message: status === 1 ? '已解封' : '已封禁' });
  } catch (err) {
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
};

// 修改用户角色
exports.updateUserRole = async (req, res) => {
  try {
    const { role } = req.body;
    if (![1, 2, 3].includes(role)) return res.json({ code: 400, message: '无效角色' });
    await pool.query('UPDATE users SET role = ? WHERE id = ?', [role, req.params.userId]);
    res.json({ code: 200, message: '角色修改成功' });
  } catch (err) {
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
};

// 博主申请列表
exports.applicationList = async (req, res) => {
  try {
    const { status } = req.query;
    let where = '1=1';
    const params = [];
    if (status !== undefined) { where += ' AND ba.status = ?'; params.push(Number(status)); }

    const [rows] = await pool.query(
      `SELECT ba.*, u.username, u.email, u.avatar FROM blogger_applications ba
       JOIN users u ON ba.user_id = u.id WHERE ${where} ORDER BY ba.created_at DESC`, params
    );
    res.json({ code: 200, data: rows });
  } catch (err) {
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
};

// 审核博主申请
exports.reviewApplication = async (req, res) => {
  try {
    const { status } = req.body; // 1=通过 2=拒绝
    if (![1, 2].includes(status)) return res.json({ code: 400, message: '无效状态' });

    const [app] = await pool.query('SELECT * FROM blogger_applications WHERE id = ? AND status = 0', [req.params.id]);
    if (app.length === 0) return res.json({ code: 404, message: '申请不存在或已处理' });

    await pool.query(
      'UPDATE blogger_applications SET status = ?, reviewed_by = ?, reviewed_at = NOW() WHERE id = ?',
      [status, req.user.id, req.params.id]
    );
    if (status === 1) {
      await pool.query('UPDATE users SET role = 2 WHERE id = ?', [app[0].user_id]);
    }
    res.json({ code: 200, message: status === 1 ? '已通过' : '已拒绝' });
  } catch (err) {
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
};

// 博客管理列表
exports.blogList = async (req, res) => {
  try {
    const { page = 1, pageSize = 20 } = req.query;
    const offset = (page - 1) * pageSize;
    const [rows] = await pool.query(
      `SELECT b.*, u.username as owner_name FROM blogs b JOIN users u ON b.owner_id = u.id
       ORDER BY b.created_at DESC LIMIT ? OFFSET ?`,
      [Number(pageSize), offset]
    );
    const [[{ total }]] = await pool.query('SELECT COUNT(*) as total FROM blogs');
    res.json({ code: 200, data: { list: rows, total, page: Number(page), pageSize: Number(pageSize) } });
  } catch (err) {
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
};

// 下线/恢复博客
exports.updateBlogStatus = async (req, res) => {
  try {
    const { status } = req.body;
    await pool.query('UPDATE blogs SET status = ? WHERE id = ?', [status, req.params.blogId]);
    res.json({ code: 200, message: status === 1 ? '已恢复' : '已下线' });
  } catch (err) {
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
};

// 获取系统配置
exports.getConfigs = async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM system_configs');
    const configs = {};
    for (const r of rows) configs[r.config_key] = r.config_value;
    res.json({ code: 200, data: configs });
  } catch (err) {
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
};

// 更新系统配置
exports.updateConfigs = async (req, res) => {
  try {
    const configs = req.body;
    for (const [key, value] of Object.entries(configs)) {
      await pool.query(
        'UPDATE system_configs SET config_value = ? WHERE config_key = ?', [value, key]
      );
    }
    res.json({ code: 200, message: '配置更新成功' });
  } catch (err) {
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
};

// 管理员文章列表
exports.postList = async (req, res) => {
  try {
    const { page = 1, pageSize = 20 } = req.query;
    const offset = (page - 1) * pageSize;
    const [rows] = await pool.query(
      `SELECT p.*, u.username as author_name, b.name as blog_name
       FROM posts p JOIN users u ON p.author_id = u.id JOIN blogs b ON p.blog_id = b.id
       ORDER BY p.created_at DESC LIMIT ? OFFSET ?`,
      [Number(pageSize), offset]
    );
    const [[{ total }]] = await pool.query('SELECT COUNT(*) as total FROM posts');
    res.json({ code: 200, data: { list: rows, total, page: Number(page), pageSize: Number(pageSize) } });
  } catch (err) {
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
};

// 管理员删除文章
exports.deletePost = async (req, res) => {
  try {
    await pool.query('UPDATE posts SET status = 2 WHERE id = ?', [req.params.postId]);
    res.json({ code: 200, message: '删除成功' });
  } catch (err) {
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
};

// 数据统计概览
exports.stats = async (req, res) => {
  try {
    const [[{ userCount }]] = await pool.query('SELECT COUNT(*) as userCount FROM users');
    const [[{ blogCount }]] = await pool.query('SELECT COUNT(*) as blogCount FROM blogs');
    const [[{ postCount }]] = await pool.query('SELECT COUNT(*) as postCount FROM posts WHERE status = 1');
    const [[{ commentCount }]] = await pool.query('SELECT COUNT(*) as commentCount FROM comments WHERE status = 1');

    // 用户角色分布
    const [roleDistribution] = await pool.query(
      `SELECT role, COUNT(*) as count FROM users GROUP BY role`
    );

    // 最近7天文章发布趋势
    const [postTrend] = await pool.query(
      `SELECT DATE(published_at) as date, COUNT(*) as count FROM posts
       WHERE status = 1 AND published_at >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
       GROUP BY DATE(published_at) ORDER BY date`
    );

    // 各博客文章数排行
    const [blogPostRank] = await pool.query(
      `SELECT b.name, COUNT(p.id) as count FROM blogs b
       LEFT JOIN posts p ON p.blog_id = b.id AND p.status = 1
       GROUP BY b.id, b.name ORDER BY count DESC LIMIT 10`
    );

    // 热门文章TOP5
    const [topPosts] = await pool.query(
      `SELECT p.title, p.view_count, p.comment_count, u.username as author_name
       FROM posts p JOIN users u ON p.author_id = u.id
       WHERE p.status = 1 ORDER BY p.view_count DESC LIMIT 5`
    );

    // 最近7天评论趋势
    const [commentTrend] = await pool.query(
      `SELECT DATE(created_at) as date, COUNT(*) as count FROM comments
       WHERE status = 1 AND created_at >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
       GROUP BY DATE(created_at) ORDER BY date`
    );

    res.json({
      code: 200,
      data: {
        userCount, blogCount, postCount, commentCount,
        roleDistribution, postTrend, blogPostRank, topPosts, commentTrend
      }
    });
  } catch (err) {
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
};
