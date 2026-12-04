<template>
  <router-view />
</template>

<style>
:root {
  --app-primary: #4f46e5;
  --app-primary-deep: #312e81;
  --app-accent: #ec4899;
  --app-success: #10b981;
  --app-bg: #f6f7fb;
  --app-panel: rgba(255, 255, 255, 0.88);
  --app-panel-solid: #ffffff;
  --app-border: rgba(148, 163, 184, 0.22);
  --app-text: #0f172a;
  --app-muted: #475569;
  --app-muted-light: #64748b;
  --app-shadow: 0 20px 50px rgba(15, 23, 42, 0.08);
  --app-shadow-soft: 0 12px 30px rgba(15, 23, 42, 0.06);
  --app-radius-lg: 28px;
  --app-radius-md: 20px;
  --app-radius-sm: 14px;
  --el-color-primary: #4f46e5;
  --el-border-radius-base: 14px;
  --el-border-radius-small: 12px;
  --el-border-color: rgba(148, 163, 184, 0.24);
  --el-border-color-light: rgba(148, 163, 184, 0.18);
  --el-fill-color-blank: rgba(255, 255, 255, 0.9);
  --el-bg-color-page: transparent;
  --el-bg-color: rgba(255, 255, 255, 0.9);
  --el-text-color-primary: #0f172a;
  --el-text-color-regular: #334155;
}

* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

html {
  scroll-behavior: smooth;
}

body {
  font-family: 'Segoe UI', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', sans-serif;
  background:
    radial-gradient(circle at top left, rgba(79, 70, 229, 0.14), transparent 32%),
    radial-gradient(circle at top right, rgba(236, 72, 153, 0.12), transparent 28%),
    linear-gradient(180deg, #f8faff 0%, #f5f7fb 46%, #eef2ff 100%);
  color: var(--app-text);
  min-width: 320px;
}

body,
button,
input,
textarea,
select {
  color: var(--app-text);
}

a {
  color: inherit;
}

button {
  font: inherit;
}

#app {
  min-height: 100vh;
}

*::selection {
  background: rgba(79, 70, 229, 0.16);
}

.skip-link {
  position: absolute;
  left: 20px;
  top: -40px;
  z-index: 500;
  padding: 10px 14px;
  border-radius: 999px;
  background: #111827;
  color: #ffffff;
  text-decoration: none;
  transition: top 0.2s ease;
}

.skip-link:focus {
  top: 20px;
}

.glass-card {
  background: var(--app-panel);
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-md);
  box-shadow: var(--app-shadow);
  backdrop-filter: blur(18px);
}

.section-kicker {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 12px;
  border-radius: 999px;
  background: rgba(79, 70, 229, 0.08);
  color: var(--app-primary);
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.section-heading {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 20px;
  margin-bottom: 22px;
}

.section-heading h2,
.section-heading h3 {
  font-size: 28px;
  line-height: 1.2;
  color: var(--app-text);
}

.section-heading p {
  margin-top: 10px;
  max-width: 680px;
  color: var(--app-muted);
  line-height: 1.7;
}

.page-caption {
  color: var(--app-muted-light);
  font-size: 13px;
  line-height: 1.6;
}

.metric-card {
  padding: 22px;
  border-radius: var(--app-radius-sm);
  border: 1px solid rgba(255, 255, 255, 0.45);
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.96), rgba(244, 247, 255, 0.88));
  box-shadow: var(--app-shadow-soft);
}

.metric-card .metric-label {
  display: block;
  color: var(--app-muted-light);
  font-size: 13px;
  margin-bottom: 14px;
}

.metric-card .metric-value {
  display: block;
  font-size: 32px;
  font-weight: 700;
  line-height: 1;
  color: var(--app-text);
}

.metric-card .metric-desc {
  display: block;
  margin-top: 10px;
  color: var(--app-muted);
  font-size: 13px;
  line-height: 1.6;
}

.chart-box {
  width: 100%;
  min-height: 320px;
}

.chart-box.compact {
  min-height: 280px;
}

.chip-button {
  border: 0;
  border-radius: 999px;
  padding: 9px 14px;
  background: rgba(148, 163, 184, 0.14);
  color: var(--app-muted);
  cursor: pointer;
  transition: background-color 0.2s ease, color 0.2s ease, box-shadow 0.2s ease;
}

.chip-button:hover,
.chip-button:focus-visible {
  background: rgba(79, 70, 229, 0.12);
  color: var(--app-primary);
  outline: none;
}

.chip-button.active {
  background: linear-gradient(135deg, var(--app-primary), #6366f1);
  color: #ffffff;
  box-shadow: 0 14px 30px rgba(79, 70, 229, 0.24);
}

.el-card,
.el-dialog,
.el-drawer__body {
  border-radius: var(--app-radius-md);
}

.el-card {
  border: 1px solid var(--app-border);
  box-shadow: var(--app-shadow-soft);
}

.el-card__header {
  border-bottom-color: rgba(226, 232, 240, 0.9);
}

.el-dialog,
.el-drawer {
  backdrop-filter: blur(16px);
}

.el-input__wrapper,
.el-textarea__inner,
.el-select__wrapper {
  border-radius: 14px;
  box-shadow: none;
}

.el-input__wrapper,
.el-select__wrapper {
  min-height: 44px;
}

.el-button {
  border-radius: 12px;
}

.el-button--primary {
  box-shadow: 0 12px 24px rgba(79, 70, 229, 0.18);
}

.el-pagination.is-background .btn-next,
.el-pagination.is-background .btn-prev,
.el-pagination.is-background .el-pager li {
  border-radius: 10px;
}

@media (max-width: 768px) {
  .section-heading {
    align-items: flex-start;
    flex-direction: column;
  }

  .section-heading h2,
  .section-heading h3 {
    font-size: 24px;
  }
}
</style>
