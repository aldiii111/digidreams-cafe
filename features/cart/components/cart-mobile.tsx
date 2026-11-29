"use client"

import type * as React from "react"
import { ShoppingCart } from "lucide-react"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { formatRupiah } from "@/lib/format"
import { CartList } from "./cart-list"

export interface CartMobileBarProps {
  itemCount: number
  total: number
  promoSlot?: React.ReactNode
  footer?: React.ReactNode
  children?: React.ReactNode
}

/**
 * Phone: fixed bar with the running total, opening the cart as a modal/sheet.
 */
export function CartMobileBar({
  itemCount,
  total,
  promoSlot,
  footer,
  children,
}: CartMobileBarProps) {
  if (itemCount === 0) return null

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t bg-background p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">
      <Dialog>
        <DialogTrigger
          render={
            <button className="flex min-h-11 w-full items-center justify-between rounded-lg bg-primary px-4 py-2.5 text-primary-foreground" />
          }
        >
          <span className="flex items-center gap-2 text-sm font-medium">
            <ShoppingCart className="size-4" aria-hidden />
            {itemCount} item
          </span>
          <span className="text-sm font-semibold tabular-nums">{formatRupiah(total)}</span>
        </DialogTrigger>
        <DialogContent className="flex h-[85dvh] max-h-[85dvh] flex-col">
          <DialogHeader className="shrink-0">
            <DialogTitle>Keranjang</DialogTitle>
            <DialogDescription>Ubah jumlah lalu lanjut ke pembayaran.</DialogDescription>
          </DialogHeader>
          <div className="flex min-h-0 flex-1 flex-col">
            <ScrollArea className="min-h-0 flex-1 overflow-hidden">
              <CartList isEmpty={itemCount === 0}>{children}</CartList>
            </ScrollArea>
            <Separator className="my-2 shrink-0" />
            <div className="shrink-0 pb-1">
              <div className="flex flex-col gap-3">
                {promoSlot}
                {footer}
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
