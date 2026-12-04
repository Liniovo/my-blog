// 角色常量
const ROLES = { ADMIN: 1, BLOGGER: 2, READER: 3 };

// 角色权限
const requireRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ code: 401, message: '请先登录' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ code: 403, message: '权限不足' });
    }
    next();
  };
};

module.exports = { ROLES, requireRole };
