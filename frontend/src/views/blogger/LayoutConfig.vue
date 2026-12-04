<template>
  <div class="layout-editor" v-if="layout">
    <!-- 顶部工具栏 -->
    <div class="editor-toolbar">
      <div class="toolbar-left">
        <span class="toolbar-title">页面布局编辑器</span>
        <el-tag type="info" size="small">拖拽模块到画布区域</el-tag>
      </div>
      <div class="toolbar-right">
        <el-radio-group v-model="sidebarPosition" size="small">
          <el-radio-button value="left">侧边栏居左</el-radio-button>
          <el-radio-button value="right">侧边栏居右</el-radio-button>
        </el-radio-group>
        <el-button type="success" @click="showAIDialog = true" :icon="MagicStick">
          <span style="margin-left: 4px;">AI助手</span>
        </el-button>
        <el-button type="primary" @click="handleSave" :loading="saving" :icon="Check">保存配置</el-button>
      </div>
    </div>

    <div class="editor-body">
      <!-- 左侧：模块面板 + 样式设置 -->
      <div class="editor-panel">
        <el-collapse v-model="panelSections">
          <!-- 模块开关 -->
          <el-collapse-item title="模块管理" name="modules">
            <div class="module-toggle-list">
              <div v-for="mod in modulePalette" :key="mod.key" class="module-toggle-item" :class="{ active: mod.active }">
                <el-icon class="module-icon"><component :is="moduleIcons[mod.key]" /></el-icon>
                <span class="module-label">{{ mod.label }}</span>
                <el-switch :model-value="mod.active" @change="val => toggleModule(mod.key, val)" size="small" />
              </div>
            </div>
          </el-collapse-item>

          <!-- 视觉样式 -->
          <el-collapse-item title="视觉样式" name="style">
            <el-form label-width="80px" size="small">
              <el-form-item label="主题色">
                <div class="color-picker-row">
                  <el-color-picker v-model="layout.primary_color" />
                  <span class="color-value">{{ layout.primary_color }}</span>
                </div>
                <div class="preset-colors">
                  <span v-for="c in presetColors" :key="c" class="preset-dot" :style="{ background: c }" :class="{ active: layout.primary_color === c }" @click="layout.primary_color = c" />
                </div>
              </el-form-item>
              <el-form-item label="字体色">
                <div class="color-picker-row">
                  <el-color-picker v-model="layout.font_color" />
                  <span class="color-value">{{ layout.font_color }}</span>
                </div>
                <div class="preset-colors">
                  <span v-for="c in fontPresetColors" :key="`font-${c}`" class="preset-dot" :style="{ background: c }" :class="{ active: layout.font_color === c }" @click="layout.font_color = c" />
                </div>
              </el-form-item>
              <el-form-item label="底色">
                <div class="color-picker-row">
                  <el-color-picker v-model="layout.background_color" />
                  <span class="color-value">{{ layout.background_color }}</span>
                </div>
                <div class="preset-colors">
                  <span v-for="c in surfacePresetColors" :key="`surface-${c}`" class="preset-dot" :style="{ background: c }" :class="{ active: layout.background_color === c }" @click="layout.background_color = c" />
                </div>
              </el-form-item>
              <el-form-item label="背景图片">
                <el-input v-model="layout.background_image" placeholder="图片URL或上传" clearable size="small">
                  <template #append>
                    <el-upload :show-file-list="false" :before-upload="handleUploadBg" action="">
                      <el-button size="small" :icon="Upload">上传</el-button>
                    </el-upload>
                  </template>
                </el-input>
              </el-form-item>
              <el-form-item v-if="layout.background_image" label="预览">
                <div class="bg-preview">
                  <img :src="layout.background_image" />
                  <el-button type="danger" size="small" text @click="layout.background_image = ''">移除</el-button>
                </div>
              </el-form-item>
            </el-form>
          </el-collapse-item>

          <el-collapse-item title="模块样式" name="moduleStyle">
            <div v-if="selectedModuleMeta" class="module-style-panel">
              <div class="selected-module-tip">
                当前模块：<strong>{{ selectedModuleMeta.label }}</strong>
              </div>
              <el-form label-width="80px" size="small">
                <el-form-item label="字体色">
                  <div class="color-picker-row">
                    <el-color-picker v-model="moduleStyles[selectedModuleMeta.key].fontColor" />
                    <span class="color-value">{{ moduleStyles[selectedModuleMeta.key].fontColor }}</span>
                  </div>
                  <div class="preset-colors">
                    <span v-for="c in fontPresetColors" :key="`module-font-${c}`" class="preset-dot" :style="{ background: c }" :class="{ active: moduleStyles[selectedModuleMeta.key].fontColor === c }" @click="moduleStyles[selectedModuleMeta.key].fontColor = c" />
                  </div>
                </el-form-item>
                <el-form-item label="模块底色">
                  <div class="color-picker-row">
                    <el-color-picker v-model="moduleStyles[selectedModuleMeta.key].backgroundColor" />
                    <span class="color-value">{{ moduleStyles[selectedModuleMeta.key].backgroundColor }}</span>
                  </div>
                  <div class="preset-colors">
                    <span v-for="c in surfacePresetColors" :key="`module-surface-${c}`" class="preset-dot" :style="{ background: c }" :class="{ active: moduleStyles[selectedModuleMeta.key].backgroundColor === c }" @click="moduleStyles[selectedModuleMeta.key].backgroundColor = c" />
                  </div>
                </el-form-item>
              </el-form>
            </div>
            <div v-else class="module-style-empty">点击右侧画布中的模块后，可单独设置该模块的字体色和模块底色。</div>
          </el-collapse-item>

          <!-- 文章列表配置 -->
          <el-collapse-item title="文章配置" name="article">
            <el-form label-width="80px" size="small">
              <el-form-item label="每页文章">
                <el-input-number v-model="layout.articles_per_page" :min="5" :max="30" />
              </el-form-item>
              <el-form-item label="排序方式">
                <el-radio-group v-model="layout.article_sort">
                  <el-radio value="latest">最新发布</el-radio>
                  <el-radio value="hot">最多阅读</el-radio>
                </el-radio-group>
              </el-form-item>
            </el-form>
          </el-collapse-item>
        </el-collapse>
      </div>

      <!-- 右侧：画布 -->
      <div class="editor-canvas">
        <div class="canvas-frame" :style="[canvasBgStyle, canvasThemeVars]">
          <!-- 模拟导航栏 -->
          <div class="canvas-nav" :style="{ borderBottomColor: layout.primary_color }">
            <span class="canvas-logo" :style="{ color: layout.primary_color }">← 首页</span>
            <span class="canvas-blog-name">{{ props.blog?.name || '我的博客' }}</span>
            <div class="canvas-search">搜索...</div>
          </div>

          <!-- 画布主体：主区域 + 侧边栏 -->
          <div class="canvas-body" :class="{ 'sidebar-left': sidebarPosition === 'left' }">
            <!-- 主内容区拖放区域 -->
            <div class="canvas-main">
              <div class="zone-label">主内容区</div>
              <draggable
                v-model="mainModules"
                :group="{ name: 'layout-modules' }"
                item-key="key"
                animation="300"
                ghost-class="drag-ghost"
                drag-class="drag-active"
                class="drop-zone"
                :class="{ 'zone-empty': mainModules.length === 0 }"
              >
                <template #item="{ element }">
                  <div class="canvas-module" :class="[{ selected: selectedModuleKey === element.key }, 'mod-' + element.key]" :style="getPreviewModuleStyle(element.key)" @click.stop="selectModule(element.key)">
                    <div class="module-handle">
                      <el-icon><Rank /></el-icon>
                      <span>{{ element.label }}</span>
                    </div>
                    <div class="module-preview">
                      <!-- 文章列表模块预览 -->
                      <template v-if="element.key === 'article_list'">
                        <div class="prev-post" v-for="i in 3" :key="i">
                          <div class="prev-post-cover"></div>
                          <div class="prev-post-body">
                            <div class="prev-post-title" :style="i === 1 ? { color: layout.primary_color } : {}">示例文章标题 {{ i }}</div>
                            <div class="prev-post-desc">这是文章摘要内容预览文本...</div>
                            <div class="prev-post-meta">分类 · 128阅读 · 2026-03-01</div>
                          </div>
                        </div>
                      </template>
                      <!-- 作者信息 -->
                      <template v-else-if="element.key === 'author_info'">
                        <div class="prev-author">
                          <div class="prev-avatar" :style="{ borderColor: layout.primary_color }"></div>
                          <div class="prev-name">博主名称</div>
                          <div class="prev-bio">个人简介信息...</div>
                        </div>
                      </template>
                      <!-- 标签云 -->
                      <template v-else-if="element.key === 'tag_cloud'">
                        <div class="prev-section-title">标签云</div>
                        <div class="prev-tags">
                          <span v-for="t in ['Vue3','CSS','Node','JS','MySQL']" :key="t" class="prev-tag" :style="{ borderColor: layout.primary_color, color: layout.primary_color }">{{ t }}</span>
                        </div>
                      </template>
                      <!-- 热门文章 -->
                      <template v-else-if="element.key === 'hot_articles'">
                        <div class="prev-section-title">热门文章</div>
                        <div v-for="j in 3" :key="j" class="prev-hot">
                          <span class="prev-hot-rank" :style="j <= 2 ? { background: layout.primary_color, color: '#fff' } : {}">{{ j }}</span>
                          <span>热门文章标题 {{ j }}</span>
                        </div>
                      </template>
                      <!-- 数据统计 -->
                      <template v-else-if="element.key === 'stats'">
                        <div class="prev-section-title">博客数据</div>
                        <div class="prev-stats">
                          <div><span class="prev-stat-num" :style="{ color: layout.primary_color }">24</span><span>文章</span></div>
                          <div><span class="prev-stat-num" :style="{ color: layout.primary_color }">3.2k</span><span>阅读</span></div>
                        </div>
                      </template>
                      <!-- 词云图 -->
                      <template v-else-if="element.key === 'word_cloud'">
                        <div class="prev-section-title">词云图</div>
                        <div class="prev-wordcloud">词云可视化区域</div>
                      </template>
                    </div>
                  </div>
                </template>
              </draggable>
            </div>

            <!-- 侧边栏拖放区域 -->
            <div class="canvas-sidebar">
              <div class="zone-label">侧边栏</div>
              <draggable
                v-model="sidebarModules"
                :group="{ name: 'layout-modules' }"
                item-key="key"
                animation="300"
                ghost-class="drag-ghost"
                drag-class="drag-active"
                class="drop-zone"
                :class="{ 'zone-empty': sidebarModules.length === 0 }"
              >
                <template #item="{ element }">
                  <div class="canvas-module sidebar-module" :class="[{ selected: selectedModuleKey === element.key }, 'mod-' + element.key]" :style="getPreviewModuleStyle(element.key)" @click.stop="selectModule(element.key)">
                    <div class="module-handle">
                      <el-icon><Rank /></el-icon>
                      <span>{{ element.label }}</span>
                    </div>
                    <div class="module-preview">
                      <!-- 文章列表（侧边栏紧凑版） -->
                      <template v-if="element.key === 'article_list'">
                        <div v-for="i in 3" :key="i" class="prev-compact-post">
                          <span class="prev-dot" :style="{ background: layout.primary_color }"></span>
                          <span>文章标题 {{ i }}</span>
                        </div>
                      </template>
                      <!-- 作者信息 -->
                      <template v-else-if="element.key === 'author_info'">
                        <div class="prev-author">
                          <div class="prev-avatar" :style="{ borderColor: layout.primary_color }"></div>
                          <div class="prev-name">博主名称</div>
                          <div class="prev-bio">个人简介...</div>
                        </div>
                      </template>
                      <!-- 标签云 -->
                      <template v-else-if="element.key === 'tag_cloud'">
                        <div class="prev-section-title">标签云</div>
                        <div class="prev-tags">
                          <span v-for="t in ['Vue3','CSS','JS']" :key="t" class="prev-tag" :style="{ borderColor: layout.primary_color, color: layout.primary_color }">{{ t }}</span>
                        </div>
                      </template>
                      <!-- 热门文章 -->
                      <template v-else-if="element.key === 'hot_articles'">
                        <div class="prev-section-title">热门文章</div>
                        <div v-for="j in 3" :key="j" class="prev-hot">
                          <span class="prev-hot-rank" :style="j <= 2 ? { background: layout.primary_color, color: '#fff' } : {}">{{ j }}</span>
                          <span>热门文章 {{ j }}</span>
                        </div>
                      </template>
                      <!-- 数据统计 -->
                      <template v-else-if="element.key === 'stats'">
                        <div class="prev-section-title">博客数据</div>
                        <div class="prev-stats">
                          <div><span class="prev-stat-num" :style="{ color: layout.primary_color }">24</span><span>文章</span></div>
                          <div><span class="prev-stat-num" :style="{ color: layout.primary_color }">3.2k</span><span>阅读</span></div>
                        </div>
                      </template>
                      <!-- 词云图 -->
                      <template v-else-if="element.key === 'word_cloud'">
                        <div class="prev-section-title">词云图</div>
                        <div class="prev-wordcloud">词云可视化</div>
                      </template>
                    </div>
                  </div>
                </template>
              </draggable>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
  <div v-else style="text-align: center; color: #999; padding: 60px;">请先创建博客</div>

  <!-- AI 助手对话框 -->
  <el-dialog v-model="showAIDialog" title="🤖 AI 布局助手" width="600px" :close-on-click-modal="false">
    <div class="ai-assistant">
      <div class="ai-intro">
        <p>🎨 描述你想要的博客风格，AI 将为你推荐合适的配色和布局方案！</p>
      </div>
      
      <el-input
        v-model="aiInput"
        type="textarea"
        :rows="3"
        placeholder="例如：我想要制作一个温馨的旅游博客 / 专业的技术分享网站 / 简约文艺的个人日记"
        maxlength="200"
        show-word-limit
      />
      
      <div class="ai-actions">
        <el-button type="primary" @click="generateSuggestion" :loading="aiLoading" :icon="MagicStick">
          生成设计方案
        </el-button>
        <el-button @click="generateBackground" :loading="bgLoading" :icon="Picture">
          生成背景图
        </el-button>
      </div>

      <!-- AI 返回结果 -->
      <div v-if="aiResult" class="ai-result">
        <div class="ai-result-header">
          <span>💡 AI 建议</span>
          <el-tag type="success" size="small">{{ aiResult.reason }}</el-tag>
        </div>
        
        <div class="ai-result-content">
          <div class="module-suggestion">
            <div class="module-suggestion-title">📦 推荐模块</div>
            <div class="module-suggestion-content">
              <div class="module-zone">
                <span class="zone-name">主区域</span>
                <el-tag v-for="m in aiResult.mainModules" :key="m" size="small" type="primary">
                  {{ getModuleLabel(m) }}
                </el-tag>
              </div>
              <div class="module-zone">
                <span class="zone-name">侧边栏</span>
                <el-tag v-for="m in aiResult.sidebarModules" :key="m" size="small">
                  {{ getModuleLabel(m) }}
                </el-tag>
              </div>
            </div>
          </div>

          <div class="ai-suggestion-panel">
            <div class="color-suggestion">
              <div class="color-item">
                <span class="color-label">主题色</span>
                <span class="color-swatch" :style="{ background: aiResult.primary_color }"></span>
              </div>
              <div class="color-item">
                <span class="color-label">字体色</span>
                <span class="color-swatch" :style="{ background: aiResult.font_color }"></span>
              </div>
              <div class="color-item">
                <span class="color-label">底色</span>
                <span class="color-swatch" :style="{ background: aiResult.background_color }"></span>
              </div>
              <div class="color-item">
                <span class="color-label">侧边栏</span>
                <el-tag :type="aiResult.sidebarPosition === 'left' ? 'warning' : 'primary'" size="small">
                  {{ aiResult.sidebarPosition === 'left' ? '居左' : '居右' }}
                </el-tag>
              </div>
            </div>
          </div>
        </div>

        <div class="ai-result-actions">
          <el-button type="primary" @click="applyAISuggestion" :icon="Check">
            一键应用到画布
          </el-button>
        </div>
      </div>

      <!-- 背景图预览 -->
      <div v-if="generatedBgUrl" class="ai-bg-result">
        <div class="ai-result-header">
          <span>🖼️ 生成的背景图</span>
        </div>
        <div class="bg-preview-container">
          <img :src="generatedBgUrl" alt="生成的背景图" />
        </div>
        <div class="ai-result-actions">
          <el-button type="primary" @click="applyBackgroundImage" :icon="Check">
            应用为背景图
          </el-button>
        </div>
      </div>
    </div>
  </el-dialog>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { blogApi, uploadApi, aiApi } from '../../api'
