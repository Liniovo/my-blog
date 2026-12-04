const pool = require('../config/db');

// 交互权重
const INTERACTION_WEIGHTS = {
  like: 1,
  favorite: 2,
  comment: 2
};

const getHotOrderBy = (sort = 'views') => {
  switch (sort) {
    case 'likes':
      return 'p.like_count DESC, p.view_count DESC';
    case 'favorites':
      return 'p.favorite_count DESC, p.view_count DESC';
    case 'newest':
      return 'p.published_at DESC, p.view_count DESC';
    case 'views':
    default:
      return 'p.view_count DESC, p.like_count DESC, p.favorite_count DESC';
  }
};

const getHotPosts = async ({ limit = 10, sort = 'views', blogId = null, excludePostIds = [] } = {}) => {
  const whereParts = ['p.status = 1', 'b.status = 1'];
  const params = [];

  if (blogId) {
    whereParts.push('p.blog_id = ?');
    params.push(Number(blogId));
  }

  if (excludePostIds.length > 0) {
    whereParts.push('p.id NOT IN (?)');
    params.push(excludePostIds.map(Number));
  }

  const [rows] = await pool.query(
    `SELECT p.id, p.blog_id, p.title, p.cover, p.view_count, p.comment_count, p.like_count, p.favorite_count, p.published_at,
            u.username as author_name, b.name as blog_name
     FROM posts p
     JOIN users u ON p.author_id = u.id
     JOIN blogs b ON p.blog_id = b.id
     WHERE ${whereParts.join(' AND ')}
     ORDER BY ${getHotOrderBy(sort)}, p.is_top DESC, p.published_at DESC
     LIMIT ?`,
    [...params, Number(limit)]
  );

  return rows;
};

