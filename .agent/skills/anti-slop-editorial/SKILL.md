---
name: anti-slop-editorial
description: Anti-Slop editorial layout, Taste typography scale, 60-30-10 color restraint, and academic reading density guidelines adapted for Scholarly's Apple Liquid Glass design system.
---

# Anti-Slop Editorial & Academic Taste Skill

本技能融合 Anti-Slop Design（反空洞设计）、Taste Skill（排版与视觉权重控制）及 `design-it` 的 60-30-10 配色律，专为 Scholarly 学术论坛定制。

## 优先级仲裁（必读）

本技能属于 **P3 构图与排版密度层**，执行时必须无条件服从：
1. **P1**：[`UI-DESIGN-RULES.md`](../../../UI-DESIGN-RULES.md)（`border-0`、三层光学磨砂、`rounded-full`/`rounded-2xl`–`3xl`、渐变消融光缝、交互态字重锁定 `font-medium` 零布局跳动）。
2. **P2**：[`src/lib/motion-tokens.ts`](../../../src/lib/motion-tokens.ts) 与 `emil-design-eng` 物理弹簧规范。

## 构图准则（打破 AI 味三等分）

1. **视觉主锚点优先**：页面首屏或核心列表禁止无差异堆叠等宽等高三卡片。优先提炼一个主角条目作为视觉锚点：
   - **Landing / 特性区**：12 列非对称 Bento（第一行 `md:col-span-7` + `md:col-span-5`，第二行 `md:col-span-4` × 3）。
   - **排行榜 / 热门流**：Top 3 采用非对称领奖台（左侧 `lg:col-span-7` 榜首焦点大卡 + 右侧 `lg:col-span-5` #2/#3 纵向双叠），其余条目以轻信息流呈现。
   - **对决大厅 / 专栏精选**：首条活跃/关注条目升格为宽幅领衔卡片（如 `lg:col-span-2` 或独立焦点擂台），次级条目自然构成网格。
2. **呼吸与分组**：用充足留白（`gap-5` / `py-8`）和两端消融渐变光缝分隔区块，禁止灰色硬线或嵌套边框盒子。
3. **动态与静态对比**：在展示型页面中将静态精雕 Bento 矩阵与动态流淌社区内容分层排布，形成节奏变化。

## 60-30-10 色彩克制律

- **60% 中性画布**：Light `#fafafa` / Dark `#09090b`。
- **30% 磨砂容器**：高透白/深灰磨砂玻璃 + 菲涅尔内高光 + 漫反射柔阴影。
- **10% 单色微光**：仅以琥珀金（`amber`）、天青（`sky`）、实验室紫（`violet`）等低饱和单色做语义聚焦，严禁多色霓虹撞色。
- **WCAG AA 底线**：正文与次级文字对比度 ≥ 4.5:1，大号标题 ≥ 3:1。

## 学术排版与阅读密度

- **行宽控制**：长文阅读区控制 `max-w-[65ch]` 至 `72ch`，中文与中英混排正文 `line-height: 1.8`。
- **静态字号阶梯**：展示标题使用衬线字体栈（`SERIF_STACK`）搭配 `tracking-tight`，辅助元信息保持精炼克制并启用 `tabular-nums`。
- **零布局跳动**：交互切换态（Tab / Filter / Toggle / Pill）严禁动态更改字重（始终锁定 `font-medium`）或插入有物理宽度的图标。

## 自查清单

- [ ] 是否避免了均质平庸的“三卡片网格”？
- [ ] 页面第一视觉焦点是否清晰（主次面积差 ≥ 1.4x）？
- [ ] 是否完全遵守 `border-0` 与 `rounded-full` / `rounded-2xl`–`3xl`？
- [ ] 深浅双色模式下正文与次要标签是否清晰可读（≥ 4.5:1）？
- [ ] 是否支持极长标题/LaTeX/中英混排而不溢出破版？