import { ElMessage } from 'element-plus'
import { Rank, Upload, Check, Document, User, CollectionTag, Histogram, DataAnalysis, PictureRounded, MagicStick, Picture } from '@element-plus/icons-vue'
import draggable from 'vuedraggable'

const props = defineProps({ blog: Object })
const emit = defineEmits(['reloadBlog'])
const layout = ref(null)
const saving = ref(false)
const sidebarPosition = ref('right')
const panelSections = ref(['modules', 'style', 'moduleStyle', 'article'])

// AI 助手相关
const showAIDialog = ref(false)
const aiInput = ref('')
const aiLoading = ref(false)
const bgLoading = ref(false)
const aiResult = ref(null)
const generatedBgUrl = ref('')

const DEFAULT_FONT_COLOR = '#0f172a'
const DEFAULT_BACKGROUND_COLOR = '#ffffff'
const presetColors = ['#409EFF', '#67C23A', '#E6A23C', '#F56C6C', '#909399', '#7C3AED', '#EC4899', '#0EA5E9']
const fontPresetColors = ['#0f172a', '#1f2937', '#334155', '#475569', '#7c3aed', '#be185d']
const surfacePresetColors = ['#ffffff', '#f8fafc', '#fef3c7', '#fee2e2', '#ede9fe', '#dbeafe']

