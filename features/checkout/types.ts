import type { Totals } from "@/lib/money"
import type { ReceiptView } from "@/features/receipt/types"

export type PaymentMethod = "CASH" | "QRIS"

export type CheckoutInput = {
  items: { productId: number; quantity: number }[]
  promoCode: string | null
  paymentMethod: PaymentMethod
}

export type CheckoutResult =
  | { ok: true; order: { id: number; invoiceNumber: string; totals: Totals; paymentMethod: PaymentMethod } }
  | {
      ok: false
      error: "EMPTY_CART" | "UNKNOWN_PRODUCT" | "INSUFFICIENT_STOCK" | "PROMO_REJECTED"
      message: string
      productId?: number
    }

export type CheckoutActionState =
  | { ok: true; invoiceNumber: string; orderId: number; receipt: ReceiptView }
  | { ok: false; message: string }
