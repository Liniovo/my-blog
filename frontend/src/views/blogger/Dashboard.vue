<template>
  <div class="dashboard-page">
    <el-empty v-if="!blog" description="您还没有创建博客" class="create-empty">
      <template #description>
        <div class="empty-copy">
          <h3>先创建一个博客空间</h3>
          <p>创建后即可开始写文章、配置主题和查看数据概览。</p>
        </div>
      </template>
      <el-button type="primary" @click="createDialogVisible = true">创建博客</el-button>
    </el-empty>

    <template v-else>
      <section class="hero-card glass-card">
        <div>
          <span class="section-kicker">创作者数据看板</span>
          <h2>{{ blog.name }}</h2>
          <p>在同一视图查看创作数据与互动表现</p>
        </div>
        <div class="hero-note">
          <strong>{{ stats.totalViews }}</strong>
          <span>累计阅读</span>
        </div>
      </section>

      <section class="metric-grid">
        <article v-for="item in statCards" :key="item.label" class="metric-card">
          <span class="metric-label">{{ item.label }}</span>
          <strong class="metric-value">{{ item.value }}</strong>
          <span class="metric-desc">{{ item.description }}</span>
        </article>
      </section>

      <section class="analytics-grid">
        <section class="panel-card glass-card">
          <div class="panel-head">
            <div>
              <h3>分类文章分布</h3>
              <p>查看各分类下的文章数量分布</p>
            </div>
          </div>
          <div ref="categoryChartEl" class="chart-box compact"></div>
        </section>

        <section class="panel-card glass-card">
          <div class="panel-head">
            <div>
              <h3>标签使用统计</h3>
              <p>展示文章标签的使用频次和重点主题。</p>
            </div>
          </div>
          <div ref="tagChartEl" class="chart-box compact"></div>
        </section>

        <section class="panel-card glass-card highlight-panel">
          <div class="panel-head">
            <div>
              <h3>互动表现雷达图</h3>
              <p>展示阅读、评论、点赞、收藏和草稿的整体数据分布</p>
            </div>
          </div>
          <div ref="interactionChartEl" class="chart-box compact"></div>
        </section>
      </section>

      <section class="panel-card glass-card">
        <div class="panel-head">
          <div>
            <h3>热门文章 TOP5</h3>
            <p>最受欢迎的内容会直接影响读者对博客首页的观感和停留时长。</p>
          </div>
        </div>
        <el-table :data="stats.topPosts || []" stripe>
          <el-table-column type="index" label="#" width="56" />
          <el-table-column prop="title" label="标题" min-width="260" show-overflow-tooltip />
          <el-table-column prop="view_count" label="阅读" width="90" />
          <el-table-column prop="like_count" label="点赞" width="90" />
          <el-table-column prop="favorite_count" label="收藏" width="90" />
          <el-table-column prop="comment_count" label="评论" width="90" />
        </el-table>
      </section>
    </template>

    <el-dialog v-model="createDialogVisible" title="创建博客" width="500px">
      <el-form :model="createForm" label-width="80px">
        <el-form-item label="博客名称" required>
          <el-input v-model="createForm.name" placeholder="给您的博客起个名字" />
        </el-form-item>
        <el-form-item label="博客简介">
          <el-input v-model="createForm.description" type="textarea" :rows="3" placeholder="博客简介" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="createDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleCreateBlog" :loading="creating">创建</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import * as echarts from 'echarts'
import { ElMessage } from 'element-plus'
import { blogApi, postApi } from '../../api'

const props = defineProps({ blog: Object })
const emit = defineEmits(['reload-blog'])

const stats = ref({
  postCount: 0,
  totalViews: 0,
  totalComments: 0,
  totalLikes: 0,
  totalFavorites: 0,
  draftCount: 0,
  topPosts: [],
  categoryStats: [],
  tagStats: []
})

const createDialogVisible = ref(false)
const createForm = ref({ name: '', description: '' })
const creating = ref(false)

const categoryChartEl = ref(null)
const tagChartEl = ref(null)
const interactionChartEl = ref(null)
let charts = []

const statCards = computed(() => [
  { label: '文章数', value: stats.value.postCount, description: '已发布的内容数量' },
  { label: '总评论数', value: stats.value.totalComments, description: '读者在博客下的互动总量' },
  { label: '总点赞数', value: stats.value.totalLikes, description: '读者点赞的数量统计' },
  { label: '总收藏数', value: stats.value.totalFavorites, description: '读者收藏的文章数量' },
  { label: '草稿箱', value: stats.value.draftCount, description: '还未公开的待发布内容' },
  { label: '标签量', value: (stats.value.tagStats || []).filter((item) => item.count > 0).length, description: '当前被实际使用的标签数量' }
])

const disposeCharts = () => {
  charts.forEach((chart) => chart.dispose())
  charts = []
}

const handleResize = () => {
  charts.forEach((chart) => chart.resize())
}

