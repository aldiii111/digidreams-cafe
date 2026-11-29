import type * as React from "react"
import { cn } from "@/lib/utils"

export interface ProductGridProps {
  children?: React.ReactNode
  isEmpty: boolean
  className?: string
}

/**
 * ProductGrid renders the empty state when no products match,
 * or wraps the grid of product item children.
 */
export function ProductGrid({ children, isEmpty, className }: ProductGridProps) {
  if (isEmpty) {
    return (
      <div
        className={cn(
          "flex h-40 items-center justify-center rounded-xl border border-dashed text-sm text-muted-foreground",
          className,
        )}
      >
        Tidak ada menu yang cocok.
      </div>
    )
  }

  return (
    <ul className={cn("grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4", className)}>
      {children}
    </ul>
  )
}
