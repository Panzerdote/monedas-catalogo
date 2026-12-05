export type Coin = {
  id: string
  country: string
  denomination: string
  year: number
  material: string
  alignment: 'moneda'
  stock: number
  is_for_trade: boolean
  is_published: boolean
  obverse_url: string | null
  reverse_url: string | null
  conservation: string | null
  reference: string | null
  notes: string | null
  created_at: string
  updated_at: string
}