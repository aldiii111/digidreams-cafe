export type CartProduct = {
  id: number
  name: string
  price: number
  stock: number
  imageUrl: string | null
}

export type CartLineState = { product: CartProduct; quantity: number }