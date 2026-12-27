"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import { motion } from "framer-motion";
import { Flame, Home, LayoutGrid, MessageCircle, Plus } from "lucide-react";
import { useI18n } from "@/i18n/context";
import { GLASS_SOFT_PRESET } from "@/lib/liquid-glass-tokens";
import { loadQyinGlass, syncQyinGlassTheme } from "@/lib/qyin-glass-loader";
import { cn } from "@/lib/utils";
import type { QyinGlassHandle } from "@/types/qyin-glass";

interface MobileTabBarProps {
    currentUserId?: string | null;
    isDrawerOpen?: boolean;
    onOpenDrawer?: () => void;
    onToggleDrawer?: () => void;
}

export function MobileTabBar({
    isDrawerOpen,
    onOpenDrawer,
    onToggleDrawer,
}: MobileTabBarProps) {
    const { t } = useI18n();
    const { resolvedTheme } = useTheme();
    const pathname = usePathname();
    const barRef = useRef<HTMLDivElement>(null);
    const tabsHandleRef = useRef<QyinGlassHandle | null>(null);
    const [qyinReady, setQyinReady] = useState(false);

    const drawerRoutes = [
        "/leaderboard",
        "/duels",
        "/friends",
        "/favorites",
        "/collections",
        "/updates",
        "/profile",
        "/user",
        "/vip",
        "/settings",
    ];
    const isDrawerRouteActive = drawerRoutes.some((route) =>
        pathname.startsWith(route)
    );

    const tabs = [
        {
            name: t.nav.home,
            href: "/dashboard",
            icon: Home,
            type: "link" as const,
        },
        {
            name: t.nav.trending,
            href: "/trending",
            icon: Flame,
            type: "link" as const,
        },
        {
            name: "",
            href: "/posts/new",
            icon: Plus,
            type: "center" as const,
        },
        {
            name: t.nav.messages,
            href: "/messages",
            icon: MessageCircle,
            type: "link" as const,
        },
        {
            name: "板块",
            href: "#drawer",
            icon: LayoutGrid,
            type: "drawer" as const,
        },
    ];

    // 轨道 B（Qyin Liquid Glass 3.0）：连续切换栏 soft 柔和 + 均衡磨砂 + smooth 平滑放大镜
    useEffect(() => {
        const el = barRef.current;
        if (!el) return;
        let disposed = false;

        loadQyinGlass().then((api) => {
            if (!api || disposed || !barRef.current) return;
            const isDark = document.documentElement.classList.contains("dark");
            const handle = api.tabs(barRef.current, {
                darkInk: !isDark,
                tabMode: GLASS_SOFT_PRESET.tabMode,
                reflection: GLASS_SOFT_PRESET.reflection,
                material: GLASS_SOFT_PRESET.material,
                clarity: GLASS_SOFT_PRESET.clarity,
                opacity: GLASS_SOFT_PRESET.opacity,
                frost: GLASS_SOFT_PRESET.frost,
                shine: GLASS_SOFT_PRESET.shine,
                quality: GLASS_SOFT_PRESET.quality,
                tabIconScale: GLASS_SOFT_PRESET.tabIconScale,
                tabTextScale: GLASS_SOFT_PRESET.tabTextScale,
                tabMask: GLASS_SOFT_PRESET.tabMask,
                tabAccent: GLASS_SOFT_PRESET.tabAccent,
            });
            tabsHandleRef.current = handle;
            setQyinReady(true);
        });

        return () => {
            disposed = true;
            tabsHandleRef.current?.destroy();
            tabsHandleRef.current = null;
            setQyinReady(false);
        };
    }, []);

    useEffect(() => {
        const isDark = resolvedTheme === "dark";
        syncQyinGlassTheme(isDark ? "dark" : "light");
        tabsHandleRef.current?.update({ darkInk: !isDark });
    }, [resolvedTheme]);

    // 路由或抽屉状态变化时同步连续镜片位置，不重建弹簧
    useEffect(() => {
        tabsHandleRef.current?.sync?.();
    }, [pathname, isDrawerOpen]);

    return (
        <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 border-0 bg-white/80 dark:bg-zinc-950/80 backdrop-blur-2xl shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.85),0_-8px_32px_-4px_rgba(0,0,0,0.06)] dark:shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.15),0_-8px_32px_-4px_rgba(0,0,0,0.5)] pb-safe transition-all select-none">
            <div
                ref={barRef}
                role="tablist"
                aria-label="底部主导航"
                className="flex items-center justify-around h-14 px-2 relative"
            >
                {tabs.map((tab) => {
                    const isLink = tab.type === "link";
                    const isDrawer = tab.type === "drawer";
                    const isActive =
                        isLink &&
                        (pathname === tab.href ||
                            (tab.href !== "/dashboard" &&
                                pathname.startsWith(`${tab.href}/`)));
                    const Icon = tab.icon;

                    if (tab.type === "center") {
                        return (
                            <div
                                key="center-btn"
                                data-qg-action
                                className="relative -top-3.5 flex flex-col items-center"
                            >
                                <Link href={tab.href} aria-label="发起学术研讨">
                                    <motion.div
                                        whileTap={{ scale: 0.9 }}
                                        className="h-11 w-11 bg-zinc-950/90 hover:bg-zinc-900 text-white dark:bg-white/95 dark:text-zinc-950 dark:hover:bg-white rounded-full border-0 shadow-[0_6px_20px_-2px_rgba(0,0,0,0.32),inset_0_1px_1px_rgba(255,255,255,0.45)] dark:shadow-[0_6px_20px_-2px_rgba(255,255,255,0.2),inset_0_1px_1px_rgba(255,255,255,1)] flex items-center justify-center transition-transform"
                                    >
                                        <Icon className="h-5 w-5" strokeWidth={2.2} />
                                    </motion.div>
                                </Link>
                            </div>
                        );
                    }

                    if (isDrawer) {
                        const isTabActive = Boolean(isDrawerOpen || isDrawerRouteActive);
                        return (
                            <button
                                key="drawer-tab"
                                type="button"
                                role="tab"
                                data-qg-tab
                                aria-selected={isTabActive}
                                aria-label="展开全部板块"
                                onClick={onToggleDrawer || onOpenDrawer}
                                className="flex flex-col items-center justify-center w-14 h-full gap-0.5 relative border-0 bg-transparent cursor-pointer touch-manipulation select-none"
                            >
                                <Icon
                                    data-qg-icon
                                    className={cn(
                                        "h-4.5 w-4.5 transition-colors",
                                        isTabActive
                                            ? "text-zinc-950 dark:text-zinc-50"
                                            : "text-zinc-400 dark:text-zinc-500"
                                    )}
                                    strokeWidth={isTabActive ? 2.1 : 1.75}
                                />
                                <span
                                    data-qg-text
                                    className={cn(
                                        "text-[10px] font-medium tracking-tight transition-colors",
                                        isTabActive
                                            ? "text-zinc-950 dark:text-zinc-50"
                                            : "text-zinc-400 dark:text-zinc-500"
                                    )}
                                >
                                    {tab.name}
                                </span>
                                {isTabActive && !qyinReady && (
                                    <motion.div
                                        layoutId="mobile-tab-indicator"
                                        className="absolute -top-1 w-6 h-0.5 rounded-full bg-zinc-900 dark:bg-zinc-100 shadow-[0_0_6px_rgba(0,0,0,0.3)] dark:shadow-[0_0_8px_rgba(255,255,255,0.6)]"
                                        transition={{ type: "spring", stiffness: 350, damping: 30 }}
                                    />
                                )}
                            </button>
                        );
                    }

                    return (
                        <Link
                            key={tab.name}
                            href={tab.href}
                            role="tab"
                            data-qg-tab
                            aria-selected={isActive}
                            aria-current={isActive ? "page" : undefined}
                            className="flex flex-col items-center justify-center w-14 h-full gap-0.5 relative"
                        >
                            <Icon
                                data-qg-icon
                                className={cn(
                                    "h-4.5 w-4.5 transition-colors",
                                    isActive
                                        ? "text-zinc-950 dark:text-zinc-50"
                                        : "text-zinc-400 dark:text-zinc-500"
                                )}
                                strokeWidth={isActive ? 2.1 : 1.75}
                            />
                            <span
                                data-qg-text
                                className={cn(
                                    "text-[10px] font-medium transition-colors tracking-tight",
                                    isActive
                                        ? "text-zinc-950 dark:text-zinc-50"
                                        : "text-zinc-400 dark:text-zinc-500"
                                )}
                            >
                                {tab.name}
                            </span>
                            {isActive && !qyinReady && (
                                <motion.div
                                    layoutId="mobile-tab-indicator"
                                    className="absolute -top-1 w-6 h-0.5 rounded-full bg-zinc-900 dark:bg-zinc-100 shadow-[0_0_6px_rgba(0,0,0,0.3)] dark:shadow-[0_0_8px_rgba(255,255,255,0.6)]"
                                    transition={{ type: "spring", stiffness: 350, damping: 30 }}
                                />
                            )}
                        </Link>
                    );
                })}
            </div>
        </div>
    );
}
