---
name: liquid-glass-workflow
description: >-
  Scholarly 液态玻璃 UI 改造与物理折射工作流（融合 Apple Liquid Glass 无边框规范与 Qyin Liquid Glass 3.0）。涵盖无边框三层光学（border-0）、水滴流体几何（rounded-full/rounded-3xl）、零布局跳动、GlassSurface 通用容器、连续切换栏/按钮/滑动条/开关物理折射与可中断回弹手感、动态背景与自动画质降级、离线玻璃工作台 GlassStudio JSON 交接与验收流程。
---

# Liquid Glass 工作流（Scholarly × 青音液态玻璃 3.0）

## Overview

本技能是 Scholarly 学术论坛前端液态玻璃改造的统一入口，融合两套体系：

1. **Scholarly 最高视觉约束**：严格遵守 Apple Liquid Glass 无边框液态流光毛玻璃规范（`border-0`、水滴流体圆角、渐变消融光缝、严格零布局跳动、中文界面、黑曜石/白月光核心 CTA 与 `quality_fix` 门禁）。
2. **青音液态玻璃 3.0（`qyin-liquid-glass` v3.0.0）**：在需要真实物理折射、嵌套玻璃材质（`GlassSurface`）、展开收起、局部可读性保护（`readZone`）、连续切换栏（`GlassTabs`）、按住/拖动/可中断回弹手感、可靠动态背景取样及离线工作台 `GlassStudio.html` 参数交接时，按需调用随项目装配的运行库与参考文档。

---

## Dependencies & 资源入口