const initCharts = () => {
  nextTick(() => {
    disposeCharts()

    if (categoryChartEl.value) {
      const instance = echarts.init(categoryChartEl.value)
      const categoryData = (stats.value.categoryStats || [])
        .filter((item) => item.count > 0)
        .map((item, index) => ({
          name: item.name,
          value: item.count,
          itemStyle: {
            color: ['#4f46e5', '#8b5cf6', '#ec4899', '#f97316', '#14b8a6', '#06b6d4'][index % 6]
          }
        }))
      instance.setOption({
        tooltip: { trigger: 'item', formatter: '{b}: {c}篇 ({d}%)' },
        legend: { bottom: 0, type: 'scroll', textStyle: { color: '#64748b' } },
        series: [{
          type: 'pie',
          radius: ['38%', '68%'],
          center: ['50%', '42%'],
          label: { formatter: '{b}\n{c}篇', color: '#334155' },
          data: categoryData
        }]
      })
      charts.push(instance)
    }

    if (tagChartEl.value) {
      const instance = echarts.init(tagChartEl.value)
      const tagData = (stats.value.tagStats || []).filter((item) => item.count > 0).slice(0, 8)
      instance.setOption({
        tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
        grid: { left: 90, right: 20, top: 12, bottom: 24 },
        xAxis: {
          type: 'value',
          minInterval: 1,
          axisLabel: { color: '#64748b' },
          splitLine: { lineStyle: { color: 'rgba(148, 163, 184, 0.18)' } }
        },
        yAxis: {
          type: 'category',
          data: tagData.map((item) => item.name).reverse(),
          axisLabel: { color: '#475569', width: 80, overflow: 'truncate' }
        },
        series: [{
          type: 'bar',
          data: tagData.map((item) => item.count).reverse(),
          barMaxWidth: 26,
          itemStyle: {
            borderRadius: [0, 12, 12, 0],
            color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
              { offset: 0, color: '#14b8a6' },
              { offset: 1, color: '#4f46e5' }
            ])
          }
        }]
      })
      charts.push(instance)
    }

    if (interactionChartEl.value) {
      const instance = echarts.init(interactionChartEl.value)
      const rawValues = [
        stats.value.postCount,
        stats.value.totalViews,
        stats.value.totalComments,
        stats.value.totalLikes,
        stats.value.totalFavorites,
        stats.value.draftCount
      ]
      const maxValue = Math.max(...rawValues, 1)
      const normalized = rawValues.map((value) => Math.round((value / maxValue) * 100))
      instance.setOption({
        tooltip: { trigger: 'item' },
        radar: {
          radius: '62%',
          splitNumber: 4,
          axisName: { color: '#475569' },
          splitLine: { lineStyle: { color: 'rgba(148, 163, 184, 0.18)' } },
          splitArea: { areaStyle: { color: ['rgba(79, 70, 229, 0.02)', 'rgba(79, 70, 229, 0.04)'] } },
          indicator: [
            { name: '文章', max: 100 },
            { name: '阅读', max: 100 },
            { name: '评论', max: 100 },
            { name: '点赞', max: 100 },
            { name: '收藏', max: 100 },
            { name: '草稿', max: 100 }
          ]
        },
        series: [{
          type: 'radar',
          data: [{
            value: normalized,
            areaStyle: { color: 'rgba(79, 70, 229, 0.18)' },
            lineStyle: { color: '#4f46e5', width: 3 },
            itemStyle: { color: '#4f46e5' }
          }]
        }]
      })
      charts.push(instance)
    }
  })
}

const loadStats = async () => {
  if (!props.blog) return
  const res = await postApi.blogStats(props.blog.id)
  stats.value = res.data
  initCharts()
}

const handleCreateBlog = async () => {
  if (!createForm.value.name) {
    ElMessage.warning('请填写博客名称')
    return
  }
  creating.value = true
  try {
    await blogApi.create(createForm.value)
    ElMessage.success('创建成功')
    createDialogVisible.value = false
    emit('reload-blog')
  } catch (error) {
  } finally {
    creating.value = false
  }
}

watch(
  () => props.blog?.id,
  (blogId) => {
    if (blogId) loadStats()
  },
  { immediate: true }
)

onMounted(() => {
  window.addEventListener('resize', handleResize)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', handleResize)
  disposeCharts()
})
</script>

<style scoped>
.dashboard-page {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.create-empty {
  padding: 48px 24px;
  border-radius: 28px;
  background: rgba(255, 255, 255, 0.82);
  border: 1px solid rgba(148, 163, 184, 0.18);
}

.empty-copy h3 {
  font-size: 28px;
  color: #0f172a;
  margin-bottom: 10px;
}

.empty-copy p,
.hero-card p,
.panel-head p {
  color: #64748b;
  line-height: 1.7;
}

.hero-card {
  padding: 24px 26px;
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 20px;
}

.hero-card h2 {
  margin: 16px 0 10px;
  font-size: 32px;
  color: #0f172a;
}

.hero-note {
  padding: 18px 22px;
  border-radius: 20px;
  background: linear-gradient(135deg, rgba(79, 70, 229, 0.1), rgba(14, 165, 233, 0.1));
  min-width: 180px;
}

.hero-note strong {
  display: block;
  font-size: 34px;
  color: #4f46e5;
  line-height: 1;
}

.hero-note span {
  display: block;
  margin-top: 8px;
  color: #475569;
}

.metric-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
}

.analytics-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 20px;
}

.highlight-panel {
  grid-column: 1 / -1;
}

.panel-card {
  padding: 22px;
}

.panel-head {
  margin-bottom: 18px;
}

@media (max-width: 1200px) {
  .metric-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 768px) {
  .hero-card {
    padding: 20px;
    flex-direction: column;
    align-items: flex-start;
  }

  .hero-card h2 {
    font-size: 28px;
  }

  .metric-grid,
  .analytics-grid {
    grid-template-columns: 1fr;
  }

  .panel-card {
    padding: 18px;
  }
}
</style>
