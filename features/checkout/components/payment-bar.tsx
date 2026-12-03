"use client"

import { Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { formatRupiah } from "@/lib/format"
import { cn } from "@/lib/utils"
import { useCheckout } from "@/features/checkout/hooks/use-checkout"
import type { PaymentMethod } from "@/features/checkout/types"
import type { ReceiptView } from "@/features/receipt/types"

const METHODS: { value: PaymentMethod; label: string }[] = [
  { value: "CASH", label: "Tunai" },
  { value: "QRIS", label: "QRIS" },
]

export function PaymentBar({
  subtotal,
  total,
  onPaid,
}: {
  subtotal: number
  total: number
  onPaid: (receipt: ReceiptView) => void
}) {
  const { method, setMethod, pending, error, disabled, promoBelowMinOrder, pay } = useCheckout({
    subtotal,
    onPaid,
  })

  return (
    <div className="flex flex-col gap-2">
      <div role="radiogroup" aria-label="Metode pembayaran" className="grid grid-cols-2 gap-2">
        {METHODS.map((m) => {
          const active = m.value === method
          return (
            <button
              key={m.value}
              role="radio"
              aria-checked={active}
              onClick={() => setMethod(m.value)}
              className={cn(
                "h-9 rounded-lg border text-sm font-medium transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
                active
                  ? "border-primary bg-primary/10 text-foreground"
                  : "border-border text-muted-foreground hover:text-foreground",
              )}
            >
              {m.label}
            </button>
          )
        })}
      </div>

      <Button onClick={pay} disabled={disabled} className="h-10 w-full justify-between px-4">
        <span className="flex items-center gap-2">
          {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
          {pending ? "Memproses…" : "Bayar Sekarang"}
        </span>
        <span className="text-sm font-semibold tabular-nums">{formatRupiah(total)}</span>
      </Button>

      {error && (
        <p className="text-xs text-destructive" role="alert">
          {error}
        </p>
      )}
      {promoBelowMinOrder && (
        <p className="text-xs text-muted-foreground">Promo tidak berlaku untuk total ini.</p>
      )}
    </div>
  )
}
