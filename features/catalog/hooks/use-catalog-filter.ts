"use client"

import { useDeferredValue, useMemo, useState } from "react"
import type { ProductView } from "@/features/catalog/types"
import { ALL, filterProducts } from "@/features/catalog/lib/filter"

export function useCatalogFilter(products: ProductView[]) {
  const [query, setQuery] = useState("")
  const [category, setCategory] = useState<string>(ALL)
  const deferredQuery = useDeferredValue(query)

  const visible = useMemo(
    () => filterProducts(products, category, deferredQuery),
    [products, category, deferredQuery],
  )

  return { query, setQuery, category, setCategory, visible }
}