- **核心设计总纲（强制）**: [`UI-DESIGN-RULES.md`](file:///d:/project/academic_forum/UI-DESIGN-RULES.md) 与 [`.agent/rules/ui-design-rules.md`](file:///d:/project/academic_forum/.agent/rules/ui-design-rules.md)。
- **青音液态玻璃 3.0 技能包**: [`qyin-liquid-glass/SKILL.md`](file:///d:/project/academic_forum/.agent/skills/qyin-liquid-glass/SKILL.md)
  - 离线玻璃工作台（断网可用）: [`GlassStudio.html`](file:///d:/project/academic_forum/.agent/skills/qyin-liquid-glass/assets/preview/GlassStudio.html)
  - 本地脚本工具（Node 18+）: [`qyin.mjs`](file:///d:/project/academic_forum/.agent/skills/qyin-liquid-glass/scripts/qyin.mjs)
  - 材质/手感/画质/动态背景/配置/维护/验收指南: 位于 `d:\project\academic_forum\.agent\skills\qyin-liquid-glass\references\`
- **动效与样式工具**: `framer-motion` 与 `@/lib/utils`（`cn(...)`）。
- **质量守门（强制）**: 任何 TS/TSX/JS/CSS 改动完成后必须执行 `quality_fix`（`ai-quality-gate` MCP）。

---

## Quick Start

### 触发方式
- `改进这个组件的 UI 为液态玻璃风格`
- `给这个页面/bar/卡片加上无边框液态玻璃质感`
- `只把播放键调透 / 按住才显现 / 回弹慢一点`
- `导入 GlassStudio 工作台 JSON 配置`
- `/liquid-glass-workflow`

### 行动范围判定（先确定范围，再选实现轨道）

- **只改一处微调**：只定位并修改指定实例的指定属性，不要加载整个工作台、重新选风格或升级整套运行库。
- **首次泛指整页改造**：先用当前页面的真实区块给出三档覆盖范围，用户已指定或委托时直接采用默认 **B 档**：
  - **A 局部点缀**：主要操作键与切换栏使用玻璃，其余保持原样。
  - **B 均衡适配（默认推荐）**：再加核心容器卡片、搜索框、底栏常驻玻璃，密集列表保留原排版。
  - **C 全局玻璃**：扩展到顶部栏、信息分区、菜单与抽屉，长文阅读区仍以清楚、可选字为先。
- **隔离预览**：用户要求“先看自己的页面效果”时使用隔离副本，不动正式工程代码。
- **2.0 升级 / 跨对话维护 / 移除**：先备份工程与配置，阅读 [`maintenance.md`](file:///d:/project/academic_forum/.agent/skills/qyin-liquid-glass/references/maintenance.md)，核对差异与手改核心后再迁移。

### 双实现轨道选择

| 轨道 | 适用场景 | 核心方式 |
| :--- | :--- | :--- |
| **轨道 A：Tailwind 轻量光学层（默认）** | 常规卡片、导航胶囊、工具条、列表徽章、无动态背景折射诉求的 UI | 纯 CSS 三层光学 + `framer-motion` 触觉回弹 + 120fps CSS 变量光随鼠动，零额外运行时依赖 |
| **轨道 B：青音 3.0 物理折射层** | 需要真实背景折射弯折、`GlassSurface` 嵌套材质/展开收起、`GlassTabs` 连续滑动放大镜、可中断弹簧拖动手感、动态背景实时取样或工作台 `schema:3` 配置的控件 | 按需复制/加载 `qyin-liquid-glass/assets/web/` 源码与 [MIT 许可](file:///d:/project/academic_forum/.agent/skills/qyin-liquid-glass/LICENSE-MIT)，保留原 DOM 语义、图标与业务事件 |

> 严禁把预览素材、`GlassStudio.html` 或技能目录绝对路径带入应用构建产物。

---

## Workflow: 7 步液态玻璃改造工作流

### 步骤 1：组件诊断与范围确认 (Visual & Interaction Audit)
完整读取目标文件，定位现有版本、真实事件绑定、主题、无障碍属性与背景来源，逐项排查：
1. **显式硬边框线**：查找 `border`、`border-zinc-*`、`border-border`、`border-dashed` 等违规项。
2. **生硬方拐角**：查找交互按钮/标签上的 `rounded-md`、`rounded-lg` 等硬拐角。
3. **死板纯黑色块**：查找缺乏高光与通透质感的平面纯黑块（如死沉的 `bg-zinc-900`）。
4. **布局跳动风险 (Layout Shift)**：查找选中态切换字重（如 `font-medium` → `font-bold`）或插入有物理宽度图标导致推挤的隐患。
5. **动态背景与嵌套风险**：若走轨道 B，确认背景是否可合法读取（静态图 / `video` / 独立画布 / `sharedBackdrop`），以及是否已存在旧版 `QyinGlass` 运行库避免重复挂载。

### 步骤 2：彻底无边框化与三层光学重塑 (Zero-Border Optics)
删除所有外层硬描边，统一声明 `border-0`，通过三层物理光学构建体积边界：
- **第一层：通透半透明高斯磨砂底**
  - 浅色：`bg-white/70 hover:bg-white/80 backdrop-blur-xl`（或 `backdrop-blur-2xl`）
  - 深色：`dark:bg-zinc-900/50 dark:hover:bg-zinc-900/65`
- **第二层：表面张力菲涅尔内高光 (Fresnel Inset)**
  - 浅色：`shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.85)]`（大卡片可用 `inset_0_1px_1px_rgba(255,255,255,0.95)`）
  - 深色：`dark:shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.18)]`
- **第三层：柔和环境漫反射柔阴影**
  - 浅色：`shadow-[0_8px_32px_-4px_rgba(0,0,0,0.06)]`
  - 深色：`dark:shadow-[0_8px_32px_-4px_rgba(0,0,0,0.4)]`

### 步骤 3：水滴流体几何与轮廓柔和度 (Fluid Geometry)
- **水滴胶囊 (`rounded-full`)**：按钮、标签、切换开关、胶囊提示、输入药丸统一为 `rounded-full`。
- **大曲率圆润面板 (`rounded-2xl` / `rounded-3xl`)**：侧边栏面板、卡片、对话框、下拉浮层统一为 `rounded-2xl` 或 `rounded-3xl`。
- **轨道 B 连续圆角**：矩形 `GlassSurface` / 按钮可按需开启 `smoothing: 1`（圆角局部四次曲线过渡，不改变命中区）；需保护特定文字/图标对比度时配置 `readZone: [left, top, right, bottom]`（0–1 比例数组），详见 [`materials.md`](file:///d:/project/academic_forum/.agent/skills/qyin-liquid-glass/references/materials.md)。

### 步骤 4：材质、光随鼠动与微交互手感 (Materials, Reflex & Springs)
- **轨道 A（纯 CSS / `framer-motion`）**：
  - 光随鼠动：监听 `onMouseMove`，原生写入 CSS 变量 `--mouse-x`、`--mouse-y`，叠加纯白环境漫射：
    ```tsx
    style={{
      background:
        "radial-gradient(120px circle at var(--mouse-x, 50%) var(--mouse-y, 50%), rgba(255,255,255,0.35), transparent 80%)",
    }}
    ```
  - 核心 CTA：黑曜石液态玻璃（Light: `bg-zinc-950/85 hover:bg-zinc-900/95 shadow-[0_4px_16px_-2px_rgba(0,0,0,0.28),inset_0_1px_1px_rgba(255,255,255,0.38)]`）与白月光晶体（Dark: `dark:bg-white/90 dark:text-zinc-950`）。
  - 选中态微光晕：单色温润光晕（如 `rgba(14,165,233,0.18)`、`rgba(245,158,11,0.22)`），禁止高饱和霓虹渐变。
  - 触觉回弹：优先使用物理弹簧（`whileHover={{ scale: 1.02 }}`、`whileTap={{ scale: 0.97 }}` 或即时 `:active` 缩放）。
- **轨道 B（青音 3.0 核心参数与 React/Next.js 挂载规范）**：
  - 核心参数：`material`（`0` 水晶 ↔ `1` 磨砂）、`reflection`（`'soft'` / `'subtle'` / `'crystal'`）、`clarity`（原色还原 `0–1`）、`smoothing`（圆角柔和度 `0–1`）、`appearance`（`'persistent'` 常驻 / `'interaction'` 按下显现）、`nesting`（`'blend'` 融合 / `'through'` 独立透底 / `'inherit'` 跟随外层）、`contentMotion`（`'auto'` / `'follow'` / `'subtle'` / `'fixed'`）。
  - 连续切换栏 `GlassTabs`：`tabMode`（`'smooth'` 平滑放大【默认】/ `'lens'` 真实放大 / `'original'` 原版），配合 `tabIconScale`（1–1.20）、`tabTextScale`（1–1.15）、`tabMask`、`tabAccent`；独立加号使用 `data-qg-action`（不计入导航索引），保留原 `aria-current` / `aria-selected`。
  - 日常语言微调映射（如“别太白”“按住再透”“回弹慢一点”）详见 [`customization.md`](file:///d:/project/academic_forum/.agent/skills/qyin-liquid-glass/references/customization.md)。
  - **Next.js / React 客户端挂载范式**（严禁在 SSR 访问 `window`）：
    ```tsx
    useLayoutEffect(() => {
      const el = ref.current;
      if (!el || !window.QyinGlass) return;
      const handle = window.QyinGlass.surface(el, { material: 0.82, reflection: "soft" });
      return () => handle.destroy();
    }, []);
    ```
  - 动态更新样式用 `handle.update(...)` 而非重建弹簧；受控表单值变化后调用 `handle.sync()`。详情见 [`platforms/web.md`](file:///d:/project/academic_forum/.agent/skills/qyin-liquid-glass/references/platforms/web.md)。

### 步骤 5：渐变消融光缝、零布局跳动与动态背景/画质管理
- **废除灰色实线 `<hr />`**：
  - 水平光缝：`h-[1px] w-full bg-gradient-to-r from-transparent via-zinc-200/80 dark:via-zinc-800/80 to-transparent`
  - 垂直光缝：`w-[1px] h-4 bg-gradient-to-b from-transparent via-zinc-300/80 dark:via-zinc-700/60 to-transparent mx-1 shrink-0`
- **绝对零布局跳动**：选中与未选中字重恒定锁定 `font-medium`；严禁状态切换时插拔物理宽度图标。
- **动态背景与自动画质（轨道 B）**：
  - 仅折射可合法读取的背景层（静态图 / `video` / `sharedBackdrop` / `liveBackdrop(canvas, { maxAge: 200 })`），先画完背景再 `live.publish(performance.now())`；断流调用 `live.unavailable()`，暂停调用 `live.pause()`。
  - **严禁**定时全屏截图、轮询录屏或将玻璃自身画回背景。无可靠背景时自动退回分层光影并如实告知用户。
  - 默认 `quality: 'auto'`（在 `high` / `standard` / `light` 三档间自适应，减少动态效果时关闭弹性位移与追光）。详情见 [`live.md`](file:///d:/project/academic_forum/.agent/skills/qyin-liquid-glass/references/live.md) 与 [`performance.md`](file:///d:/project/academic_forum/.agent/skills/qyin-liquid-glass/references/performance.md)。

### 步骤 6：工作台 `schema:3` 配置交接与工具命令（按需）
当用户使用 [`GlassStudio.html`](file:///d:/project/academic_forum/.agent/skills/qyin-liquid-glass/assets/preview/GlassStudio.html) 导出指令或 JSON 时：
1. 先核对目标名称与类型映射（`surface` / `button` / `tabs` / `slider` / `switch`），切勿按图标或同名 ID 盲猜，尤其是 `library` 场景模板。
2. 按四层顺序合并：`defaults` → `scenes.<scene>.defaults` → `groups.<type>` → `items.<id>.style`；每层先常规属性，再取当前主题（`light` / `dark`）。差异配置按属性合并，不得把未列出项当作删除。
3. 常用只读/复制命令（从项目根目录执行）：
   ```powershell
   node .agent/skills/qyin-liquid-glass/scripts/qyin.mjs check
   node .agent/skills/qyin-liquid-glass/scripts/qyin.mjs copy web public/glass surface,button --dry-run
   node .agent/skills/qyin-liquid-glass/scripts/qyin.mjs recipe path/to/config.json music button play dark
   node .agent/skills/qyin-liquid-glass/scripts/qyin.mjs map path/to/config.json path/to/targets.json light
   node .agent/skills/qyin-liquid-glass/scripts/qyin.mjs inspect public/glass
   ```
   完整参数见 [`tools.md`](file:///d:/project/academic_forum/.agent/skills/qyin-liquid-glass/references/tools.md) 与 [`recipe.md`](file:///d:/project/academic_forum/.agent/skills/qyin-liquid-glass/references/recipe.md)。

### 步骤 7：验收、质量守门与缓存穿透 (Verification & Quality Gate)
1. **交互重放验收**（详见 [`validation.md`](file:///d:/project/academic_forum/.agent/skills/qyin-liquid-glass/references/validation.md)）：重放原操作（静止、按住、拖过分界、拖出取消、松手、回弹中再次接住），复查目标与相邻未改控件、无障碍焦点、键盘操作与减少动态效果。
2. **轨道 B 诊断**：在浏览器控制台执行 `QyinGlass.inspect()` / `QyinGlass.inspect(element)` 排查 `background-unreadable`、`check-tab-fit`、`check-tab-mask`、`bare-label`、`stationary-paint`、`check-double-transform` 等提示。
3. **代码与规范校验**：
   - 运行 `npx tsc --noEmit`（若报历史遗留错误，按项目规范仅说明不擅自扩大修改面）。
   - 运行 `npm run lint`。
   - **强制调用 `quality_fix`**（`ai-quality-gate` MCP）完成 Phase 1 ESLint + Prettier 闭环，直至通过后再汇报完成。
4. **缓存穿透引导**：若修改了异步动态加载组件（`dynamic(..., { ssr: false })`）或内联/静态玻璃脚本，提醒用户按 `Ctrl + F5` 强制刷新浏览器缓存。

---

## Common Mistakes & Known Limits (常见反模式与已知限制)

1. **看似毛玻璃，实留硬边框**：加了 `backdrop-blur-xl` 却保留 `border border-zinc-200`。必须显式使用 `border-0`。
2. **滥用高饱和蓝紫霓虹光**：常态反射保持无色纯白，仅激活态使用单色温润微光晕。
3. **状态切换字体加粗**：禁止 `font-medium` 跳 `font-bold`，避免 1px 布局抖动。
4. **用定时截屏伪造动态折射**：动态折射严格依赖可合法读取的背景源；无法获取时（受保护画面、跨域图片、独立合成层）退回分层光影并说明限制。
5. **跨平台限制说明**：网页支持 HTML / React / Vue / WebView / Electron；Android View 与 Jetpack Compose 源码亦已随包提供，其中 Android 12 及以下采用网格模拟折射；实际真机触控延迟、功耗与温升需分别实测验证。
6. **直接覆盖手改运行库或 2.0 工程**：升级前务必备份可运行项目与配置，先用 `--dry-run` 预演并核对差异。
