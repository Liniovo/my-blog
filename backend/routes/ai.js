const express = require('express');
const router = express.Router();
const axios = require('axios');
require('dotenv').config();

const VOLCENGINE_API_KEY = process.env.VOLCENGINE_API_KEY;
const API_BASE = 'https://ark.cn-beijing.volces.com/api/v3';

const DOUBAO_TEXT_MODEL = process.env.DOUBAO_MODEL;
const DOUBAO_IMAGE_MODEL = process.env.DOUBAO_IMAGE_MODEL;

// 豆包文本
async function callDoubao(messages) {
  const response = await axios.post(
    `${API_BASE}/chat/completions`,
    {
      model: DOUBAO_TEXT_MODEL,
      messages: messages,
      max_tokens: 1000
    },
    {
      headers: {
        'Authorization': `Bearer ${VOLCENGINE_API_KEY}`,
        'Content-Type': 'application/json'
      }
    }
  );
  return response.data.choices[0].message.content;
}

// 豆包文生图
async function generateImage(prompt) {
  const response = await axios.post(
    `${API_BASE}/images/generations`,
    {
      model: DOUBAO_IMAGE_MODEL,
      prompt: prompt,
      size: '2K',
      response_format: 'url'
    },
    {
      headers: {
        'Authorization': `Bearer ${VOLCENGINE_API_KEY}`,
        'Content-Type': 'application/json'
      },
      timeout: 120000
    }
  );
  
  if (response.data.data && response.data.data.length > 0) {
    return response.data.data[0].url;
  }
  
  throw new Error('文生图返回格式错误');
}

router.post('/layout-suggestion', async (req, res) => {
  try {
    const { userInput } = req.body;
    
    if (!userInput || !userInput.trim()) {
      return res.status(400).json({ code: 400, message: '请输入博客风格描述' });
    }

    const systemPrompt = `你是一个专业的博客UI设计助手。根据用户的描述，为博客推荐合适的配色方案和模块布局。

可用模块：
- article_list: 文章列表（必须放在主区域）
- author_info: 作者信息
- tag_cloud: 标签云
- hot_articles: 热门文章
- stats: 数据统计
- word_cloud: 词云图

配色方案（返回16进制颜色）：
- primary_color: 主题色，整站的强调色
- font_color: 全局字体色，正文文字颜色
- background_color: 底色，页面背景色

每个模块的样式（可选，如果不提供则使用全局配色）：
- moduleStyles[模块key].fontColor: 模块的字体颜色
- moduleStyles[模块key].backgroundColor: 模块的底色

请以JSON格式返回，示例：
{
  "primary_color": "#409EFF",
  "font_color": "#333333",
  "background_color": "#f5f7fa",
  "sidebarPosition": "right",
  "mainModules": ["article_list"],
  "sidebarModules": ["author_info", "tag_cloud", "hot_articles"],
  "moduleStyles": {
    "article_list": { "fontColor": "#333333", "backgroundColor": "#ffffff" },
    "author_info": { "fontColor": "#ffffff", "backgroundColor": "#409EFF" },
    "tag_cloud": { "fontColor": "#409EFF", "backgroundColor": "#e8f4fd" }
  },
  "reason": "简洁专业的设计，适合技术博客"
}

要求：
1. 主区域必须包含 article_list
2. 侧边栏最多4个模块
3. 配色要有对比度，保证可读性
4. moduleStyles 只包含需要特殊样式的模块，其他模块使用全局配色
5. reason要简短解释设计理由`;

    const userMessage = `用户想要的效果：${userInput}`;

    const aiResponse = await callDoubao([
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userMessage }
    ]);

    let suggestion;
    try {
      const jsonMatch = aiResponse.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        suggestion = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error('无法解析 AI 返回');
      }
    } catch (parseError) {
      suggestion = {
        primary_color: '#409EFF',
        font_color: '#333333',
        background_color: '#f5f7fa',
        sidebarPosition: 'right',
        mainModules: ['article_list'],
        sidebarModules: ['author_info', 'tag_cloud', 'hot_articles'],
        moduleStyles: {},
        reason: '通用专业设计'
      };
    }

    res.json({ code: 200, data: suggestion });

  } catch (error) {
    console.error('AI 布局建议错误:', error.message);
    res.status(500).json({
      code: 500,
      message: error.response?.data?.error?.message || 'AI 服务暂时不可用'
    });
  }
});

// 生成背景图
router.post('/generate-image', async (req, res) => {
  try {
    const { userInput } = req.body;

    if (!userInput || !userInput.trim()) {
      return res.status(400).json({ code: 400, message: '请输入图片描述' });
    }

    const prompt = `A beautiful blog background image, ${userInput}, wide landscape format, high quality, 2K resolution, no text, no watermark, professional photography`;
    const imageUrl = await generateImage(prompt);

    res.json({ code: 200, data: { url: imageUrl } });

  } catch (error) {
    console.error('AI 生成图片错误:', error.message);
    res.status(500).json({
      code: 500,
      message: error.response?.data?.message || '图片生成服务暂时不可用'
    });
  }
});

module.exports = router;
