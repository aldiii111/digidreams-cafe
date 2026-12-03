export type ReceiptView = {
  invoiceNumber: string
  createdAt: Date
  paymentMethod: string
  subtotal: number
  discount: number
  tax: number
  total: number
  items: { name: string; quantity: number; unitPrice: number; subtotal: number }[]
}
