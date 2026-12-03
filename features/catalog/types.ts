export type ProductView = {
  id: number
  name: string
  slug: string
  price: number
  stock: number
  description?: string | null
  imageUrl: string | null
  categorySlug: string
  categoryName: string
}

export type Catalog = {
  categories: { slug: string; name: string }[]
  products: ProductView[]
}
