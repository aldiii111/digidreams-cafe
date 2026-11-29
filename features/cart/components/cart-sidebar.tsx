"use client"

import { useMemo, useState } from "react"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import { computeTotals } from "@/lib/money"
import { revalidatePromo } from "@/features/promo/lib/promo-revalidate"
import { useCart } from "@/features/cart/context/cart-context"
import { PaymentBar } from "@/features/checkout/components/payment-bar"
import { ReceiptModal } from "@/features/receipt/components/receipt-modal"
import type { ReceiptView } from "@/features/receipt/action/queries"
import { CartItem } from "./cart-item"
import { CartList } from "./cart-list"
import { CartMobileBar } from "./cart-mobile"
import { CartSummary } from "./cart-summary"
import { PromoForm } from "@/features/promo/components/promo-form"

export function CartSidebar() {
  const cart = useCart()
  const [paidReceipt, setPaidReceipt] = useState<ReceiptView | null>(null)

  const subtotal = useMemo(
    () => cart.lines.reduce((sum, l) => sum + l.product.price * l.quantity, 0),
    [cart.lines],
  )

  const promo = revalidatePromo(cart.promo, subtotal)
  const totals = computeTotals(
    cart.lines.map((l) => ({ price: l.product.price, quantity: l.quantity })),
    promo?.data ?? null,
  )

  const promoForm =
    cart.lines.length > 0 ? (
      <PromoForm
        subtotal={subtotal}
        activeCode={promo?.code ?? null}
        onApply={cart.setPromo}
        onClear={cart.clearPromo}
      />
    ) : null

  const paymentBar = (
    <PaymentBar subtotal={subtotal} total={totals.total} onPaid={setPaidReceipt} />
  )

  const footer = (withPromoForm: boolean) => (
    <div className="flex flex-col gap-3">
      {withPromoForm && promoForm}
      <CartSummary totals={totals} />
      {cart.lines.length > 0 && paymentBar}
    </div>
  )

  const isEmpty = cart.lines.length === 0
  const itemCount = cart.lines.reduce((n, l) => n + l.quantity, 0)

  const cartItems = cart.lines.map((line) => (
    <CartItem
      key={line.product.id}
      line={line}
      onIncrement={() => cart.increment(line.product.id)}
      onDecrement={() => cart.decrement(line.product.id)}
      onRemove={() => cart.remove(line.product.id)}
    />
  ))

  return (
    <>
      <aside
        aria-label="Keranjang"
        className="hidden min-h-0 flex-col lg:flex lg:rounded-xl lg:border lg:bg-card lg:p-4"
      >
        <div className="mb-2 flex items-baseline justify-between">
          <h2 className="text-sm font-semibold">Keranjang</h2>
          <span className="text-xs text-muted-foreground tabular-nums">
            {itemCount} item
          </span>
        </div>
        <div className="flex min-h-0 flex-1 flex-col">
          {isEmpty ? (
            <CartList isEmpty />
          ) : (
            <>
              <ScrollArea className="min-h-0 flex-1 overflow-hidden">
                <CartList isEmpty={false}>{cartItems}</CartList>
              </ScrollArea>
              <Separator className="my-2 shrink-0" />
              <div className="shrink-0 pb-1">{footer(true)}</div>
            </>
          )}
        </div>
      </aside>

      <CartMobileBar
        itemCount={itemCount}
        total={totals.total}
        promoSlot={promoForm}
        footer={footer(false)}
      >
        {cartItems}
      </CartMobileBar>

      <ReceiptModal receipt={paidReceipt} onClose={() => setPaidReceipt(null)} />
    </>
  )
}