// 模块图标映射
const moduleIcons = {
  article_list: Document,
  author_info: User,
  tag_cloud: CollectionTag,
  hot_articles: Histogram,
  stats: DataAnalysis,
  word_cloud: PictureRounded
}

// 所有模块定义
const allModules = [
  { key: 'article_list', label: '文章列表', field: 'show_article_list' },
  { key: 'author_info', label: '作者信息', field: 'show_author_info' },
  { key: 'tag_cloud', label: '标签云', field: 'show_tag_cloud' },
  { key: 'hot_articles', label: '热门文章', field: 'show_hot_articles' },
  { key: 'stats', label: '数据统计', field: 'show_stats' },
  { key: 'word_cloud', label: '词云图', field: 'show_word_cloud' }
]

const mainModules = ref([])
const sidebarModules = ref([])
const selectedModuleKey = ref('')
const moduleStyles = ref({})

const hexToRgba = (hex, alpha) => {
  if (!hex || typeof hex !== 'string') return `rgba(255, 255, 255, ${alpha})`
  const normalized = hex.replace('#', '')
  const fullHex = normalized.length === 3 ? normalized.split('').map((char) => char + char).join('') : normalized
  if (!/^[0-9a-fA-F]{6}$/.test(fullHex)) return `rgba(255, 255, 255, ${alpha})`
  const numeric = Number.parseInt(fullHex, 16)
  const red = (numeric >> 16) & 255
  const green = (numeric >> 8) & 255
  const blue = numeric & 255
  return `rgba(${red}, ${green}, ${blue}, ${alpha})`
}

