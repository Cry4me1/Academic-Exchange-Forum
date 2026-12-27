"use client";

import React, { useCallback, useRef } from "react";
import {
    GLASS_MATERIALS,
    type GlassMaterialPreset,
} from "@/lib/liquid-glass-tokens";
import { cn } from "@/lib/utils";

interface LiquidGlassPanelProps extends React.HTMLAttributes<HTMLDivElement> {
    children: React.ReactNode;
    spotlightRadius?: number;
    /** 材质预设：默认 frost（均衡磨砂 soft），可选 clear（清透）或 obsidian（黑曜石） */
    material?: GlassMaterialPreset;
    /** 是否启用光随鼠动无色纯白反射层 */
    glint?: boolean;
}

/**
 * Apple Liquid Glass 标准无边框光学面板（轨道 A）
 * - 零硬边框 (border-0) + 大曲率圆角 (rounded-3xl)
 * - 统一引用 @/lib/liquid-glass-tokens 材质真源
 * - 120fps DOM 原生 CSS 变量光随鼠动纯白漫反射（触屏与减弱动态自动关闭）
 */
export function LiquidGlassPanel({
    children,
    className,
    spotlightRadius = 220,
    material = "frost",
    glint = true,
    onMouseMove,
    onMouseLeave,
    ...props
}: LiquidGlassPanelProps) {
    const panelRef = useRef<HTMLDivElement>(null);

    const handleMouseMove = useCallback(
        (e: React.MouseEvent<HTMLDivElement>) => {
            const el = panelRef.current;
            if (el && glint) {
                const rect = el.getBoundingClientRect();
                el.style.setProperty("--mouse-x", `${e.clientX - rect.left}px`);
                el.style.setProperty("--mouse-y", `${e.clientY - rect.top}px`);
                el.style.setProperty("--spotlight-opacity", "1");
            }
            onMouseMove?.(e);
        },
        [glint, onMouseMove]
    );

    const handleMouseLeave = useCallback(
        (e: React.MouseEvent<HTMLDivElement>) => {
            const el = panelRef.current;
            if (el && glint) {
                el.style.setProperty("--spotlight-opacity", "0");
            }
            onMouseLeave?.(e);
        },
        [glint, onMouseLeave]
    );

    return (
        <div
            ref={panelRef}
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
            className={cn(
                "relative overflow-hidden rounded-3xl border-0",
                GLASS_MATERIALS[material],
                className
            )}
            {...props}
        >
            {/* 120fps 纯物理无色环境白光漫反射层（精细指针启用，减弱动态自动隐藏） */}
            {glint && (
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-0 transition-opacity duration-300 dark:opacity-20 [@media(hover:none)]:hidden motion-reduce:hidden"
                    style={{
                        opacity: "var(--spotlight-opacity, 0)",
                        background: `radial-gradient(${spotlightRadius}px circle at var(--mouse-x, -200px) var(--mouse-y, -200px), rgba(255,255,255,0.5), transparent 80%)`,
                    }}
                />
            )}
            <div className="relative z-10">{children}</div>
        </div>
    );
}
