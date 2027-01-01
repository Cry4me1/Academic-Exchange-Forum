"use client";

import { GLASS_SOFT_PRESET } from "@/lib/liquid-glass-tokens";
import type { QyinGlassAPI, QyinTheme } from "@/types/qyin-glass";

const STYLE_ID = "qyin-liquid-glass-style";
const SCRIPT_ORDER = [
    "/glass/core.js",
    "/glass/optics.js",
    "/glass/surface.js",
    "/glass/button.js",
    "/glass/tabs.js",
    "/glass/track.js",
    "/glass/slider.js",
] as const;

let loadPromise: Promise<QyinGlassAPI | null> | null = null;

function ensureStylesheet(): void {
    if (document.getElementById(STYLE_ID)) return;
    const link = document.createElement("link");
    link.id = STYLE_ID;
    link.rel = "stylesheet";
    link.href = "/glass/glass.css";
    document.head.appendChild(link);
}

function loadScriptOrdered(src: string): Promise<void> {
    return new Promise((resolve, reject) => {
        const existing = document.querySelector<HTMLScriptElement>(
            `script[data-qyin-src="${src}"]`
        );
        if (existing) {
            if (existing.dataset.loaded === "true") {
                resolve();
                return;
            }
            if (existing.dataset.failed === "true") {
                existing.remove();
            } else {
                existing.addEventListener("load", () => resolve(), { once: true });
                existing.addEventListener(
                    "error",
                    () => reject(new Error(`加载失败: ${src}`)),
                    { once: true }
                );
                return;
            }
        }
        const script = document.createElement("script");
        script.src = src;
        // async = false：浏览器并行下载全部脚本，但严格按插入顺序依次执行
        script.async = false;
        script.dataset.qyinSrc = src;
        script.addEventListener(
            "load",
            () => {
                script.dataset.loaded = "true";
                resolve();
            },
            { once: true }
        );
        script.addEventListener(
            "error",
            () => {
                script.dataset.failed = "true";
                reject(new Error(`加载失败: ${src}`));
            },
            { once: true }
        );
        document.head.appendChild(script);
    });
}

function detectDocumentTheme(): QyinTheme {
    if (typeof document === "undefined") return "auto";
    return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

/**
 * SSR 安全、幂等并行下载且按序执行 Qyin Liquid Glass 3.0 网页运行库
 * 默认配置全站统一的 soft 柔和 + 均衡磨砂（material: 0.72, quality: "auto"）。
 */
export function loadQyinGlass(theme?: QyinTheme): Promise<QyinGlassAPI | null> {
    if (typeof window === "undefined") return Promise.resolve(null);
    if (window.QyinGlass?.version === "3.0.0") {
        window.QyinGlass.configure({
            theme: theme ?? detectDocumentTheme(),
        });
        return Promise.resolve(window.QyinGlass);
    }

    if (!loadPromise) {
        loadPromise = (async () => {
            ensureStylesheet();
            await Promise.all(SCRIPT_ORDER.map(loadScriptOrdered));
            const api = window.QyinGlass ?? null;
            if (api) {
                api.configure({
                    reflection: GLASS_SOFT_PRESET.reflection,
                    material: GLASS_SOFT_PRESET.material,
                    quality: GLASS_SOFT_PRESET.quality,
                    clarity: GLASS_SOFT_PRESET.clarity,
                    smoothing: GLASS_SOFT_PRESET.smoothing,
                    nesting: GLASS_SOFT_PRESET.nesting,
                    theme: theme ?? detectDocumentTheme(),
                });
            }
            return api;
        })().catch((err) => {
            loadPromise = null;
            console.warn("[QyinGlass] 运行库加载失败，回退至轨道 A 分层光学：", err);
            return null;
        });
    }

    return loadPromise;
}

/**
 * 同步 next-themes 深浅色至已挂载的 QyinGlass 运行库
 */
export function syncQyinGlassTheme(theme: QyinTheme): void {
    if (typeof window === "undefined" || !window.QyinGlass) return;
    window.QyinGlass.configure({ theme });
}