// 获取协同过滤推荐
const getCollaborativeRecommendations = async (blogId, userId) => {
  const [candidateRows] = await pool.query(
    `SELECT p.id, p.blog_id, p.title, p.cover, p.view_count, p.comment_count, p.like_count, p.favorite_count, p.published_at,
            u.username as author_name, b.name as blog_name
     FROM posts p
     JOIN users u ON p.author_id = u.id
     JOIN blogs b ON p.blog_id = b.id
     WHERE p.blog_id = ? AND p.status = 1 AND b.status = 1`,
    [Number(blogId)]
  );

  if (candidateRows.length === 0) {
    return { recommendations: [], interactedPostIds: [] };
  }
  
  //计算用户权重
  const [interactionRows] = await pool.query(
    `SELECT interactions.user_id, interactions.post_id, SUM(interactions.weight) as weight
     FROM (
       SELECT user_id, post_id, ${INTERACTION_WEIGHTS.like} as weight FROM post_likes
       UNION ALL
       SELECT user_id, post_id, ${INTERACTION_WEIGHTS.favorite} as weight FROM post_favorites
       UNION ALL
       SELECT user_id, post_id, ${INTERACTION_WEIGHTS.comment} as weight
       FROM comments
       WHERE status = 1
       GROUP BY user_id, post_id
     ) interactions
     JOIN posts p ON interactions.post_id = p.id
     JOIN blogs b ON p.blog_id = b.id
     WHERE p.status = 1 AND b.status = 1
     GROUP BY interactions.user_id, interactions.post_id`,
    []
  );
  
  //生成特征向量
  const userVectors = new Map();
  for (const row of interactionRows) {
    const normalizedUserId = Number(row.user_id);
    const normalizedPostId = Number(row.post_id);
    const normalizedWeight = Number(row.weight);
    if (!userVectors.has(normalizedUserId)) {
      userVectors.set(normalizedUserId, new Map());
    }
    userVectors.get(normalizedUserId).set(normalizedPostId, normalizedWeight);
  }
  

  //数据预处理
  const targetUserId = Number(userId);
  const targetVector = userVectors.get(targetUserId);
  if (!targetVector || targetVector.size === 0) {
    return { recommendations: [], interactedPostIds: [] };
  }

  const interactedPostIds = new Set(targetVector.keys());
  const candidateMap = new Map(candidateRows.map((row) => [Number(row.id), row]));

  //计算向量长度
  const targetNorm = Math.sqrt(Array.from(targetVector.values()).reduce((sum, weight) => sum + (weight * weight), 0));

  if (!targetNorm) {
    return { recommendations: [], interactedPostIds: Array.from(interactedPostIds) };
  }
  
  const recommendationScores = new Map();

  for (const [otherUserId, otherVector] of userVectors.entries()) {
    if (otherUserId === targetUserId) continue;

    let dotProduct = 0;
    let otherNormSquare = 0;

    //计算向量长度
    for (const weight of otherVector.values()) {
      otherNormSquare += weight * weight;
    }

    if (!otherNormSquare) continue;

    // 计算点积：只看两个用户都互动过的文章
    for (const [postId, weight] of targetVector.entries()) {
      const otherWeight = otherVector.get(postId);
      if (otherWeight) {
        dotProduct += weight * otherWeight;
      }
    }

    if (!dotProduct) continue;

    // 余弦相似度计算cos(θ) = (A·B) / (|A|*|B|)
    const similarity = dotProduct / (targetNorm * Math.sqrt(otherNormSquare));
    if (!Number.isFinite(similarity) || similarity <= 0) continue;
    
    //推荐分数计算
    for (const [postId, weight] of otherVector.entries()) {
      if (interactedPostIds.has(postId) || !candidateMap.has(postId)) continue;

      const currentScore = recommendationScores.get(postId) || { score: 0, neighbors: 0 };
      currentScore.score += similarity * weight;
      currentScore.neighbors += 1;
      recommendationScores.set(postId, currentScore);
    }
  }

  const recommendations = candidateRows
    .filter((row) => recommendationScores.has(Number(row.id)))
    .map((row) => {
      const scoreInfo = recommendationScores.get(Number(row.id));
      return {
        ...row,
        recommend_score: Number(scoreInfo.score.toFixed(4)),
        neighbor_count: scoreInfo.neighbors
      };
    })
    .sort((a, b) => {
      if (b.recommend_score !== a.recommend_score) return b.recommend_score - a.recommend_score;//推荐分数越高越靠前
      if (b.neighbor_count !== a.neighbor_count) return b.neighbor_count - a.neighbor_count;//推荐分数相同，邻居数量越多越靠前
      if (b.favorite_count !== a.favorite_count) return b.favorite_count - a.favorite_count;//推荐分数相同，邻居数量相同，收藏数量越多越靠前
      if (b.like_count !== a.like_count) return b.like_count - a.like_count;//推荐分数相同，邻居数量相同，收藏数量相同，点赞数量越多越靠前
      if (b.view_count !== a.view_count) return b.view_count - a.view_count;//推荐分数相同，邻居数量相同，收藏数量相同，点赞数量相同，浏览数量越多越靠前
      return new Date(b.published_at || 0) - new Date(a.published_at || 0);//推荐分数相同，邻居数量相同，收藏数量相同，点赞数量相同，浏览数量相同，发布时间越新越靠前
    });

  return { recommendations, interactedPostIds: Array.from(interactedPostIds) };
};

// 获取博客的文章列表
exports.list = async (req, res) => {
  try {
    const { blogId } = req.params;
    const { page = 1, pageSize = 10, categoryId, tagId, sort = 'latest' } = req.query;
    const offset = (page - 1) * pageSize;
    let where = 'p.blog_id = ? AND p.status = 1';
    const params = [Number(blogId)];

    if (categoryId) {
      where += ' AND p.category_id = ?';
      params.push(Number(categoryId));
    }

    let joinTag = '';
    if (tagId) {
      joinTag = 'JOIN post_tags pt ON p.id = pt.post_id';
      where += ' AND pt.tag_id = ?';
      params.push(Number(tagId));
    }

    const orderBy = sort === 'hot' ? 'p.is_top DESC, p.view_count DESC' : 'p.is_top DESC, p.published_at DESC';

    const [rows] = await pool.query(
      `SELECT p.*, u.username as author_name, u.avatar as author_avatar, c.name as category_name
       FROM posts p
       JOIN users u ON p.author_id = u.id
       LEFT JOIN categories c ON p.category_id = c.id
       ${joinTag}
       WHERE ${where}
       ORDER BY ${orderBy} LIMIT ? OFFSET ?`,
      [...params, Number(pageSize), offset]
    );

    const [[{ total }]] = await pool.query(
      `SELECT COUNT(DISTINCT p.id) as total FROM posts p ${joinTag} WHERE ${where}`, params
    );

    // 获取每篇文章的标签
    for (const post of rows) {
      const [tags] = await pool.query(
        'SELECT t.id, t.name FROM tags t JOIN post_tags pt ON t.id = pt.tag_id WHERE pt.post_id = ?',
        [post.id]
      );
      post.tags = tags;
    }

    res.json({ code: 200, data: { list: rows, total, page: Number(page), pageSize: Number(pageSize) } });
  } catch (err) {
    res.status(500).json({ code: 500, message: '服务器错误', error: err.message });
  }
};