const getDefaultModuleStyle = () => ({
  fontColor: layout.value?.font_color || DEFAULT_FONT_COLOR,
  backgroundColor: layout.value?.background_color || DEFAULT_BACKGROUND_COLOR
})

const normalizeModuleStyle = (style = {}) => ({
  ...getDefaultModuleStyle(),
  ...style
})

const selectedModuleMeta = computed(() => allModules.find((module) => module.key === selectedModuleKey.value) || null)

const getModuleStyle = (key) => normalizeModuleStyle(moduleStyles.value[key])

const ensureModuleStyle = (key) => {
  if (!key) return null
  if (!moduleStyles.value[key]) {
    moduleStyles.value = {
      ...moduleStyles.value,
      [key]: getDefaultModuleStyle()
    }
  } else {
    moduleStyles.value = {
      ...moduleStyles.value,
      [key]: normalizeModuleStyle(moduleStyles.value[key])
    }
  }
  return moduleStyles.value[key]
}

const selectModule = (key) => {
  selectedModuleKey.value = key
  ensureModuleStyle(key)
}

const resolveLayoutTheme = (order) => {
  if (order && typeof order === 'object' && !Array.isArray(order) && order.theme) {
    return {
      fontColor: order.theme.fontColor || DEFAULT_FONT_COLOR,
      backgroundColor: order.theme.backgroundColor || DEFAULT_BACKGROUND_COLOR
    }
  }
  return {
    fontColor: DEFAULT_FONT_COLOR,
    backgroundColor: DEFAULT_BACKGROUND_COLOR
  }
}

const resolveModuleStyles = (order) => {
  const storedStyles = order && typeof order === 'object' && !Array.isArray(order) ? order.moduleStyles || {} : {}
  return Object.fromEntries(
    Object.entries(storedStyles).map(([key, value]) => [key, normalizeModuleStyle(value)])
  )
}

