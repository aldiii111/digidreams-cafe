import type * as React from "react"
import { ShoppingCart } from "lucide-react"
import { cn } from "@/lib/utils"

export interface CartListProps {
  children?: React.ReactNode
  isEmpty: boolean
  className?: string
}

export function CartList({ children, isEmpty, className }: CartListProps) {
  if (isEmpty) {
    return (
      <div
        className={cn(
          "flex flex-1 flex-col items-center justify-center gap-1 py-10 text-center",
          className,
        )}
      >
        <ShoppingCart className="size-6 text-muted-foreground" aria-hidden />
        <p className="text-sm font-medium">Keranjang kosong</p>
        <p className="text-xs text-muted-foreground">Pilih menu dulu.</p>
      </div>
    )
  }

  return (
    <ul className={cn("divide-y divide-border py-1 pr-4", className)}>{children}</ul>
  )
}
