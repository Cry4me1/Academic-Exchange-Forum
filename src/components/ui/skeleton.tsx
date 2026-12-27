import { cn } from "@/lib/utils"

function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      className={cn(
        "rounded-xl border-0 bg-zinc-200/65 dark:bg-white/[0.06] liquid-skeleton-shimmer",
        className
      )}
      {...props}
    />
  )
}

export { Skeleton }
