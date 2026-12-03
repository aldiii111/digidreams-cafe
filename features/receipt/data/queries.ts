import { connection } from "next/server"
import { prisma } from "@/lib/db"
import type { ReceiptView } from "@/features/receipt/types"

export async function getReceipt(invoiceNumber: string): Promise<ReceiptView | null> {
  await connection()
  const order = await prisma.order.findUnique({
    where: { invoiceNumber },
    select: {
      invoiceNumber: true,
      createdAt: true,
      paymentMethod: true,
      subtotal: true,
      discount: true,
      tax: true,
      total: true,
      items: {
        select: {
          quantity: true,
          unitPrice: true,
          subtotal: true,
          product: { select: { name: true } },
        },
      },
    },
  })
  if (!order) return null

  return {
    ...order,
    items: order.items.map((i) => ({
      name: i.product.name,
      quantity: i.quantity,
      unitPrice: i.unitPrice,
      subtotal: i.subtotal,
    })),
  }
}
