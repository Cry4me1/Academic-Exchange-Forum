---
name: showcase-scroll-motion
description: Scoped scroll-driven motion choreography for Scholarly showcase routes (/, /annual-2026, /updates) using Framer Motion compositor-only transforms with strict reduced-motion degradation and zero native scroll hijacking.
---

# Showcase Scroll Motion Skill (展示页专属滚动动效)

本技能吸取 Awwwards UI Skill 的叙事动效意图，但按 Scholarly 工程标准严格限定作用域与技术栈，避免引入 `gsap`/`lenis` 带来的体积膨胀与滚动冲突。

## 适用作用域（红线）

- **仅允许启用**：
  - `/`（Landing 首页）
  - `/annual-2026`（年度学术报告）
  - `/updates`（更新日志时间轴）
- **严禁启用 / 禁止劫持滚动**：
  - `/dashboard`（信息流大厅）
  - `/posts/[id]`（长文阅读、批注、`useScrollSync`、`useReadingProgress`）
  - `/lab`（实时协同实验室）
  - `/messages`（即时通讯）
  - Tiptap 编辑器与模态框内部滚动容器

## 技术规范

1. **零额外依赖**：复用项目已安装的 `framer-motion`（`useScroll`、`useTransform`、`useSpring`、`useReducedMotion`）以及封装好的 `src/components/motion/ShowcaseScrollMotion.tsx`（`ShowcaseProgressHairline`、`ShowcaseParallaxLayer`、`ShowcaseReveal`）。
2. **仅动画合成层**：只允许动画 `transform`（`x` / `y` / `scale` / `scaleY`）与 `opacity`，禁止在滚动回调中触碰 `top`、`height`、`width`、`filter: blur()` 或 React `setState`。
3. **减弱动态效果降级**：必须读取 `useReducedMotion()`，当用户开启系统级减少动效时，视差位移归零、进度条改为静态或隐藏、显现直接呈现实体状态。
4. **Server Component 保护**：对于导出 `metadata` 的服务端展示页（如 `/updates`），滚动进度轴线必须抽离为独立 `"use client"` 子组件挂载，绝不将整个页面降级为客户端组件。
5. **移动端友好**：绝不拦截 `touchmove` 或 `wheel` 事件，保持 iOS / Android 原生弹性滚动。
6. **WCAG AA 与视觉克制**：装饰性流光光丝保持低透明度微光（单色琥珀金或天青），不遮挡正文阅读对比度。
