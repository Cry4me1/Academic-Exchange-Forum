/**
 * Scholarly 全站共享 Apple Liquid Glass × Qyin Liquid Glass 3.0 令牌真源
 * 规则：border-0 + 高斯磨砂 + 菲涅尔内高光 + 环境漫射柔阴影；分割线一律为两端消融的微光缝。
 * 默认材质预设：soft 柔和反光 + 均衡磨砂（material: 0.72, quality: "auto"）。
 */

export { trackPointer120fps } from "@/lib/motion-tokens";

/** Qyin Liquid Glass 3.0 全站默认物理折射配方（亮白清透 · soft 柔和边缘） */
export const GLASS_SOFT_PRESET = {
    reflection: "soft" as const,
    material: 0.08,
    clarity: 0.95,
    opacity: 0.38,
    frost: 0.35,
    shine: 0.68,
    smoothing: 0.8,
    quality: "auto" as const,
    nesting: "blend" as const,
    tabMode: "smooth" as const,
    tabIconScale: 1.15,
    tabTextScale: 1.06,
    tabMask: true,
    tabAccent: false,
} as const;

/** 轻量玻璃材质预设语义（轨道 A Tailwind CSS 层） */
export type GlassMaterialPreset = "frost" | "clear" | "obsidian";

/** 标准玻璃面板（胶囊 / 卡片通用，亮白清透，圆角由调用方追加） */
export const GLASS =
    "border-0 bg-white/55 dark:bg-white/[0.07] backdrop-blur-2xl " +
    "shadow-[inset_0_1px_1px_rgba(255,255,255,0.96),inset_0_-1px_1px_rgba(255,255,255,0.35),0_8px_28px_-6px_rgba(15,23,42,0.055)] " +
    "dark:shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.16),0_8px_32px_-4px_rgba(0,0,0,0.45)]";

/** 主玻璃晶体面板（rounded-3xl 大曲率，清透亮白 soft 默认档） */
export const PANEL =
    "relative overflow-hidden rounded-3xl border-0 " +
    "bg-white/62 dark:bg-zinc-900/52 backdrop-blur-2xl " +
    "shadow-[inset_0_1px_1.5px_rgba(255,255,255,0.98),0_20px_56px_-12px_rgba(15,23,42,0.08),0_6px_24px_-4px_rgba(15,23,42,0.04)] " +
    "dark:shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.18),0_24px_64px_-12px_rgba(0,0,0,0.6)]";

/** 玻璃材质映射表（用于 LiquidGlassPanel 等通用容器） */
export const GLASS_MATERIALS: Record<GlassMaterialPreset, string> = {
    frost:
        "bg-white/62 dark:bg-zinc-900/52 backdrop-blur-2xl " +
        "shadow-[inset_0_1px_1.5px_rgba(255,255,255,0.98),0_12px_36px_-8px_rgba(15,23,42,0.05)] " +
        "dark:shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.18),0_12px_40px_-8px_rgba(0,0,0,0.38)]",
    clear:
        "bg-white/38 dark:bg-white/[0.06] backdrop-blur-xl " +
        "shadow-[inset_0_1px_1.5px_rgba(255,255,255,0.95),0_10px_30px_-8px_rgba(15,23,42,0.045)] " +
        "dark:shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.22),0_12px_36px_-8px_rgba(0,0,0,0.42)]",
    obsidian:
        "bg-zinc-950/82 dark:bg-zinc-950/88 backdrop-blur-2xl text-white " +
        "shadow-[inset_0_1px_1px_rgba(255,255,255,0.28),0_16px_48px_-10px_rgba(0,0,0,0.38)]",
};

/** 面板内嵌晶片（条款段落 / 表单分组），rounded-2xl，无边框 */
export const TILE =
    "rounded-2xl border-0 bg-white/60 dark:bg-white/[0.035] " +
    "shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.85),0_2px_10px_-4px_rgba(0,0,0,0.04)] " +
    "dark:shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.07)]";

/** 酸蚀雾面玻璃（冷银灰浅色 / 午夜靛蓝深色，带饱和度补偿与克制柔高光） */
export const MIST_GLASS =
    "border-0 bg-white/68 dark:bg-[#0d1424]/56 backdrop-blur-2xl backdrop-saturate-[1.45] " +
    "shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.78),0_12px_36px_-8px_rgba(15,23,42,0.08)] " +
    "dark:shadow-[inset_0_1px_0.5px_rgba(203,218,242,0.12),0_18px_48px_-10px_rgba(2,6,18,0.62)]";