// 模块面板：显示所有模块及其当前是否在画布上
const modulePalette = computed(() => {
  const activeKeys = new Set([
    ...mainModules.value.map(m => m.key),
    ...sidebarModules.value.map(m => m.key)
  ])
  return allModules.map(m => ({ ...m, active: activeKeys.has(m.key) }))
})

// 开关模块
const toggleModule = (key, active) => {
  if (active) {
    const mod = allModules.find(m => m.key === key)
    if (mod) {
      // 文章列表默认加到主区域，其他加到侧边栏
      if (key === 'article_list') {
        mainModules.value.push({ ...mod })
      } else {
        sidebarModules.value.push({ ...mod })
      }
      selectModule(key)
    }
  } else {
    mainModules.value = mainModules.value.filter(m => m.key !== key)
    sidebarModules.value = sidebarModules.value.filter(m => m.key !== key)
    if (selectedModuleKey.value === key) {
      selectedModuleKey.value = mainModules.value[0]?.key || sidebarModules.value[0]?.key || ''
      if (selectedModuleKey.value) ensureModuleStyle(selectedModuleKey.value)
    }
  }
}

// 画布背景样式
const canvasBgStyle = computed(() => {
  const styles = {
    backgroundColor: layout.value?.background_color || DEFAULT_BACKGROUND_COLOR,
    color: layout.value?.font_color || DEFAULT_FONT_COLOR
  }
  if (layout.value?.background_image) {
    styles.backgroundImage = `linear-gradient(180deg, ${hexToRgba(layout.value?.background_color || DEFAULT_BACKGROUND_COLOR, 0.6)}, ${hexToRgba(layout.value?.background_color || DEFAULT_BACKGROUND_COLOR, 0.84)}), url(${layout.value.background_image})`
    styles.backgroundSize = 'cover'
    styles.backgroundPosition = 'center'
  }
  return styles
})

const canvasThemeVars = computed(() => ({
  '--preview-text-color': layout.value?.font_color || DEFAULT_FONT_COLOR,
  '--preview-text-muted': hexToRgba(layout.value?.font_color || DEFAULT_FONT_COLOR, 0.68),
  '--preview-text-soft': hexToRgba(layout.value?.font_color || DEFAULT_FONT_COLOR, 0.46),
  '--preview-surface': hexToRgba(layout.value?.background_color || DEFAULT_BACKGROUND_COLOR, 0.92),
  '--preview-surface-strong': hexToRgba(layout.value?.background_color || DEFAULT_BACKGROUND_COLOR, 0.97),
  '--preview-surface-soft': hexToRgba(layout.value?.background_color || DEFAULT_BACKGROUND_COLOR, 0.8),
  '--preview-border': hexToRgba(layout.value?.font_color || DEFAULT_FONT_COLOR, 0.12)
}))

const getPreviewModuleStyle = (key) => {
  const moduleStyle = getModuleStyle(key)
  return {
    '--module-preview-text': moduleStyle.fontColor,
    '--module-preview-text-muted': hexToRgba(moduleStyle.fontColor, 0.72),
    '--module-preview-text-soft': hexToRgba(moduleStyle.fontColor, 0.48),
    '--module-preview-bg': hexToRgba(moduleStyle.backgroundColor, 0.96),
    '--module-preview-bg-soft': hexToRgba(moduleStyle.backgroundColor, 0.84),
    '--module-preview-border': hexToRgba(moduleStyle.fontColor, 0.12)
  }
}

// 从数据库加载配置，兼容新旧格式
const initFromLayout = () => {
  if (!layout.value) return
  let order = layout.value.module_order
  if (typeof order === 'string') {
    try { order = JSON.parse(order) } catch { order = null }
  }
  const theme = resolveLayoutTheme(order)
  layout.value.font_color = layout.value.font_color || theme.fontColor
  layout.value.background_color = layout.value.background_color || theme.backgroundColor
  moduleStyles.value = resolveModuleStyles(order)

  // 新格式: { main: [...], sidebar: [...], sidebarPosition }
  if (order && typeof order === 'object' && !Array.isArray(order) && order.main) {
    sidebarPosition.value = order.sidebarPosition || 'right'
    mainModules.value = (order.main || []).map(key => allModules.find(m => m.key === key)).filter(Boolean).map(m => ({ ...m }))
    sidebarModules.value = (order.sidebar || []).map(key => allModules.find(m => m.key === key)).filter(Boolean).map(m => ({ ...m }))
  }
  // 旧格式: flat array 或 null
  else {
    mainModules.value = [{ ...allModules.find(m => m.key === 'article_list') }]
    const oldOrder = (Array.isArray(order) && order.length > 0)
      ? order
      : ['author_info', 'tag_cloud', 'hot_articles', 'stats', 'word_cloud']
    sidebarModules.value = oldOrder
      .map(key => allModules.find(m => m.key === key))
      .filter(m => m && layout.value[m.field])
      .map(m => ({ ...m }))
    sidebarPosition.value = 'right'
  }

  const firstModule = mainModules.value[0]?.key || sidebarModules.value[0]?.key || ''
  selectedModuleKey.value = firstModule
  if (firstModule) ensureModuleStyle(firstModule)
}

const load = async () => {
  if (!props.blog) return
  const res = await blogApi.getLayout(props.blog.id)
  layout.value = res.data
  if (typeof layout.value.module_order === 'string') {
    try { layout.value.module_order = JSON.parse(layout.value.module_order) } catch { layout.value.module_order = null }
  }
  initFromLayout()
}

