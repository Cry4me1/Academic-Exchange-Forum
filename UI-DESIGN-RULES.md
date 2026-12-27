# Scholarly 全局 UI 设计规范 (UI-DESIGN-RULES)
> **设计系统代号**：Apple Liquid Glass（无边框液态流光毛玻璃）  
> **核心原则**：纯净通透 · 彻底无边框 · 水滴流体几何 · 物理级真实反射 · 零布局跳动

---

## Ⅰ. 核心设计哲学 (Five Pillars of Design)

### 1. 彻底无边框法则 (Zero-Border Philosophy)
- **【绝对禁止】** 任何组件的外层使用显式硬描边（如 `border`, `border-zinc-200`, `border-white/10`, `border-dashed` 等粗糙线框）。
- **【物理边界构建】** 真实自然界中的液态水滴和高纯度水晶没有人工外轮廓线条。组件的形态边界仅由以下三层物理光学构成：
  1. **通透磨砂底色**：高斯模糊（`backdrop-blur-xl` / `backdrop-blur-2xl`）搭配高透微白/微深基底（浅色 `bg-white/70`，深色 `bg-zinc-900/50`）；
  2. **表面张力菲涅尔顶光 (Fresnel Inset)**：微内阴影高光（`shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.85)]`）；
  3. **柔和环境弥散阴影**：大扩散低不透明度外阴影（`shadow-[0_8px_32px_-4px_rgba(0,0,0,0.06)]`）。

### 2. 水滴流体与大曲率几何 (Fluid Organic Geometries)
- **【绝对禁止】** 僵硬生硬的直角或小半径圆角（严禁在交互按键上使用 `rounded-md`、`rounded-lg` 或死板长方框）。
- **【形态规范】**：
  - **交互胶囊、按键、标签、Toggle、搜索药丸**：统一采用全圆角水滴胶囊 `rounded-full`；
  - **设置面板、卡片容器、对话框、浮层面板**：统一采用大曲率圆润面板 `rounded-2xl` 或 `rounded-3xl`。

### 3. 纯物理无色环境反射与微光晕 (Achromatic Reflex & Subtle Aura)
- **【绝对禁止】** 滥用高饱和度霓虹渐变（如人工廉价蓝紫激光）、写死时长的刺眼扫光条。
- **【物理反射规范】**：
  - 常态反射光斑必须是无色（Achromatic）纯白环境反射（`rgba(255,255,255,...)`）；
  - 动态交互通过 DOM 原生注入 CSS 变量（`--mouse-x`, `--mouse-y`），实现 120fps 毫秒级极速光随鼠动（真实的各向异性物理漫反射）；
  - 状态激活态（如选中、求助、成功）仅允许使用单色、温润如玉的环境微光晕（Ambient Aura Glow，如天青光晕 `rgba(14,165,233,0.18)`、琥珀暖金 `rgba(245,158,11,0.22)`），扩散柔和，绝不刺眼。

### 4. 渐变消融内部光缝 (Seamless Dissolving Dividers)
- **【绝对禁止】** 使用生硬灰色短实线或 `<hr />`（如 `bg-zinc-200`、`border-zinc-200`）。
- **【光缝规范】** 内部逻辑分割一律采用中心微亮、两端平滑消融至完全透明的渐变光缝：
  - 水平光缝：`h-[1px] w-full bg-gradient-to-r from-transparent via-zinc-200/80 dark:via-zinc-800/80 to-transparent`；
  - 垂直光缝：`w-[1px] h-4 bg-gradient-to-b from-transparent via-zinc-300/80 dark:via-zinc-700/60 to-transparent`。

### 5. 绝对零布局跳动法则 (Strict Zero Layout Shift)
- **【绝对禁止】** 因选中、聚焦或悬浮状态切换，导致周围元素或下方组件发生任何像素级抖动（Shift）。
- **【尺寸锁死规范】**：
  - 选中与未选中状态的文字粗细必须恒定保持一致（统一使用 `font-medium`，严禁在选中时动态切成 `font-bold` 或 `font-semibold` 导致字体变宽）；
  - 严禁在状态切换时插入/删除具有物理宽度的图标（如删除时突然出现 `X` 图标导致行末标签被迫折行）；
  - 所有状态区分必须且只能依靠背景半透底色、内高光与氛围光晕（Aura Glow）呈现。

