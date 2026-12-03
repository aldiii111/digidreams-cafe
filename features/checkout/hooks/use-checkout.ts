"use client"

import { useState } from "react"
import { useCart } from "@/features/cart/context/cart-context"
import { submitOrder } from "@/features/checkout/action/actions"
import type { PaymentMethod } from "@/features/checkout/types"
import type { ReceiptView } from "@/features/receipt/types"

export function useCheckout({
  subtotal,
  onPaid,
}: {
  subtotal: number
  onPaid: (receipt: ReceiptView) => void
}) {
  const cart = useCart()
  const [method, setMethod] = useState<PaymentMethod>("CASH")
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const disabled = cart.lines.length === 0 || pending
  const promoBelowMinOrder = Boolean(cart.promo && subtotal < cart.promo.data.minOrder)

  async function pay() {
    setPending(true)
    setError(null)
    try {
      const result = await submitOrder({
        items: cart.lines.map((l) => ({ productId: l.product.id, quantity: l.quantity })),
        promoCode: cart.promo?.code ?? null,
        paymentMethod: method,
      })
      if (!result.ok) {
        setError(result.message)
        return
      }
      cart.clear()
      onPaid(result.receipt)
    } catch {
      setError("Pembayaran gagal. Coba lagi.")
    } finally {
      setPending(false)
    }
  }

  return { method, setMethod, pending, error, disabled, promoBelowMinOrder, pay }
}
