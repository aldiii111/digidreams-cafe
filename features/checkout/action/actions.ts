"use server"

import { prisma } from "@/lib/db"
import { getReceipt } from "@/features/receipt/action/queries"
import { checkout } from "../lib/checkout"
import type { CheckoutActionState, CheckoutInput, CheckoutResult, PaymentMethod } from "@/features/checkout/types"

export async function submitOrder(input: {
  items: { productId: number; quantity: number }[]
  promoCode: string | null
  paymentMethod: PaymentMethod
}): Promise<CheckoutActionState> {
  const safe: CheckoutInput = {
    items: Array.isArray(input.items) ? input.items : [],
    promoCode: typeof input.promoCode === "string" ? input.promoCode : null,
    paymentMethod: input.paymentMethod,
  }

  const result: CheckoutResult = await checkout(prisma, safe, new Date())
  if (!result.ok) return { ok: false, message: result.message }

  const receipt = await getReceipt(result.order.invoiceNumber)
  if (!receipt) return { ok: false, message: "Struk gagal dimuat." }

  return {
    ok: true,
    invoiceNumber: result.order.invoiceNumber,
    orderId: result.order.id,
    receipt,
  }
}