---

## Ⅱ. 常用组件 Tailwind CSS 标准模板速查表

| 组件类型 | 关键类名与光学参数 (Tailwind CSS) |
| :--- | :--- |
| **主操作按钮 (CTA)** | `relative overflow-hidden group h-9 px-5 rounded-full border-0 font-medium text-xs sm:text-sm bg-zinc-950/85 hover:bg-zinc-900/95 text-white shadow-[0_4px_16px_-2px_rgba(0,0,0,0.28),inset_0_1px_1px_rgba(255,255,255,0.38)] dark:bg-white/90 dark:text-zinc-950 dark:shadow-[0_4px_20px_-2px_rgba(255,255,255,0.22),inset_0_1px_1.5px_rgba(255,255,255,1)] backdrop-blur-xl transition-all duration-300 active:scale-[0.97]` |
| **次级水滴按钮 / 返回** | `h-8 px-3 rounded-full border-0 text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 bg-zinc-200/30 hover:bg-zinc-200/60 dark:bg-white/[0.04] dark:hover:bg-white/[0.08] backdrop-blur-md shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.7)] dark:shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.14)] transition-all` |
| **状态胶囊 / Toggle** | `rounded-full border-0 px-3 py-1.5 backdrop-blur-xl transition-all duration-300 select-none bg-zinc-200/40 hover:bg-zinc-200/60 shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.9)] dark:bg-white/[0.06] dark:hover:bg-white/[0.09]`（激活态：叠加微金色 `bg-amber-500/[0.14] shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.8),0_2px_12px_rgba(245,158,11,0.22)]`） |
| **悬浮工具栏 (Toolbar Bar)** | `rounded-full border-0 px-3 py-1.5 bg-white/70 hover:bg-white/80 dark:bg-zinc-900/50 backdrop-blur-xl shadow-[0_8px_30px_-4px_rgba(0,0,0,0.04),inset_0_1px_1px_rgba(255,255,255,0.9)] dark:shadow-[0_8px_32px_-4px_rgba(0,0,0,0.4),inset_0_1px_1px_rgba(255,255,255,0.12)] transition-all duration-300` |
| **大卡片容器 (Card / Panel)** | `rounded-3xl border-0 p-6 bg-white/75 hover:bg-white/85 dark:bg-zinc-900/45 backdrop-blur-2xl shadow-[0_8px_32px_-4px_rgba(0,0,0,0.06),inset_0_1px_1px_rgba(255,255,255,0.95)] dark:shadow-[0_8px_32px_-4px_rgba(0,0,0,0.4),inset_0_1px_1px_rgba(255,255,255,0.12)] transition-all` |
| **浮层面板 / 下拉菜单** | `rounded-2xl border-0 p-1.5 bg-white/85 dark:bg-zinc-900/85 backdrop-blur-2xl shadow-[0_12px_40px_rgba(0,0,0,0.12),inset_0_1px_1px_rgba(255,255,255,0.9)] dark:shadow-[0_12px_40px_rgba(0,0,0,0.6),inset_0_1px_1px_rgba(255,255,255,0.12)]` |
| **内嵌透光槽 (Uploader / Dropzone)** | `rounded-2xl border-0 bg-zinc-200/40 hover:bg-zinc-200/60 dark:bg-white/[0.04] dark:hover:bg-white/[0.07] backdrop-blur-md shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.7)] dark:shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.08)] transition-all` |

---

## Ⅲ. AI 编码硬性执行准则 (Mandatory Constraints for AI)

所有后续生成、重构或优化前端 UI 代码的 AI 助手，**必须将本文件作为第一优先级的审美与设计守则执行**：
1. **代码扫描自查**：生成代码前，检查 JSX/Tailwind 类名中是否存在显式硬边框（`border`, `border-border`, `border-dashed` 等），若存在必须立即重构为内高光加半透磨砂的无边框光学表现；
2. **拒绝死黑与平庸实体块**：核心操作按钮与重要开关绝不能使用生硬平面的纯黑方块，必须使用黑曜石/白月光液态玻璃与触觉微弹动效；
3. **保持视觉系统连贯性**：不论是 Header、Toolbar、Sidebar、Modal 还是 Tag，统一遵循 `rounded-full` 胶囊与 `rounded-3xl` 大面板的流体语言。

---