// 获取文章详情
exports.detail = async (req, res) => {
  try {
    const { blogId, postId } = req.params;
    const [rows] = await pool.query(
      `SELECT p.*, u.username as author_name, u.avatar as author_avatar, u.bio as author_bio, c.name as category_name,
              b.owner_id as blog_owner_id, b.status as blog_status
       FROM posts p
       JOIN users u ON p.author_id = u.id
       JOIN blogs b ON p.blog_id = b.id
       LEFT JOIN categories c ON p.category_id = c.id
       WHERE p.id = ? AND p.blog_id = ?`,
      [postId, blogId]
    );
    if (rows.length === 0) return res.json({ code: 404, message: '文章不存在' });

    const post = rows[0];
    const canPreviewHidden = req.user && (req.user.id === post.author_id || req.user.id === post.blog_owner_id || req.user.role === 1);
    if ((post.status !== 1 || post.blog_status !== 1) && !canPreviewHidden) {
      return res.json({ code: 404, message: '文章不存在或不可访问' });
    }

    if (post.status === 1 && post.blog_status === 1) {
      await pool.query('UPDATE posts SET view_count = view_count + 1 WHERE id = ?', [postId]);
      post.view_count += 1;
    }

    const [tags] = await pool.query(
      'SELECT t.id, t.name FROM tags t JOIN post_tags pt ON t.id = pt.tag_id WHERE pt.post_id = ?', [postId]
    );
    post.tags = tags;

    const userId = req.user ? req.user.id : null;
    if (userId) {
      const [[likeRow]] = await pool.query(
        'SELECT COUNT(*) as liked FROM post_likes WHERE post_id = ? AND user_id = ?', [postId, userId]
      );
      const [[favRow]] = await pool.query(
        'SELECT COUNT(*) as favorited FROM post_favorites WHERE post_id = ? AND user_id = ?', [postId, userId]
      );
      post.isLiked = likeRow.liked > 0;
      post.isFavorited = favRow.favorited > 0;
    } else {
      post.isLiked = false;
      post.isFavorited = false;
    }

    //基于标签匹配
    if (post.status === 1 && post.blog_status === 1 && tags.length > 0) {
      const tagIds = tags.map(t => t.id);
      const [related] = await pool.query(
        `SELECT DISTINCT p.id, p.title, p.cover, p.view_count, p.published_at
         FROM posts p JOIN post_tags pt ON p.id = pt.post_id
         JOIN blogs b ON p.blog_id = b.id
         WHERE pt.tag_id IN (?) AND p.id != ? AND p.blog_id = ? AND p.status = 1 AND b.status = 1
         ORDER BY p.view_count DESC LIMIT 5`,
        [tagIds, postId, blogId]
      );
      post.relatedPosts = related;
    } else {
      post.relatedPosts = [];
    }

    post.canManageComments = !!(req.user && (req.user.id === post.blog_owner_id || req.user.role === 1));

    delete post.blog_owner_id;
    delete post.blog_status;

    res.json({ code: 200, data: post });
  } catch (err) {
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
};

// 创建文章
exports.create = async (req, res) => {
  try {
    const { blogId } = req.params;
    const { title, summary, content, cover, categoryId, status, isTop, tagIds } = req.body;
    if (!title || !content) return res.json({ code: 400, message: '标题和内容不能为空' });

    // 验证博客所有权
    const [blog] = await pool.query('SELECT owner_id FROM blogs WHERE id = ?', [blogId]);
    if (blog.length === 0) return res.json({ code: 404, message: '博客不存在' });
    if (blog[0].owner_id !== req.user.id) return res.json({ code: 403, message: '无权操作' });

    const publishedAt = status === 1 ? new Date() : null;
    const [result] = await pool.query(
      `INSERT INTO posts (blog_id, author_id, category_id, title, summary, content, cover, status, is_top, published_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [blogId, req.user.id, categoryId || null, title, summary || '', content, cover || '', status || 0, isTop || 0, publishedAt]
    );

    // 关联标签
    if (tagIds && tagIds.length > 0) {
      const tagValues = tagIds.map(tid => [result.insertId, tid]);
      await pool.query('INSERT INTO post_tags (post_id, tag_id) VALUES ?', [tagValues]);
    }

    res.json({ code: 200, message: '创建成功', data: { id: result.insertId } });
  } catch (err) {
    res.status(500).json({ code: 500, message: '服务器错误', error: err.message });
  }
};

// 更新文章
exports.update = async (req, res) => {
  try {
    const { blogId, postId } = req.params;
    const { title, summary, content, cover, categoryId, status, isTop, tagIds } = req.body;

    const [post] = await pool.query('SELECT author_id, status as oldStatus FROM posts WHERE id = ? AND blog_id = ?', [postId, blogId]);
    if (post.length === 0) return res.json({ code: 404, message: '文章不存在' });
    if (post[0].author_id !== req.user.id && req.user.role !== 1) return res.json({ code: 403, message: '无权操作' });

    let publishedAt = undefined;
    if (status === 1 && post[0].oldStatus !== 1) publishedAt = new Date();

    await pool.query(
      `UPDATE posts SET title = COALESCE(?, title), summary = COALESCE(?, summary),
       content = COALESCE(?, content), cover = COALESCE(?, cover),
       category_id = COALESCE(?, category_id), status = COALESCE(?, status),
       is_top = COALESCE(?, is_top)${publishedAt ? ', published_at = ?' : ''} WHERE id = ?`,
      [title, summary, content, cover, categoryId, status, isTop, ...(publishedAt ? [publishedAt] : []), postId]
    );

    // 更新标签
    if (tagIds !== undefined) {
      await pool.query('DELETE FROM post_tags WHERE post_id = ?', [postId]);
      if (tagIds.length > 0) {
        const tagValues = tagIds.map(tid => [Number(postId), tid]);
        await pool.query('INSERT INTO post_tags (post_id, tag_id) VALUES ?', [tagValues]);
      }
    }

    res.json({ code: 200, message: '更新成功' });
  } catch (err) {
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
};

// 删除文章（软删除 - 移入回收站）
exports.remove = async (req, res) => {
  try {
    const { blogId, postId } = req.params;
    const [post] = await pool.query('SELECT author_id FROM posts WHERE id = ? AND blog_id = ?', [postId, blogId]);
    if (post.length === 0) return res.json({ code: 404, message: '文章不存在' });
    if (post[0].author_id !== req.user.id && req.user.role !== 1) return res.json({ code: 403, message: '无权操作' });

    await pool.query('UPDATE posts SET status = 2 WHERE id = ?', [postId]);
    res.json({ code: 200, message: '删除成功' });
  } catch (err) {
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
};

// 彻底删除文章（从回收站永久删除）
exports.permanentRemove = async (req, res) => {
  try {
    const { blogId, postId } = req.params;
    const [post] = await pool.query('SELECT author_id, status FROM posts WHERE id = ? AND blog_id = ?', [postId, blogId]);
    if (post.length === 0) return res.json({ code: 404, message: '文章不存在' });
    if (post[0].author_id !== req.user.id && req.user.role !== 1) return res.json({ code: 403, message: '无权操作' });
    if (post[0].status !== 2) return res.json({ code: 400, message: '只能删除回收站中的文章' });

    await pool.query('DELETE FROM posts WHERE id = ?', [postId]);
    res.json({ code: 200, message: '彻底删除成功' });
  } catch (err) {
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
};

// 恢复回收站文章
exports.restore = async (req, res) => {
  try {
    const { blogId, postId } = req.params;
    const [post] = await pool.query('SELECT author_id, status FROM posts WHERE id = ? AND blog_id = ?', [postId, blogId]);
    if (post.length === 0) return res.json({ code: 404, message: '文章不存在' });
    if (post[0].author_id !== req.user.id && req.user.role !== 1) return res.json({ code: 403, message: '无权操作' });
    if (post[0].status !== 2) return res.json({ code: 400, message: '只能恢复回收站中的文章' });

    await pool.query('UPDATE posts SET status = 0 WHERE id = ?', [postId]);
    res.json({ code: 200, message: '恢复成功' });
  } catch (err) {
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
};

// 点赞/取消点赞
exports.toggleLike = async (req, res) => {
  try {
    const { postId } = req.params;
    const userId = req.user.id;

    const [postRows] = await pool.query(
      `SELECT p.id FROM posts p
       JOIN blogs b ON p.blog_id = b.id
       WHERE p.id = ? AND p.status = 1 AND b.status = 1`,
      [postId]
    );
    if (postRows.length === 0) {
      return res.json({ code: 404, message: '文章不存在或不可操作' });
    }

    const [[existing]] = await pool.query(
      'SELECT COUNT(*) as cnt FROM post_likes WHERE post_id = ? AND user_id = ?', [postId, userId]
    );

    if (existing.cnt > 0) {
      await pool.query('DELETE FROM post_likes WHERE post_id = ? AND user_id = ?', [postId, userId]);
      await pool.query('UPDATE posts SET like_count = GREATEST(like_count - 1, 0) WHERE id = ?', [postId]);
      res.json({ code: 200, data: { liked: false }, message: '取消点赞' });
    } else {
      await pool.query('INSERT INTO post_likes (post_id, user_id) VALUES (?, ?)', [postId, userId]);
      await pool.query('UPDATE posts SET like_count = like_count + 1 WHERE id = ?', [postId]);
      res.json({ code: 200, data: { liked: true }, message: '点赞成功' });
    }
  } catch (err) {
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
};

// 收藏/取消收藏
exports.toggleFavorite = async (req, res) => {
  try {
    const { postId } = req.params;
    const userId = req.user.id;

    const [postRows] = await pool.query(
      `SELECT p.id FROM posts p
       JOIN blogs b ON p.blog_id = b.id
       WHERE p.id = ? AND p.status = 1 AND b.status = 1`,
      [postId]
    );
    if (postRows.length === 0) {
      return res.json({ code: 404, message: '文章不存在或不可操作' });
    }

    const [[existing]] = await pool.query(
      'SELECT COUNT(*) as cnt FROM post_favorites WHERE post_id = ? AND user_id = ?', [postId, userId]
    );

    if (existing.cnt > 0) {
      await pool.query('DELETE FROM post_favorites WHERE post_id = ? AND user_id = ?', [postId, userId]);
      await pool.query('UPDATE posts SET favorite_count = GREATEST(favorite_count - 1, 0) WHERE id = ?', [postId]);
      res.json({ code: 200, data: { favorited: false }, message: '取消收藏' });
    } else {
      await pool.query('INSERT INTO post_favorites (post_id, user_id) VALUES (?, ?)', [postId, userId]);
      await pool.query('UPDATE posts SET favorite_count = favorite_count + 1 WHERE id = ?', [postId]);
      res.json({ code: 200, data: { favorited: true }, message: '收藏成功' });
    }
  } catch (err) {
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
};

// 获取当前用户的收藏列表
exports.getFavorites = async (req, res) => {
  try {
    const userId = req.user.id;
    const { page = 1, pageSize = 10 } = req.query;
    const offset = (page - 1) * pageSize;

    const [rows] = await pool.query(
      `SELECT p.id, p.blog_id, p.title, p.summary, p.cover, p.view_count, p.like_count, p.favorite_count, p.published_at,
              u.username as author_name, u.avatar as author_avatar, b.name as blog_name,
              pf.created_at as favorited_at
       FROM post_favorites pf
       JOIN posts p ON pf.post_id = p.id
       JOIN users u ON p.author_id = u.id
       JOIN blogs b ON p.blog_id = b.id
       WHERE pf.user_id = ? AND p.status = 1 AND b.status = 1
       ORDER BY pf.created_at DESC LIMIT ? OFFSET ?`,
      [userId, Number(pageSize), offset]
    );

    const [[{ total }]] = await pool.query(
      'SELECT COUNT(*) as total FROM post_favorites pf JOIN posts p ON pf.post_id = p.id JOIN blogs b ON p.blog_id = b.id WHERE pf.user_id = ? AND p.status = 1 AND b.status = 1',
      [userId]
    );

    res.json({ code: 200, data: { list: rows, total, page: Number(page), pageSize: Number(pageSize) } });
  } catch (err) {
    console.error('获取收藏列表失败:', err.message);
    res.status(500).json({ code: 500, message: err.message || '服务器错误' });
  }
};

// 全文搜索
exports.search = async (req, res) => {
  try {
    const { q, page = 1, pageSize = 10 } = req.query;
    if (!q) return res.json({ code: 400, message: '请输入搜索关键词' });
    const offset = (page - 1) * pageSize;
    const [rows] = await pool.query(
      `SELECT p.id, p.blog_id, p.title, p.summary, p.cover, p.view_count, p.like_count, p.favorite_count, p.published_at,
              u.username as author_name, b.name as blog_name
       FROM posts p JOIN users u ON p.author_id = u.id JOIN blogs b ON p.blog_id = b.id
       WHERE p.status = 1 AND MATCH(p.title, p.content) AGAINST(? IN BOOLEAN MODE)
       ORDER BY p.published_at DESC LIMIT ? OFFSET ?`,
      [q, Number(pageSize), offset]
    );
    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) as total FROM posts p WHERE p.status = 1 AND MATCH(p.title, p.content) AGAINST(? IN BOOLEAN MODE)`, [q]
    );
    res.json({ code: 200, data: { list: rows, total, page: Number(page), pageSize: Number(pageSize) } });
  } catch (err) {
    // 如果全文索引不可用，降级为 LIKE 搜索
    try {
      const { q, page = 1, pageSize = 10 } = req.query;
      const offset = (page - 1) * pageSize;
      const keyword = `%${q}%`;
      const [rows] = await pool.query(
        `SELECT p.id, p.blog_id, p.title, p.summary, p.cover, p.view_count, p.like_count, p.favorite_count, p.published_at,
                u.username as author_name, b.name as blog_name
         FROM posts p JOIN users u ON p.author_id = u.id JOIN blogs b ON p.blog_id = b.id
         WHERE p.status = 1 AND (p.title LIKE ? OR p.content LIKE ?)
         ORDER BY p.published_at DESC LIMIT ? OFFSET ?`,
        [keyword, keyword, Number(pageSize), offset]
      );
      const [[{ total }]] = await pool.query(
        `SELECT COUNT(*) as total FROM posts p WHERE p.status = 1 AND (p.title LIKE ? OR p.content LIKE ?)`,
        [keyword, keyword]
      );
      res.json({ code: 200, data: { list: rows, total, page: Number(page), pageSize: Number(pageSize) } });
    } catch (err2) {
      res.status(500).json({ code: 500, message: '搜索失败' });
    }
  }
};

// 热门文章排行（支持多种排序方式）
exports.hot = async (req, res) => {
  try {
    const { limit = 10, sort = 'views' } = req.query;
    const rows = await getHotPosts({ limit, sort });
    res.json({ code: 200, data: rows });
  } catch (err) {
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
};

// 基于用户交互的协同过滤推荐
exports.recommend = async (req, res) => {
  try {
    const { blogId } = req.params;
    const limit = Math.min(Math.max(Number(req.query.limit) || 5, 1), 20);

    if (!req.user || !req.user.id) {
      const rows = await getHotPosts({ blogId, limit });
      return res.json({ code: 200, data: rows });
    }

    const { recommendations, interactedPostIds } = await getCollaborativeRecommendations(blogId, req.user.id);
    let rows = recommendations.slice(0, limit);

    if (rows.length < limit) {
      const excludePostIds = new Set([
        ...interactedPostIds,
        ...rows.map((item) => Number(item.id))
      ]);

      const fallbackRows = await getHotPosts({
        blogId,
        limit: limit - rows.length,
        excludePostIds: Array.from(excludePostIds)
      });

      rows = [...rows, ...fallbackRows];
    }

    if (rows.length === 0) {
      rows = await getHotPosts({ blogId, limit });
    }

    res.json({ code: 200, data: rows });
  } catch (err) {
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
};

// 博主后台获取文章列表（含草稿）
exports.myList = async (req, res) => {
  try {
    const { blogId } = req.params;
    const { page = 1, pageSize = 10, status } = req.query;
    const offset = (page - 1) * pageSize;

    const [blog] = await pool.query('SELECT owner_id FROM blogs WHERE id = ?', [blogId]);
    if (blog.length === 0) return res.json({ code: 404, message: '博客不存在' });
    if (blog[0].owner_id !== req.user.id && req.user.role !== 1) return res.json({ code: 403, message: '无权操作' });

    let where = 'p.blog_id = ?';
    const params = [Number(blogId)];
    if (status !== undefined) {
      where += ' AND p.status = ?';
      params.push(Number(status));
    }

    const [rows] = await pool.query(
      `SELECT p.*, c.name as category_name FROM posts p LEFT JOIN categories c ON p.category_id = c.id
       WHERE ${where} ORDER BY p.created_at DESC LIMIT ? OFFSET ?`,
      [...params, Number(pageSize), offset]
    );
    const [[{ total }]] = await pool.query(`SELECT COUNT(*) as total FROM posts p WHERE ${where}`, params);

    for (const post of rows) {
      const [tags] = await pool.query(
        'SELECT t.id, t.name FROM tags t JOIN post_tags pt ON t.id = pt.tag_id WHERE pt.post_id = ?', [post.id]
      );
      post.tags = tags;
    }

    res.json({ code: 200, data: { list: rows, total, page: Number(page), pageSize: Number(pageSize) } });
  } catch (err) {
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
};

// 博主数据统计
exports.blogStats = async (req, res) => {
  try {
    const { blogId } = req.params;
    const [blog] = await pool.query('SELECT owner_id FROM blogs WHERE id = ?', [blogId]);
    if (blog.length === 0) return res.json({ code: 404, message: '博客不存在' });
    if (blog[0].owner_id !== req.user.id && req.user.role !== 1) return res.json({ code: 403, message: '无权操作' });

    const [[{ postCount }]] = await pool.query('SELECT COUNT(*) as postCount FROM posts WHERE blog_id = ? AND status = 1', [blogId]);
    const [[{ draftCount }]] = await pool.query('SELECT COUNT(*) as draftCount FROM posts WHERE blog_id = ? AND status = 0', [blogId]);
    const [[{ totalViews }]] = await pool.query('SELECT COALESCE(SUM(view_count),0) as totalViews FROM posts WHERE blog_id = ? AND status = 1', [blogId]);
    const [[{ totalComments }]] = await pool.query('SELECT COALESCE(SUM(comment_count),0) as totalComments FROM posts WHERE blog_id = ? AND status = 1', [blogId]);
    const [[{ totalLikes }]] = await pool.query('SELECT COALESCE(SUM(like_count),0) as totalLikes FROM posts WHERE blog_id = ? AND status = 1', [blogId]);
    const [[{ totalFavorites }]] = await pool.query('SELECT COALESCE(SUM(favorite_count),0) as totalFavorites FROM posts WHERE blog_id = ? AND status = 1', [blogId]);

    // 分类文章数
    const [categoryStats] = await pool.query(
      `SELECT c.name, COUNT(p.id) as count FROM categories c
       LEFT JOIN posts p ON p.category_id = c.id AND p.status = 1
       WHERE c.blog_id = ? GROUP BY c.id, c.name`, [blogId]
    );

    // 热门文章TOP5
    const [topPosts] = await pool.query(
      `SELECT title, view_count, comment_count, like_count, favorite_count FROM posts
       WHERE blog_id = ? AND status = 1 ORDER BY view_count DESC LIMIT 5`, [blogId]
    );

    // 标签使用次数
    const [tagStats] = await pool.query(
      `SELECT t.name, COUNT(pt.post_id) as count FROM tags t
       LEFT JOIN post_tags pt ON t.id = pt.tag_id
       LEFT JOIN posts p ON pt.post_id = p.id AND p.status = 1
       WHERE t.blog_id = ? GROUP BY t.id, t.name ORDER BY count DESC`, [blogId]
    );

    res.json({
      code: 200,
      data: {
        postCount, draftCount, totalViews, totalComments, totalLikes, totalFavorites,
        categoryStats, topPosts, tagStats
      }
    });
  } catch (err) {
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
};
