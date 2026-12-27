"use client"

import * as React from "react"
import * as CheckboxPrimitive from "@radix-ui/react-checkbox"

import { cn } from "@/lib/utils"

/**
 * UI Moments 划线清单对勾 × Apple Liquid Glass 无边框晶体复选框
 * - 去除硬线框，使用磨砂凹槽与黑曜石/白月光实心激活态
 * - 对勾 SVG 通过 stroke-dashoffset 220ms 逐笔绘出，支持减弱动态降级
 */
const Checkbox = React.forwardRef<
  React.ElementRef<typeof CheckboxPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof CheckboxPrimitive.Root>
>(({ className, ...props }, ref) => (
  <CheckboxPrimitive.Root
    ref={ref}
    data-slot="checkbox"
    className={cn(
      "group/checkbox peer relative inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-[5px] border-0 cursor-pointer outline-none select-none",
      "bg-zinc-200/75 dark:bg-white/[0.12]",
      "shadow-[inset_0_1px_1.5px_rgba(0,0,0,0.08),inset_0_-0.5px_0.5px_rgba(255,255,255,0.8)] dark:shadow-[inset_0_1px_1.5px_rgba(0,0,0,0.42)]",
      "data-[state=checked]:bg-zinc-950/90 dark:data-[state=checked]:bg-white/92",
      "data-[state=checked]:text-white dark:data-[state=checked]:text-zinc-950",
      "data-[state=checked]:shadow-[0_2px_8px_rgba(0,0,0,0.18),inset_0_1px_0.5px_rgba(255,255,255,0.35)] dark:data-[state=checked]:shadow-[0_2px_10px_rgba(255,255,255,0.16),inset_0_1px_0.5px_rgba(255,255,255,1)]",
      "data-[state=indeterminate]:bg-zinc-950/85 dark:data-[state=indeterminate]:bg-white/90 data-[state=indeterminate]:text-white dark:data-[state=indeterminate]:text-zinc-950",
      "transition-[transform,background-color,box-shadow] duration-180 ease-[var(--ease-out-snappy)] motion-reduce:transition-none",
      "active:scale-[0.92] focus-visible:ring-[3px] focus-visible:ring-sky-500/35 disabled:cursor-not-allowed disabled:opacity-50",
      className
    )}
    {...props}
  >
    <CheckboxPrimitive.Indicator
      forceMount
      className="pointer-events-none flex items-center justify-center text-current transition-opacity duration-150 data-[state=unchecked]:opacity-0 motion-reduce:transition-none"
    >
      <svg
        viewBox="0 0 12 12"
        className="h-3 w-3 fill-none stroke-current"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path
          d="M2.5 6.3 4.9 8.7 9.5 3.6"
          className="transition-[stroke-dashoffset] duration-220 ease-[var(--ease-out-snappy)] [stroke-dasharray:16] group-data-[state=unchecked]/checkbox:[stroke-dashoffset:16] group-data-[state=checked]/checkbox:[stroke-dashoffset:0] group-data-[state=indeterminate]/checkbox:opacity-0 motion-reduce:transition-none"
        />
        <path
          d="M3 6h6"
          className="transition-opacity duration-150 opacity-0 group-data-[state=indeterminate]/checkbox:opacity-100 motion-reduce:transition-none"
        />
      </svg>
    </CheckboxPrimitive.Indicator>
  </CheckboxPrimitive.Root>
))
Checkbox.displayName = CheckboxPrimitive.Root.displayName

export { Checkbox }
