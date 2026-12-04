<template>
  <div class="dashboard-page">
    <section class="hero-card glass-card">
      <div>
        <span class="section-kicker">管理驾驶舱</span>
        <h2>平台运行概览</h2>
        <p>查看平台核心数据指标与趋势</p>
      </div>
      <div class="hero-note">
        <strong>{{ stats.userCount }}</strong>
        <span>当前累计用户</span>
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
      <section class="panel-card glass-card trend-panel">
        <div class="panel-head">
          <div>
            <h3>近 30 天发布与评论趋势</h3>
            <p>展示内容增长与社区互动趋势</p>
          </div>
        </div>
        <div ref="trendChart" class="chart-box"></div>
      </section>

      <section class="panel-card glass-card">
        <div class="panel-head">
          <div>
            <h3>用户角色分布</h3>
            <p>展示管理员、博主、读者的当前构成。</p>
          </div>
        </div>
        <div ref="roleChart" class="chart-box compact"></div>
      </section>

      <section class="panel-card glass-card">
        <div class="panel-head">
          <div>
            <h3>博客文章数量排行</h3>
            <p>查看各博客的文章数量排行</p>
          </div>
        </div>
        <div ref="blogRankChart" class="chart-box compact"></div>
      </section>
    </section>

    <section class="panel-card glass-card">
      <div class="panel-head">
        <div>
          <h3>热门文章 TOP5</h3>
          <p>查看热门文章的阅读量与互动数据</p>
        </div>
      </div>
      <el-table :data="stats.topPosts || []" stripe>
        <el-table-column type="index" label="#" width="56" />
        <el-table-column prop="title" label="标题" min-width="240" show-overflow-tooltip />
        <el-table-column prop="author_name" label="作者" width="110" />
        <el-table-column prop="view_count" label="阅读" width="90" />
        <el-table-column prop="comment_count" label="评论" width="90" />
      </el-table>
    </section>
  </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import * as echarts from 'echarts'
import { adminApi } from '../../api'

const stats = ref({
  userCount: 0,
  blogCount: 0,
  postCount: 0,
  commentCount: 0,
  topPosts: [],
  roleDistribution: [],
  postTrend: [],
  commentTrend: [],
  blogPostRank: []
})

const roleChart = ref(null)
const blogRankChart = ref(null)
const trendChart = ref(null)
let charts = []

const statCards = computed(() => [
  { label: '用户总数', value: stats.value.userCount, description: '平台中已注册的所有用户' },
  { label: '博客数', value: stats.value.blogCount, description: '已创建并接入系统的博客空间' },
  { label: '文章数', value: stats.value.postCount, description: '当前处于公开状态的文章数量' },
  { label: '评论数', value: stats.value.commentCount, description: '读者在平台产生的互动总量' }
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

    const roleNames = { 1: '管理员', 2: '博主', 3: '读者' }
    const roleColors = { 1: '#f97316', 2: '#8b5cf6', 3: '#4f46e5' }

    if (roleChart.value) {
      const instance = echarts.init(roleChart.value)
      instance.setOption({
        tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
        legend: { bottom: 0, textStyle: { color: '#64748b' } },
        series: [{
          type: 'pie',
          radius: ['42%', '70%'],
          center: ['50%', '42%'],
          label: { formatter: '{b}\n{c}人', color: '#334155' },
          data: (stats.value.roleDistribution || []).map((item) => ({
            name: roleNames[item.role] || '未知',
            value: item.count,
            itemStyle: { color: roleColors[item.role] || '#94a3b8' }
          }))
        }]
      })
      charts.push(instance)
    }

    if (blogRankChart.value) {
      const instance = echarts.init(blogRankChart.value)
      const rankData = stats.value.blogPostRank || []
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
          data: rankData.map((item) => item.name).reverse(),
          axisLabel: { color: '#475569', width: 92, overflow: 'truncate' }
        },
        series: [{
          type: 'bar',
          data: rankData.map((item) => item.count).reverse(),
          barMaxWidth: 28,
          itemStyle: {
            borderRadius: [0, 12, 12, 0],
            color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
              { offset: 0, color: '#4f46e5' },
              { offset: 1, color: '#22c55e' }
            ])
          }
        }]
      })
      charts.push(instance)
    }

    if (trendChart.value) {
      const instance = echarts.init(trendChart.value)
      const labels = (stats.value.postTrend || []).map((item) => new Date(item.date).toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric' }))
      instance.setOption({
        tooltip: { trigger: 'axis' },
        legend: { right: 0, textStyle: { color: '#64748b' } },
        grid: { left: 24, right: 20, top: 40, bottom: 24, containLabel: true },
        xAxis: {
          type: 'category',
          boundaryGap: false,
          data: labels,
          axisLabel: { color: '#64748b' }
        },
        yAxis: {
          type: 'value',
          minInterval: 1,
          axisLabel: { color: '#64748b' },
          splitLine: { lineStyle: { color: 'rgba(148, 163, 184, 0.16)' } }
        },
        series: [
          {
            name: '文章发布',
            type: 'line',
            smooth: true,
            data: (stats.value.postTrend || []).map((item) => item.count),
            symbolSize: 8,
            lineStyle: { width: 3, color: '#4f46e5' },
            itemStyle: { color: '#4f46e5' },
            areaStyle: { color: 'rgba(79, 70, 229, 0.14)' }
          },
          {
            name: '评论互动',
            type: 'line',
            smooth: true,
            data: (stats.value.commentTrend || []).map((item) => item.count),
            symbolSize: 8,
            lineStyle: { width: 3, color: '#ec4899' },
            itemStyle: { color: '#ec4899' },
            areaStyle: { color: 'rgba(236, 72, 153, 0.12)' }
          }
        ]
      })
      charts.push(instance)
    }
  })
}

onMounted(async () => {
  const res = await adminApi.stats()
  stats.value = res.data
  initCharts()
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

.hero-card p,
.panel-head p {
  color: #64748b;
  line-height: 1.7;
}

.hero-note {
  padding: 18px 22px;
  border-radius: 20px;
  background: linear-gradient(135deg, rgba(79, 70, 229, 0.1), rgba(236, 72, 153, 0.08));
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
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
}

.analytics-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.3fr) minmax(320px, 0.7fr);
  gap: 20px;
}

.trend-panel {
  grid-row: span 2;
}

.panel-card {
  padding: 22px;
}

.panel-head {
  margin-bottom: 18px;
}

@media (max-width: 1200px) {
  .metric-grid,
  .analytics-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .trend-panel {
    grid-column: 1 / -1;
    grid-row: auto;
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