## Ⅳ. 规则优先级仲裁表 (Rule Priority Arbitration)

当多个设计技能或外部审美参考产生冲突时，严格按以下从高到低优先级裁决：

| 优先级 | 层级名称 | 核心约束来源 | 裁决规则 |
| :--- | :--- | :--- | :--- |
| **P1（最高）** | **Apple Liquid Glass 光学与几何法则** | 本文件 Ⅰ–Ⅲ 章节 | 无条件优先：`border-0`、三层光学深度、`rounded-full` / `rounded-2xl`–`3xl`、零布局跳动（交互态字重锁定 `font-medium`）、渐变消融光缝。 |
| **P2** | **物理动效工程层** | `emil-design-eng` / `apple-design` / `src/lib/motion-tokens.ts` | 优先使用物理弹簧（`MOTION_SPRINGS`）、可打断手势、`active:scale-[0.97]`、120fps `--mouse-x`/`--mouse-y` 漫反射；禁止高频界面冗余动效。 |
| **P3** | **Anti-Slop 构图与排版密度层** | `anti-slop-editorial`（融合 Anti-Slop Design + Taste Skill + 60-30-10） | 在满足 P1/P2 前提下，优化布局节奏、非对称 Bento 比例、配色占比与学术长文行宽/字号阶梯。 |
| **P4（受限）** | **展示页专属叙事动效边界** | `showcase-scroll-motion`（融合 Awwwards UI Skill） | 仅允许在展示型路由生效，严禁侵入或劫持高频实用路由的原生滚动。 |

---

## Ⅴ. Anti-Slop 构图、60-30-10 配色律与学术排版密度

### 1. 反空洞构图 (Anti-Slop Editorial Composition)
- **【避免】** 无思考的平行三等分等高卡片网格或单调重复的卡片墙。
- **【推荐】** 采用“视觉主锚点 + 次级信息流”或 **12 列非对称 Bento 网格**（如 `7+5`、`8+4`、`2+1`），让核心内容、榜首条目或重点能力卡获得明显更大的视觉面积与呼吸感。
- **静态精雕与动态流淌对比**：展示型页面可将“静态非对称 Bento 能力矩阵”与“动态社区实时流”分层排布，用渐变消融光缝做优雅过渡。

### 2. 60-30-10 色彩克制律与对比度 (WCAG AA)
- **60% 中性画布基底**：Light `#fafafa`（`oklch(0.995 0.002 240)`） / Dark `#09090b`（`oklch(0.135 0.005 240)`）。
- **30% 通透磨砂容器层**：`bg-white/70`–`85`（Light）或 `dark:bg-zinc-900/45`–`65`（Dark）搭配高斯模糊与菲涅尔内高光。
- **10% 单色温润微光点缀**：仅限琥珀金（`amber`）、天青（`sky`）、实验室紫（`violet`）等低饱和语义色，禁止霓虹撞色。
- **对比度底线**：正文与次级可读文字必须满足 **WCAG AA ≥ 4.5:1**，大号标题 ≥ 3:1。

### 3. 学术排版密度 (Academic Typography Rhythm)
- **长文行宽**：正文阅读区控制最佳行宽 `65ch–72ch`，中文/混排段落行高 `1.8`，杜绝超宽屏幕文字折返疲劳。
- **字号阶梯**：静态标题通过字号与字族对比拉开节奏（`text-3xl/4xl` 展示标题 → `text-xl` 章节标题 → `text-base` 卡片标题 → `text-xs` 辅助元信息），衬线栈（`SERIF_STACK`）用于学术展示标题，无衬线用于交互 UI。
- **零跳动提醒**：静态标题可使用清晰字重层级，但**任何可交互切换态（Tab、Toggle、Filter、Pill）必须恒定锁定 `font-medium`**，严禁动态切粗导致 1px 跳动。

### 4. 展示页滚动动效作用域边界
- **允许使用滚动驱动动效的路由**：`/`（Landing 首页）、`/annual-2026`（年度报告）、`/updates`（更新日志）。必须只动画合成层属性（`transform` / `opacity`），尊重 `prefers-reduced-motion` 与移动端原生滚动，并在卸载时自动清理监听。
- **严禁滚动劫持与重动画的路由**：`/dashboard`、`/posts/[id]`、`/lab`、`/messages`、Tiptap 编辑器等高频实用界面。