/** 悬浮提示 / 浮层玻璃晶体（高可读对比度） */
export const TOOLTIP_GLASS =
    "rounded-2xl border-0 bg-white/94 dark:bg-zinc-900/94 text-zinc-800 dark:text-zinc-100 backdrop-blur-2xl " +
    "shadow-[0_12px_32px_-4px_rgba(0,0,0,0.12),0_2px_6px_rgba(0,0,0,0.04),inset_0_1px_1px_rgba(255,255,255,0.98)] " +
    "dark:shadow-[0_12px_32px_-4px_rgba(0,0,0,0.55),inset_0_1px_0.5px_rgba(255,255,255,0.18)]";

/** 水平消融光缝 */
export const DIVIDER_H =
    "h-[1px] w-full bg-gradient-to-r from-transparent via-zinc-200/80 dark:via-zinc-800/80 to-transparent";

/** 垂直消融光缝 */
export const DIVIDER_V =
    "w-[1px] h-4 bg-gradient-to-b from-transparent via-zinc-300/80 dark:via-zinc-700/60 to-transparent mx-1";

/** 面板顶部极细物理透光光缝 */
export const TOP_SEAM =
    "pointer-events-none absolute inset-x-8 top-0 h-[1px] bg-gradient-to-r from-transparent via-white/90 dark:via-white/25 to-transparent";

/** 黑曜石液态玻璃（Light）/ 白月光晶体（Dark）核心 CTA */
export const OBSIDIAN_CTA =
    "border-0 backdrop-blur-xl bg-zinc-950/85 hover:bg-zinc-900/95 text-white " +
    "shadow-[0_4px_16px_-2px_rgba(0,0,0,0.28),inset_0_1px_1px_rgba(255,255,255,0.38)] " +
    "dark:bg-white/90 dark:hover:bg-white dark:text-zinc-950 " +
    "dark:shadow-[0_4px_20px_-2px_rgba(255,255,255,0.12),inset_0_1px_1px_rgba(255,255,255,0.9)]";

/** 光随鼠动镜面漫射层的 radial-gradient（配合 trackPointer120fps 写入的 --mouse-x / --mouse-y） */
export const REFLEX_GRADIENT =
    "radial-gradient(360px circle at var(--mouse-x, 50%) var(--mouse-y, 0%), rgba(255,255,255,0.55), transparent 55%)";

/** 仅桌面精确指针 hover 时显现的镜面漫射层类名（需父级 group/panel） */
export const REFLEX_LAYER =
    "pointer-events-none absolute inset-0 z-0 opacity-0 transition-opacity duration-300 " +
    "[@media(hover:hover)_and_(pointer:fine)]:group-hover/panel:opacity-100 " +
    "dark:[@media(hover:hover)_and_(pointer:fine)]:group-hover/panel:opacity-20";

/** 学术衬线字体栈：优先思源宋体，缺失时 CJK 字形回落系统默认字体 */
export const SERIF_STACK =
    '"Noto Serif SC","Source Han Serif SC","Source Han Serif CN","Songti SC",ui-serif,Georgia,serif';

/** 琥珀金单色微光晕（激活态 / 强调） */
export const AMBER_AURA = "rgba(245,158,11,0.22)";

/** 天青单色微光晕（选中态 / 强调） */
export const SKY_AURA = "rgba(14,165,233,0.18)";

/** 琥珀金单色微光晕阴影（激活态） */
export const AMBER_AURA_SHADOW =
    "shadow-[0_4px_16px_-4px_rgba(245,158,11,0.28),inset_0_1px_0.5px_rgba(255,255,255,0.85)] " +
    "dark:shadow-[0_4px_16px_-4px_rgba(245,158,11,0.24),inset_0_1px_0.5px_rgba(255,255,255,0.14)]";

/** 统一缓动曲线 */
export const EASE_OUT_EXPO = [0.22, 1, 0.36, 1] as const;

/** Strong ease-out（与 globals.css --ease-out-snappy 一致） */
export const EASE_SNAPPY = [0.23, 1, 0.32, 1] as const;
