import { connection } from "next/server"
import { prisma } from "@/lib/db"
import type { Catalog } from "@/features/catalog/types"

export async function getCatalog(): Promise<Catalog> {
  await connection()
  const [categories, products] = await Promise.all([
    prisma.category.findMany({ orderBy: { id: "asc" }, select: { slug: true, name: true } }),
    prisma.product.findMany({
      orderBy: [{ categoryId: "asc" }, { name: "asc" }],
      select: {
        id: true,
        name: true,
        slug: true,
        price: true,
        stock: true,
        description: true,
        imageUrl: true,
        category: { select: { slug: true, name: true } },
      },
    }),
  ])

  return {
    categories,
    products: products.map(({ category, ...p }) => ({
      ...p,
      categorySlug: category.slug,
      categoryName: category.name,
    })),
  }
}
