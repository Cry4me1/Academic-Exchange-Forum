"use client"

import * as React from "react"
import * as SwitchPrimitive from "@radix-ui/react-switch"

import { prefersReducedMotionNow } from "@/lib/motion-tokens"
import { cn } from "@/lib/utils"

function mergeRefs<T>(
  ...refs: Array<React.Ref<T> | undefined>
): React.RefCallback<T> {
  return (node: T | null) => {
    for (const ref of refs) {
      if (typeof ref === "function") {
        ref(node)
      } else if (ref && "current" in ref) {
        (ref as React.MutableRefObject<T | null>).current = node
      }
    }
  }
}

/**
 * UI Moments 墨滴开关 × Apple Liquid Glass 无边框晶体升级
 * - 轨道内嵌黑曜石/白月光墨色 clip-path 圆形铺展层（WAAPI，原生可打断）
 * - 滑块切换时带极轻压扁回弹（260ms），兼容受控与非受控 Radix Switch
 */
const Switch = React.forwardRef<
  React.ElementRef<typeof SwitchPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof SwitchPrimitive.Root> & {
    size?: "sm" | "default"
  }
>(({ className, size = "default", ...props }, forwardedRef) => {
  const rootRef = React.useRef<HTMLButtonElement | null>(null)
  const fillRef = React.useRef<HTMLSpanElement | null>(null)
  const thumbRef = React.useRef<HTMLSpanElement | null>(null)
  const animsRef = React.useRef<Animation[]>([])

  React.useEffect(() => {
    const root = rootRef.current
    if (!root) return

    let prevState = root.getAttribute("data-state")

    const cancelAnims = () => {
      for (const anim of animsRef.current) anim.cancel()
      animsRef.current = []
    }

    const playToggleMorph = (isChecked: boolean) => {
      cancelAnims()
      const fill = fillRef.current
      const thumb = thumbRef.current
      if (!fill || !thumb || prefersReducedMotionNow()) return

      const originX = size === "sm" ? "8px" : "10px"
      const endX = size === "sm" ? "calc(100% - 8px)" : "calc(100% - 10px)"

      if (typeof thumb.animate === "function") {
        animsRef.current.push(
          thumb.animate(
            [
              { scale: "1 1" },
              { scale: "1.22 0.86", offset: 0.32 },
              { scale: "0.95 1.04", offset: 0.68 },
              { scale: "1 1" },
            ],
            { duration: 260, easing: "cubic-bezier(0.3, 0.7, 0.4, 1)" }
          )
        )
      }

      if (typeof fill.animate === "function") {
        animsRef.current.push(
          fill.animate(
            isChecked
              ? [
                  { clipPath: `circle(0px at ${originX} 50%)` },
                  { clipPath: `circle(10px at ${originX} 50%)`, offset: 0.2 },
                  { clipPath: `circle(140% at ${originX} 50%)` },
                ]
              : [
                  { clipPath: `circle(140% at ${endX} 50%)` },
                  { clipPath: `circle(10px at ${endX} 50%)`, offset: 0.7 },
                  { clipPath: `circle(0px at ${endX} 50%)` },
                ],
            {
              duration: isChecked ? 280 : 220,
              easing: "cubic-bezier(0.23, 1, 0.32, 1)",
            }
          )
        )
      }
    }

    const observer = new MutationObserver(() => {
      const nextState = root.getAttribute("data-state")
      if (nextState === prevState) return
      prevState = nextState
      playToggleMorph(nextState === "checked")
    })

    observer.observe(root, { attributes: true, attributeFilter: ["data-state"] })
    return () => {
      observer.disconnect()
      cancelAnims()
    }
  }, [size])

  const inkClipFallback =
    size === "sm"
      ? "group-data-[state=unchecked]/switch:[clip-path:circle(0px_at_8px_50%)] group-data-[state=checked]/switch:[clip-path:circle(140%_at_8px_50%)]"
      : "group-data-[state=unchecked]/switch:[clip-path:circle(0px_at_10px_50%)] group-data-[state=checked]/switch:[clip-path:circle(140%_at_10px_50%)]"

  return (
    <SwitchPrimitive.Root
      ref={mergeRefs(rootRef, forwardedRef)}
      data-slot="switch"
      data-size={size}
      className={cn(
        "peer group/switch relative isolate inline-flex shrink-0 items-center overflow-hidden rounded-full border-0 p-[2px] cursor-pointer outline-none select-none",
        "bg-zinc-200/80 dark:bg-white/[0.12]",
        "shadow-[inset_0_1px_2px_rgba(0,0,0,0.08),inset_0_-0.5px_0.5px_rgba(255,255,255,0.7)] dark:shadow-[inset_0_1px_2px_rgba(0,0,0,0.45),inset_0_0.5px_0.5px_rgba(255,255,255,0.08)]",
        "transition-[box-shadow,opacity] duration-180 ease-[var(--ease-out-snappy)]",
        "focus-visible:ring-[3px] focus-visible:ring-sky-500/35 disabled:cursor-not-allowed disabled:opacity-50",
        "data-[size=default]:h-5 data-[size=default]:w-9 data-[size=sm]:h-4 data-[size=sm]:w-7",
        className
      )}
      {...props}
    >
      {/* 墨色液态铺展层：纯 GPU clip-path，静态类名兜底 SSR 与减弱动态模式 */}
      <span
        ref={fillRef}
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-0 rounded-full bg-zinc-950/88 dark:bg-white/92",
          "shadow-[inset_0_1px_1px_rgba(255,255,255,0.28)] dark:shadow-[inset_0_1px_1px_rgba(255,255,255,0.95)]",
          inkClipFallback
        )}
      />
      <SwitchPrimitive.Thumb
        ref={thumbRef}
        data-slot="switch-thumb"
        className={cn(
          "relative z-10 pointer-events-none block rounded-full border-0 bg-white dark:bg-zinc-100 data-[state=checked]:dark:bg-zinc-950",
          "shadow-[0_2px_6px_rgba(0,0,0,0.18),inset_0_1px_0.5px_rgba(255,255,255,0.95)] dark:shadow-[0_2px_6px_rgba(0,0,0,0.4),inset_0_1px_0.5px_rgba(255,255,255,0.3)]",
          "transition-transform duration-260 ease-[var(--ease-apple-spring)] motion-reduce:transition-none will-change-transform",
          "group-data-[size=default]/switch:size-4 group-data-[size=default]/switch:data-[state=checked]:translate-x-4",
          "group-data-[size=sm]/switch:size-3 group-data-[size=sm]/switch:data-[state=checked]:translate-x-3",
          "data-[state=unchecked]:translate-x-0"
        )}
      />
    </SwitchPrimitive.Root>
  )
})
Switch.displayName = SwitchPrimitive.Root.displayName

export { Switch }
