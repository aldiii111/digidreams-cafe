import type { ProductView } from "@/features/catalog/types"

export const ALL = "all"

export function filterProducts(
  products: ProductView[],
  categorySlug: string,
  query: string,
): ProductView[] {
  const q = query.trim().toLowerCase()
  return products.filter(
    (p) =>
      (categorySlug === ALL || p.categorySlug === categorySlug) &&
      (q === "" || p.name.toLowerCase().includes(q)),
  )
}