const handleUploadBg = async (file) => {
  try {
    const res = await uploadApi.upload(file)
    layout.value.background_image = res.data.url
    ElMessage.success('上传成功')
  } catch (e) {}
  return false
}

const handleSave = async () => {
  saving.value = true
  try {
    // 同步 show_* 字段
    const activeKeys = new Set([
      ...mainModules.value.map(m => m.key),
      ...sidebarModules.value.map(m => m.key)
    ])
    for (const mod of allModules) {
      layout.value[mod.field] = activeKeys.has(mod.key) ? 1 : 0
    }
    // 构建新格式 module_order
    layout.value.module_order = {
      main: mainModules.value.map(m => m.key),
      sidebar: sidebarModules.value.map(m => m.key),
      sidebarPosition: sidebarPosition.value,
      theme: {
        fontColor: layout.value.font_color || DEFAULT_FONT_COLOR,
        backgroundColor: layout.value.background_color || DEFAULT_BACKGROUND_COLOR
      },
      moduleStyles: moduleStyles.value
    }
    await blogApi.updateLayout(props.blog.id, layout.value)
    ElMessage.success('布局配置保存成功')
  } catch (e) {} finally { saving.value = false }
}

onMounted(load)

// ========== AI 助手功能 ==========

// 获取模块中文标签
const getModuleLabel = (key) => {
  const module = allModules.find(m => m.key === key)
  return module ? module.label : key
}

// 生成布局建议（调用真实豆包 AI）
const generateSuggestion = async () => {
  if (!aiInput.value.trim()) {
    ElMessage.warning('请先描述你想要的博客风格')
    return
  }
  
  aiLoading.value = true
  aiResult.value = null
  
  try {
    const res = await aiApi.getLayoutSuggestion({ userInput: aiInput.value })
    aiResult.value = res.data
    
    ElMessage.success('设计方案已生成！')
  } catch (error) {
    ElMessage.error('AI 服务暂时不可用，请检查后端配置或稍后重试')
  } finally {
    aiLoading.value = false
  }
}

// 生成背景图（调用真实 AI 绘图）
const generateBackground = async () => {
  if (!aiInput.value.trim()) {
    ElMessage.warning('请先描述你想要的博客风格')
    return
  }
  
  bgLoading.value = true
  generatedBgUrl.value = ''
  
  try {
    const res = await aiApi.generateBackgroundImage({ userInput: aiInput.value })
    generatedBgUrl.value = res.data.url
    
    ElMessage.success('背景图已生成！')
  } catch (error) {
    ElMessage.error('图片生成服务暂时不可用，请检查后端配置或稍后重试')
  } finally {
    bgLoading.value = false
  }
}

// 应用 AI 建议到画布
const applyAISuggestion = () => {
  if (!aiResult.value) return
  
  // 应用颜色
  layout.value.primary_color = aiResult.value.primary_color
  layout.value.font_color = aiResult.value.font_color
  layout.value.background_color = aiResult.value.background_color
  
  // 应用侧边栏位置
  sidebarPosition.value = aiResult.value.sidebarPosition
  
  // 应用模块顺序
  mainModules.value = aiResult.value.mainModules
    .map(key => allModules.find(m => m.key === key))
    .filter(Boolean)
    .map(m => ({ ...m }))
  
  sidebarModules.value = aiResult.value.sidebarModules
    .map(key => allModules.find(m => m.key === key))
    .filter(Boolean)
    .map(m => ({ ...m }))
  
  // 应用模块样式（如果 AI 返回了的话）
  const aiModuleStyles = aiResult.value.moduleStyles || {}
  moduleStyles.value = {}
  
  // 遍历所有模块应用自定义样式
  Object.keys(aiModuleStyles).forEach(moduleKey => {
    if (aiModuleStyles[moduleKey]) {
      moduleStyles.value[moduleKey] = {
        fontColor: aiModuleStyles[moduleKey].fontColor || layout.value.font_color,
        backgroundColor: aiModuleStyles[moduleKey].backgroundColor || layout.value.background_color
      }
    }
  })
  
  ElMessage.success('AI 配置已应用，请点击"保存配置"生效！')
  showAIDialog.value = false
}

// 应用背景图
const applyBackgroundImage = () => {
  if (!generatedBgUrl.value) return
  
  layout.value.background_image = generatedBgUrl.value
  
  ElMessage.success('背景图已应用，请点击"保存配置"生效！')
  showAIDialog.value = false
}
</script>

<style scoped>
/* ========== 整体布局 ========== */
.layout-editor { display: flex; flex-direction: column; height: calc(100vh - 120px); }

.editor-toolbar {
  display: flex; justify-content: space-between; align-items: center;
  padding: 12px 20px; background: #fff; border-bottom: 1px solid #ebeef5;
  flex-shrink: 0;
}
.toolbar-left { display: flex; align-items: center; gap: 12px; }
.toolbar-title { font-size: 16px; font-weight: bold; }
.toolbar-right { display: flex; align-items: center; gap: 12px; }

.editor-body { display: flex; flex: 1; min-height: 0; overflow: hidden; }

/* ========== 左侧面板 ========== */
.editor-panel {
  width: 280px; flex-shrink: 0; overflow-y: auto;
  border-right: 1px solid #ebeef5; background: #fff;
}
.editor-panel :deep(.el-collapse-item__header) { padding: 0 16px; font-weight: bold; font-size: 13px; }
.editor-panel :deep(.el-collapse-item__content) { padding: 0 16px 12px; }

