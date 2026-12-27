"use client"

import * as React from "react"
import * as RadioGroupPrimitive from "@radix-ui/react-radio-group"
import { CircleIcon } from "lucide-react"

import { cn } from "@/lib/utils"

function RadioGroup({
  className,
  ...props
}: React.ComponentProps<typeof RadioGroupPrimitive.Root>) {
  return (
    <RadioGroupPrimitive.Root
      data-slot="radio-group"
      className={cn("grid gap-3", className)}
      {...props}
    />
  )
}

function RadioGroupItem({
  className,
  ...props
}: React.ComponentProps<typeof RadioGroupPrimitive.Item>) {
  return (
    <RadioGroupPrimitive.Item
      data-slot="radio-group-item"
      className={cn(
        "aspect-square size-4 shrink-0 rounded-full border-0 cursor-pointer outline-none",
        "bg-zinc-200/75 dark:bg-white/[0.12] text-white dark:text-zinc-950",
        "shadow-[inset_0_1px_1.5px_rgba(0,0,0,0.08),inset_0_-0.5px_0.5px_rgba(255,255,255,0.8)] dark:shadow-[inset_0_1px_1.5px_rgba(0,0,0,0.42)]",
        "data-[state=checked]:bg-zinc-950/90 dark:data-[state=checked]:bg-white/92",
        "data-[state=checked]:shadow-[0_2px_8px_rgba(0,0,0,0.18),inset_0_1px_0.5px_rgba(255,255,255,0.35)]",
        "transition-[transform,background-color,box-shadow] duration-150 ease-[var(--ease-out-snappy)] motion-reduce:transition-none",
        "active:scale-[0.92] focus-visible:ring-[3px] focus-visible:ring-sky-500/35 disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      {...props}
    >
      <RadioGroupPrimitive.Indicator
        data-slot="radio-group-indicator"
        className="relative flex items-center justify-center animate-in zoom-in-75 duration-150 ease-[var(--ease-out-snappy)] motion-reduce:animate-none"
      >
        <CircleIcon className="fill-current absolute top-1/2 left-1/2 size-1.5 -translate-x-1/2 -translate-y-1/2" />
      </RadioGroupPrimitive.Indicator>
    </RadioGroupPrimitive.Item>
  )
}

export { RadioGroup, RadioGroupItem }
