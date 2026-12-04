const bcrypt = require('bcryptjs');
const md5 = require('md5');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');
require('dotenv').config();

const isMd5Hash = (value) => typeof value === 'string' && /^[a-f0-9]{32}$/i.test(value);
const hashPassword = (password) => md5(password);

// 注册
exports.register = async (req, res) => {
  try {
    const { username, email, password } = req.body;
    if (!username || !password) {
      return res.json({ code: 400, message: '请填写用户名和密码' });
    }
    if (!email) {
      return res.json({ code: 400, message: '请填写邮箱' });
    }
    const [existingUser] = await pool.query(
      'SELECT id FROM users WHERE username = ?', [username]
    );
    if (existingUser.length > 0) {
      return res.json({ code: 400, message: '用户名已存在' });
    }
    const [existingEmail] = await pool.query(
      'SELECT id FROM users WHERE email = ?', [email]
    );
    if (existingEmail.length > 0) {
      return res.json({ code: 400, message: '邮箱已被注册' });
    }
    const hashedPassword = hashPassword(password);
    const [result] = await pool.query(
      'INSERT INTO users (username, email, password) VALUES (?, ?, ?)',
      [username, email, hashedPassword]
    );
    res.json({ code: 200, message: '注册成功', data: { id: result.insertId } });
  } catch (err) {
    res.status(500).json({ code: 500, message: '服务器错误', error: err.message });
  }
};

// 登录
exports.login = async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.json({ code: 400, message: '请填写用户名和密码' });
    }
    const [rows] = await pool.query('SELECT * FROM users WHERE username = ?', [username]);
    if (rows.length === 0) {
      return res.json({ code: 400, message: '用户名或密码错误' });
    }
    const user = rows[0];
    if (user.status === 0) {
      return res.json({ code: 403, message: '账户已被封禁' });
    }

    let passwordMatched = hashPassword(password) === user.password;
    if (!passwordMatched && !isMd5Hash(user.password)) {
      passwordMatched = await bcrypt.compare(password, user.password);
      if (passwordMatched) {
        const md5Password = hashPassword(password);
        await pool.query('UPDATE users SET password = ? WHERE id = ?', [md5Password, user.id]);
        user.password = md5Password;
      }
    }

    if (!passwordMatched) {
      return res.json({ code: 400, message: '用户名或密码错误' });
    }
    //签发token
    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN }
    );
    res.json({
      code: 200, message: '登录成功',
      data: {
        token,
        user: { id: user.id, username: user.username, email: user.email, avatar: user.avatar, bio: user.bio, role: user.role, status: user.status }
      }
    });
  } catch (err) {
    res.status(500).json({ code: 500, message: '服务器错误', error: err.message });
  }
};

// 获取当前用户信息
exports.getProfile = async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, username, email, avatar, bio, role, status, created_at FROM users WHERE id = ?',
      [req.user.id]
    );
    if (rows.length === 0) {
      return res.json({ code: 404, message: '用户不存在' });
    }
    res.json({ code: 200, data: rows[0] });
  } catch (err) {
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
};

// 更新个人信息
exports.updateProfile = async (req, res) => {
  try {
    const { username, email, avatar, bio } = req.body;
    
    // 检查用户名唯一性
    if (username) {
      const [existing] = await pool.query('SELECT id FROM users WHERE username = ? AND id != ?', [username, req.user.id]);
      if (existing.length > 0) {
        return res.json({ code: 400, message: '用户名已存在' });
      }
    }
    
    // 检查邮箱唯一性
    if (email) {
      const [existing] = await pool.query('SELECT id FROM users WHERE email = ? AND id != ?', [email, req.user.id]);
      if (existing.length > 0) {
        return res.json({ code: 400, message: '邮箱已被使用' });
      }
    }
    
    await pool.query(
      'UPDATE users SET username = COALESCE(?, username), email = COALESCE(?, email), avatar = COALESCE(?, avatar), bio = COALESCE(?, bio) WHERE id = ?',
      [username, email, avatar, bio, req.user.id]
    );
    res.json({ code: 200, message: '更新成功' });
  } catch (err) {
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
};

// 修改密码
exports.changePassword = async (req, res) => {
  try {
    const { oldPassword, newPassword } = req.body;
    if (!oldPassword || !newPassword) {
      return res.json({ code: 400, message: '请填写旧密码和新密码' });
    }
    const [rows] = await pool.query('SELECT password FROM users WHERE id = ?', [req.user.id]);
    const currentPassword = rows[0].password;
    let passwordMatched = hashPassword(oldPassword) === currentPassword;
    if (!passwordMatched && !isMd5Hash(currentPassword)) {
      passwordMatched = await bcrypt.compare(oldPassword, currentPassword);
    }
    if (!passwordMatched) {
      return res.json({ code: 400, message: '旧密码错误' });
    }
    const newHashedPassword = hashPassword(newPassword);
    await pool.query('UPDATE users SET password = ? WHERE id = ?', [newHashedPassword, req.user.id]);
    res.json({ code: 200, message: '密码修改成功' });
  } catch (err) {
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
};

// 申请成为博主
exports.applyBlogger = async (req, res) => {
  try {
    const { reason } = req.body;
    if (req.user.role <= 2) {
      return res.json({ code: 400, message: '您已经是博主或管理员' });
    }
    const [pending] = await pool.query(
      'SELECT id FROM blogger_applications WHERE user_id = ? AND status = 0', [req.user.id]
    );
    if (pending.length > 0) {
      return res.json({ code: 400, message: '您已有待审核的申请' });
    }
    await pool.query(
      'INSERT INTO blogger_applications (user_id, reason) VALUES (?, ?)',
      [req.user.id, reason || '']
    );
    res.json({ code: 200, message: '申请已提交，请等待审核' });
  } catch (err) {
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
};
