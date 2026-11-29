"use client"

import { useDeferredValue, useMemo, useState } from "react"
import { ScrollArea } from "@/components/ui/scroll-area"
import { cn } from "@/lib/utils"
import type { Catalog } from "@/features/catalog/action/queries"
import { filterProducts, ALL } from "@/features/catalog/lib/filter"
import { useCart } from "@/features/cart/context/cart-context"
import { CatalogHeader } from "./catalog-header"
import { ProductCard } from "./product-card"
import { ProductGrid } from "./product-grid"

export function CatalogScreen({ catalog }: { catalog: Catalog }) {
  const cart = useCart()
  const [query, setQuery] = useState("")
  const [category, setCategory] = useState<string>(ALL)
  const deferredQuery = useDeferredValue(query)

  const visible = useMemo(
    () => filterProducts(catalog.products, category, deferredQuery),
    [catalog.products, category, deferredQuery],
  )

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <CatalogHeader
        query={query}
        onQueryChange={setQuery}
        category={category}
        onCategoryChange={setCategory}
        categories={catalog.categories}
      />

      <ScrollArea className="min-h-0 flex-1">
        <div className={cn("pr-3 pb-1", cart.lines.length > 0 && "pb-[76px] lg:pb-1")}>
          <ProductGrid isEmpty={visible.length === 0}>
            {visible.map((product, i) => (
              <li key={product.id} className="h-full">
                <ProductCard
                  product={product}
                  inCart={cart.quantityOf(product.id)}
                  onAdd={() => cart.add(product)}
                  priority={i < 4}
                />
              </li>
            ))}
          </ProductGrid>
        </div>
      </ScrollArea>
    </div>
  )
}

