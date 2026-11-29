import type { ActivePromo } from "../types"

export type { ActivePromo }

export function revalidatePromo(promo: ActivePromo | null, subtotal: number): ActivePromo | null {
  if (!promo) return null
  if (!promo.data.isActive) return null
  if (subtotal < promo.data.minOrder) return null
  return promo
}
