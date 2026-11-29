import type { PromoLike } from "@/lib/money"

export type { PromoLike }

export type ActivePromo = { code: string; data: PromoLike }

export type PromoCheck =
  | { ok: true; promo: PromoLike }
  | { ok: false; reason: "UNKNOWN" | "INACTIVE" | "NOT_STARTED" | "EXPIRED" | "MIN_ORDER" }

export type PromoResult =
  | { ok: true; code: string; promo: PromoLike; message: string }
  | { ok: false; message: string }
