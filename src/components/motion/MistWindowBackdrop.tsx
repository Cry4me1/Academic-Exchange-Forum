"use client";

import { useEffect, useRef, useState } from "react";
import { useTheme } from "next-themes";
import { cn } from "@/lib/utils";
import {
  createMistScene,
  renderMistFrame,
  resolveMistPalette,
  type MistWindowVariant,
} from "./mist-window-renderer";

export interface MistWindowBackdropProps {
  /** 场景预设：决定冷银灰/午夜靛蓝色温与光影密度 */
  variant: MistWindowVariant;
  /** full = 完整雾窗底色；overlay = 透明氛围叠层（用于已有粒子/星海/封面的区域） */
  mode?: "full" | "overlay";
  /** 是否在雾窗上绘制克制的水汽凝痕 */
  showDroplets?: boolean;
  /** 是否在雾窗背后绘制极淡学术轨道弧影 */
  showArcs?: boolean;
  /** 是否启用 2.5%–3.5% SVG 微颗粒酸蚀噪点层 */
  showGrain?: boolean;
  className?: string;
}

const FROST_VEIL_MAP: Record<MistWindowVariant, string> = {
  auth: "bg-slate-100/28 dark:bg-[#0d1424]/26 backdrop-blur-[2px]",
  landing: "bg-slate-100/18 dark:bg-[#0d1424]/18",
  updates: "bg-slate-100/26 dark:bg-[#0b1120]/28 backdrop-blur-[1.5px]",
  welcome: "bg-slate-100/26 dark:bg-[#0d1424]/26 backdrop-blur-[2px]",
  annual: "bg-[#0a1020]/16",
  banner: "bg-slate-100/14 dark:bg-[#0a1020]/18",
};

/**
 * 学术雾窗氛围背景组件（Mist Window Backdrop）
 * 四层光学构成：Canvas 2D 低饱和意象光影 -> 高斯磨砂薄纱层 -> 四边顺滑羽化 -> 微颗粒噪点。
 * 严格遵循零硬边框规范；prefers-reduced-motion 自动降级为单帧静态雾窗。
 */
export function MistWindowBackdrop({
  variant,
  mode = "full",
  showDroplets = true,
  showArcs = true,
  showGrain = true,
  className,
}: Readonly<MistWindowBackdropProps>) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const isDark = mounted ? resolvedTheme === "dark" : false;
    const isOverlay = mode === "overlay";
    const palette = resolveMistPalette(variant, isDark, isOverlay);
    const scene = createMistScene(variant, showDroplets);
    const reducedMotion =
      typeof window !== "undefined" &&
      Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);

    let width = 0;
    let height = 0;
    let rafId = 0;
    let lastTs = 0;
    let elapsed = 0;
    let paused = document.hidden;

    const drawStatic = () => {
      renderMistFrame({
        ctx,
        width,
        height,
        time: elapsed,
        dt: 0,
        scene,
        palette,
        advance: false,
        showArcs,
      });
    };

    const resize = () => {
      const rect = container.getBoundingClientRect();
      const nextW = Math.max(1, Math.round(rect.width));
      const nextH = Math.max(1, Math.round(rect.height));
      // 柔和雾画板限制 DPR ≤ 1.5，兼顾清晰度与 GPU 填充率
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = nextW;
      height = nextH;
      canvas.width = Math.round(nextW * dpr);
      canvas.height = Math.round(nextH * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawStatic();
    };

    const tick = (ts: number) => {
      if (paused) {
        rafId = 0;
        return;
      }
      const dt = lastTs === 0 ? 0.016 : Math.min((ts - lastTs) / 1000, 0.05);
      lastTs = ts;
      elapsed += dt;

      renderMistFrame({
        ctx,
        width,
        height,
        time: elapsed,
        dt,
        scene,
        palette,
        advance: true,
        showArcs,
      });
      rafId = window.requestAnimationFrame(tick);
    };

    const onVisibility = () => {
      paused = document.hidden;
      if (paused && rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      } else if (!paused && !reducedMotion && !rafId) {
        lastTs = 0;
        rafId = window.requestAnimationFrame(tick);
      }
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);
    document.addEventListener("visibilitychange", onVisibility);

    if (!reducedMotion && !paused) {
      rafId = window.requestAnimationFrame(tick);
    }

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [variant, mode, showDroplets, showArcs, resolvedTheme, mounted]);

  const defaultPosition =
    variant === "banner" ? "absolute inset-0" : "fixed inset-0";

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={cn(
        "pointer-events-none overflow-hidden select-none z-0",
        defaultPosition,
        className,
      )}
    >
      {/* 层 1：Canvas 2D 低饱和意象光影 + 学术弧影 + 克制水汽凝痕 */}
      <canvas
        ref={canvasRef}
        className="block h-full w-full"
      />

      {/* 层 2：冷银灰 / 午夜靛蓝高柔度磨砂薄纱 */}
      <div className={cn("absolute inset-0", FROST_VEIL_MAP[variant])} />

      {/* 层 3：四边顺滑羽化遮罩（兼容深浅色与年度暗夜） */}
      <div
        className={cn(
          "absolute inset-0",
          variant === "annual"
            ? "mist-window-feather-dark"
            : "mist-window-feather",
        )}
      />

      {/* 层 4：SVG 微颗粒酸蚀噪点（零网络请求、消除色带） */}
      {showGrain && (
        <div
          className={cn(
            "absolute inset-0",
            variant === "annual"
              ? "mist-window-grain opacity-[0.045]"
              : "mist-window-grain",
          )}
        />
      )}
    </div>
  );
}
