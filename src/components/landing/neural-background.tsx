"use client";

import { useEffect, useRef } from "react";
import { useTheme } from "next-themes";
import { cn } from "@/lib/utils";

interface Particle {
    x: number;
    y: number;
    vx: number;
    vy: number;
    radius: number;
    baseAlpha: number;
    color: string;
}

export interface NeuralBackgroundProps {
    className?: string;
    /** 暴露真实 canvas 供 QyinGlass liveBackdrop 动态折射取样 */
    onCanvasReady?: (canvas: HTMLCanvasElement | null) => void;
    /** 每帧绘制完成后通知（时间源与 performance.now() 同源） */
    onFrameReady?: (frameTime: number) => void;
}

export function NeuralBackground({
    className,
    onCanvasReady,
    onFrameReady,
}: NeuralBackgroundProps = {}) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const onCanvasReadyRef = useRef(onCanvasReady);
    const onFrameReadyRef = useRef(onFrameReady);
    const { resolvedTheme } = useTheme();

    useEffect(() => {
        onCanvasReadyRef.current = onCanvasReady;
    }, [onCanvasReady]);

    useEffect(() => {
        onFrameReadyRef.current = onFrameReady;
    }, [onFrameReady]);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        onCanvasReadyRef.current?.(canvas);

        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        let animationFrameId = 0;
        let width = (canvas.width = canvas.parentElement?.clientWidth || window.innerWidth);
        let height = (canvas.height = canvas.parentElement?.clientHeight || window.innerHeight);

        const isDark = resolvedTheme === "dark";
        const reducedMotion =
            typeof window !== "undefined" &&
            window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

        // 柔和优雅的学术粒子颜色
        const primaryColor = isDark ? "rgba(245, 158, 11, " : "rgba(234, 88, 12, ";
        const secondaryColor = isDark ? "rgba(168, 85, 247, " : "rgba(99, 102, 241, ";
        const lineColor = isDark ? "rgba(255, 255, 255, " : "rgba(30, 41, 59, ";

        // 自适应屏幕大小计算粒子数量
        const particleCount = Math.min(Math.floor((width * height) / 18000), 60);
        const particles: Particle[] = [];

        for (let i = 0; i < particleCount; i++) {
            particles.push({
                x: Math.random() * width,
                y: Math.random() * height,
                vx: (Math.random() - 0.5) * 0.3,
                vy: (Math.random() - 0.5) * 0.3,
                radius: Math.random() * 1.8 + 1.1,
                baseAlpha: Math.random() * 0.4 + 0.2,
                color: Math.random() > 0.45 ? primaryColor : secondaryColor,
            });
        }

        // 鼠标引力坐标
        const mouse = {
            x: -1000,
            y: -1000,
            radius: 170,
        };

        const handleMouseMove = (e: MouseEvent) => {
            const rect = canvas.getBoundingClientRect();
            mouse.x = e.clientX - rect.left;
            mouse.y = e.clientY - rect.top;
        };

        const handleMouseLeave = () => {
            mouse.x = -1000;
            mouse.y = -1000;
        };

        const handleResize = () => {
            if (!canvas) return;
            width = canvas.width = canvas.parentElement?.clientWidth || window.innerWidth;
            height = canvas.height = canvas.parentElement?.clientHeight || window.innerHeight;
            if (reducedMotion) {
                drawFrame(false);
            }
        };

        const maxDistance = 140;

        const drawFrame = (advance: boolean) => {
            // 纯净亮白 / 墨黑同源底色，保证折射采样清澈通透不发灰
            ctx.fillStyle = isDark ? "#07090e" : "#ffffff";
            ctx.fillRect(0, 0, width, height);

            // 极淡纯净冷暖柔光，让透明玻璃折射呈现柔和明亮的层次
            const warmGrad = ctx.createRadialGradient(
                width * 0.5,
                height * 0.04,
                0,
                width * 0.5,
                height * 0.04,
                width * 0.5
            );
            warmGrad.addColorStop(
                0,
                isDark ? "rgba(245, 158, 11, 0.14)" : "rgba(253, 224, 71, 0.08)"
            );
            warmGrad.addColorStop(1, "rgba(255, 255, 255, 0)");
            ctx.fillStyle = warmGrad;
            ctx.fillRect(0, 0, width, height);

            const coolGrad = ctx.createRadialGradient(
                width * 0.85,
                height * 0.18,
                0,
                width * 0.85,
                height * 0.18,
                width * 0.36
            );
            coolGrad.addColorStop(
                0,
                isDark ? "rgba(56, 189, 248, 0.1)" : "rgba(186, 230, 253, 0.16)"
            );
            coolGrad.addColorStop(1, "rgba(255, 255, 255, 0)");
            ctx.fillStyle = coolGrad;
            ctx.fillRect(0, 0, width, height);

            for (let i = 0; i < particles.length; i++) {
                const p = particles[i];

                const dx = mouse.x - p.x;
                const dy = mouse.y - p.y;
                const dist = Math.sqrt(dx * dx + dy * dy);

                if (advance) {
                    if (dist < mouse.radius && dist > 0) {
                        const force = (1 - dist / mouse.radius) * 0.65;
                        p.x -= (dx / dist) * force;
                        p.y -= (dy / dist) * force;
                    }

                    p.x += p.vx;
                    p.y += p.vy;

                    if (p.x < 0 || p.x > width) p.vx *= -1;
                    if (p.y < 0 || p.y > height) p.vy *= -1;
                }

                ctx.beginPath();
                ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
                ctx.fillStyle = `${p.color}${p.baseAlpha})`;
                ctx.fill();

                for (let j = i + 1; j < particles.length; j++) {
                    const p2 = particles[j];
                    const distP = Math.hypot(p.x - p2.x, p.y - p2.y);

                    if (distP < maxDistance) {
                        const alpha = (1 - distP / maxDistance) * (isDark ? 0.14 : 0.08);
                        ctx.beginPath();
                        ctx.moveTo(p.x, p.y);
                        ctx.lineTo(p2.x, p2.y);
                        ctx.strokeStyle = `${lineColor}${alpha})`;
                        ctx.lineWidth = 0.75;
                        ctx.stroke();
                    }
                }

                if (advance && dist < mouse.radius) {
                    const mouseAlpha = (1 - dist / mouse.radius) * (isDark ? 0.22 : 0.15);
                    ctx.beginPath();
                    ctx.moveTo(p.x, p.y);
                    ctx.lineTo(mouse.x, mouse.y);
                    ctx.strokeStyle = `${primaryColor}${mouseAlpha})`;
                    ctx.lineWidth = 0.9;
                    ctx.stroke();
                }
            }

            onFrameReadyRef.current?.(performance.now());
        };

        const render = () => {
            drawFrame(true);
            animationFrameId = requestAnimationFrame(render);
        };

        window.addEventListener("resize", handleResize);
        if (!reducedMotion) {
            window.addEventListener("mousemove", handleMouseMove, { passive: true });
            document.addEventListener("mouseleave", handleMouseLeave);
            render();
        } else {
            drawFrame(false);
        }

        return () => {
            if (animationFrameId) cancelAnimationFrame(animationFrameId);
            window.removeEventListener("resize", handleResize);
            window.removeEventListener("mousemove", handleMouseMove);
            document.removeEventListener("mouseleave", handleMouseLeave);
            onCanvasReadyRef.current?.(null);
        };
    }, [resolvedTheme]);

    return (
        <canvas
            ref={canvasRef}
            aria-hidden="true"
            className={cn(
                "absolute inset-0 h-full w-full pointer-events-none z-0 transition-opacity duration-700",
                className
            )}
        />
    );
}