/* 模块开关列表 */
.module-toggle-list { display: flex; flex-direction: column; gap: 6px; }
.module-toggle-item {
  display: flex; align-items: center; gap: 10px;
  padding: 8px 12px; border-radius: 8px; background: #f5f7fa;
  border: 1px solid #ebeef5; transition: all 0.2s; font-size: 13px;
}
.module-toggle-item.active { background: #ecf5ff; border-color: #b3d8ff; }
.module-icon { font-size: 16px; color: #909399; }
.module-label { flex: 1; }

/* 颜色选择 */
.color-picker-row { display: flex; align-items: center; gap: 8px; }
.color-value { font-size: 12px; color: #666; font-family: monospace; }
.preset-colors { display: flex; gap: 6px; margin-top: 8px; }
.preset-dot {
  width: 20px; height: 20px; border-radius: 50%; cursor: pointer;
  border: 2px solid transparent; transition: all 0.2s;
}
.preset-dot:hover { transform: scale(1.2); }
.preset-dot.active { border-color: #303133; box-shadow: 0 0 0 2px rgba(0,0,0,0.1); }
.bg-preview img { max-width: 100%; max-height: 100px; border-radius: 6px; margin-bottom: 4px; display: block; }
.selected-module-tip {
  margin-bottom: 10px;
  padding: 8px 10px;
  border-radius: 8px;
  background: #f5f7fa;
  color: #606266;
  font-size: 12px;
}
.module-style-empty {
  padding: 10px 0 4px;
  color: #909399;
  font-size: 12px;
  line-height: 1.6;
}

/* ========== 右侧画布 ========== */
.editor-canvas {
  flex: 1; min-width: 0; overflow: auto; padding: 20px;
  background: #f0f2f5;
}
.canvas-frame {
  max-width: 900px; margin: 0 auto; background: var(--preview-surface-strong);
  border-radius: 12px; overflow: hidden; box-shadow: 0 4px 24px rgba(0,0,0,0.08);
  border: 1px solid var(--preview-border); min-height: 600px;
}

/* 模拟导航 */
.canvas-nav {
  background: var(--preview-surface-strong); padding: 12px 20px;
  display: flex; align-items: center; gap: 14px;
  border-bottom: 2px solid #409eff; font-size: 13px; color: var(--preview-text-color);
}
.canvas-logo { font-weight: bold; cursor: default; }
.canvas-blog-name { font-weight: bold; font-size: 15px; color: var(--preview-text-color); }
.canvas-search {
  margin-left: auto; background: var(--preview-surface-soft); border: 1px solid var(--preview-border);
  border-radius: 4px; padding: 4px 12px; font-size: 12px; color: var(--preview-text-soft); width: 120px;
}

/* 画布主体 */
.canvas-body { display: flex; gap: 16px; padding: 16px; }
.canvas-body.sidebar-left { flex-direction: row-reverse; }
.canvas-main { flex: 1; min-width: 0; }
.canvas-sidebar { width: 220px; flex-shrink: 0; }

/* 区域标签 */
.zone-label {
  font-size: 11px; color: var(--preview-text-muted); font-weight: bold;
  margin-bottom: 8px; text-transform: uppercase; letter-spacing: 1px;
}

/* ========== 拖放区域 ========== */
.drop-zone {
  min-height: 120px; border: 2px dashed transparent;
  border-radius: 10px; padding: 4px; transition: all 0.3s;
}
.drop-zone.zone-empty {
  border-color: var(--preview-border); background: var(--preview-surface-soft);
  display: flex; align-items: center; justify-content: center;
}
.drop-zone.zone-empty::after {
  content: '拖拽模块到此区域';
  color: var(--preview-text-soft); font-size: 13px;
}

/* 拖拽状态 */
.drag-ghost { opacity: 0.4; border: 2px dashed #409eff !important; border-radius: 8px; }
.drag-active { opacity: 0.9; box-shadow: 0 8px 24px rgba(0,0,0,0.15); transform: rotate(1deg); }

/* ========== 模块卡片 ========== */
.canvas-module {
  background: linear-gradient(180deg, var(--module-preview-bg), var(--module-preview-bg-soft)); border-radius: 8px;
  margin-bottom: 8px; border: 1px solid var(--module-preview-border);
  overflow: hidden; cursor: grab; transition: all 0.2s;
  color: var(--module-preview-text);
}
.canvas-module:hover { box-shadow: 0 2px 12px rgba(0,0,0,0.1); border-color: #409eff; }
.canvas-module:active { cursor: grabbing; }
.canvas-module.selected {
  border-color: #7c3aed;
  box-shadow: 0 0 0 2px rgba(124, 58, 237, 0.16), 0 8px 20px rgba(15, 23, 42, 0.08);
}

.module-handle {
  background: var(--module-preview-bg-soft); padding: 6px 10px;
  display: flex; align-items: center; gap: 6px;
  font-size: 11px; color: var(--module-preview-text-muted); border-bottom: 1px solid var(--module-preview-border);
  user-select: none;
}
.module-preview { padding: 10px; }

/* ========== 模块预览样式 ========== */

/* 文章列表预览 */
.prev-post {
  display: flex; gap: 8px; padding: 6px 0;
  border-bottom: 1px solid var(--preview-border);
}
.prev-post:last-child { border-bottom: none; }
.prev-post-cover { width: 50px; height: 35px; background: var(--module-preview-bg-soft); border-radius: 4px; flex-shrink: 0; }
.prev-post-body { flex: 1; min-width: 0; }
.prev-post-title { font-size: 11px; font-weight: bold; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.prev-post-desc { font-size: 9px; color: var(--module-preview-text-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-top: 1px; }
.prev-post-meta { font-size: 8px; color: var(--module-preview-text-soft); margin-top: 1px; }

/* 紧凑文章列表（侧边栏版） */
.prev-compact-post { display: flex; align-items: center; gap: 6px; padding: 3px 0; font-size: 10px; }
.prev-dot { width: 6px; height: 6px; border-radius: 50%; flex-shrink: 0; }

/* 作者信息预览 */
.prev-author { text-align: center; padding: 4px 0; }
.prev-avatar {
  width: 32px; height: 32px; border-radius: 50%; background: var(--module-preview-bg-soft);
  margin: 0 auto 4px; border: 2px solid #409eff;
}
.prev-name { font-size: 11px; font-weight: bold; }
.prev-bio { font-size: 9px; color: var(--module-preview-text-muted); }

/* 标签云预览 */
.prev-tags { display: flex; flex-wrap: wrap; gap: 4px; }
.prev-tag { font-size: 9px; padding: 1px 5px; border: 1px solid; border-radius: 3px; }

/* 热门文章预览 */
.prev-hot { display: flex; align-items: center; gap: 6px; padding: 3px 0; font-size: 10px; }
.prev-hot-rank {
  width: 16px; height: 16px; border-radius: 3px; background: var(--module-preview-bg-soft); color: var(--module-preview-text-muted);
  display: flex; align-items: center; justify-content: center;
  font-size: 9px; font-weight: bold; flex-shrink: 0;
}

/* 数据统计预览 */
.prev-stats { display: flex; gap: 12px; text-align: center; }
.prev-stats > div { flex: 1; }
.prev-stat-num { display: block; font-size: 14px; font-weight: bold; }
.prev-stats span:last-child { font-size: 9px; color: var(--module-preview-text-muted); }
.prev-section-title { font-weight: bold; font-size: 10px; margin-bottom: 6px; padding-bottom: 3px; border-bottom: 1px solid var(--module-preview-border); color: var(--module-preview-text); }

/* 词云预览 */
.prev-wordcloud {
  height: 50px; background: var(--module-preview-bg-soft); border-radius: 4px;
  display: flex; align-items: center; justify-content: center;
  color: var(--module-preview-text-soft); font-size: 10px;
}

/* ========== 响应式 ========== */
@media (max-width: 900px) {
  .editor-body { flex-direction: column; }
  .editor-panel { width: 100%; border-right: none; border-bottom: 1px solid #ebeef5; max-height: 300px; }
  .canvas-sidebar { width: 160px; }
}

/* ========== AI 助手样式 ========== */
.ai-assistant {
  padding: 8px 0;
}

.ai-intro {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: #fff;
  padding: 12px 16px;
  border-radius: 8px;
  margin-bottom: 16px;
}

.ai-intro p {
  margin: 0;
  font-size: 14px;
  line-height: 1.6;
}

.ai-actions {
  margin-top: 16px;
  display: flex;
  gap: 12px;
}

.ai-result {
  margin-top: 20px;
  padding: 16px;
  background: #f8fafc;
  border-radius: 8px;
  border: 1px solid #e2e8f0;
}

.ai-result-header {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  margin-bottom: 14px;
  font-weight: bold;
  font-size: 14px;
}

.ai-result-header span:first-child {
  flex-shrink: 0;
  padding-top: 4px;
}

.ai-result-header .el-tag {
  flex: 1;
  white-space: normal;
  word-break: break-word;
  line-height: 1.5;
  height: auto;
  padding: 6px 10px;
}

.ai-result-content {
  display: flex;
  gap: 16px;
  margin-bottom: 16px;
}

.module-suggestion {
  flex: 1;
  background: #fff;
  padding: 12px;
  border-radius: 6px;
  border: 1px solid #e2e8f0;
}

.module-suggestion-title {
  font-size: 12px;
  color: #64748b;
  margin-bottom: 10px;
}

.module-suggestion-content {
  display: flex;
  gap: 16px;
}

.module-zone {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.zone-name {
  font-size: 11px;
  color: #94a3b8;
}

.module-suggestion .el-tag {
  margin-right: 0;
}

.ai-suggestion-panel {
  width: 140px;
  flex-shrink: 0;
  background: #fff;
  padding: 12px;
  border-radius: 6px;
  border: 1px solid #e2e8f0;
}

.color-suggestion {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.color-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.color-label {
  font-size: 12px;
  color: #64748b;
}

.color-swatch {
  width: 28px;
  height: 28px;
  border-radius: 6px;
  border: 1px solid rgba(0,0,0,0.1);
  flex-shrink: 0;
}

.ai-result-actions {
  text-align: center;
  padding-top: 16px;
  border-top: 1px dashed #e2e8f0;
}

.ai-bg-result {
  margin-top: 20px;
  padding: 16px;
  background: #f8fafc;
  border-radius: 8px;
  border: 1px solid #e2e8f0;
}

.bg-preview-container {
  margin: 12px 0;
  border-radius: 8px;
  overflow: hidden;
  max-height: 200px;
}

.bg-preview-container img {
  width: 100%;
  height: 200px;
  object-fit: cover;
  display: block;
}
</style>
