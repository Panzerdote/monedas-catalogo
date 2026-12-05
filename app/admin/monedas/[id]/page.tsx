import { createServerSupabase } from '@/lib/supabase-server'
import { notFound, redirect } from 'next/navigation'
import CoinForm from '@/components/CoinForm'
import type { Coin } from '@/types/coin'

export const dynamic = 'force-dynamic'

export default async function EditarMoneda({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createServerSupabase()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/admin/login')

  const { data: coin } = await supabase
    .from('coins')
    .select('*')
    .eq('id', id)
    .single()

  if (!coin) notFound()

  return (
    <main className="max-w-2xl mx-auto p-4">
      <h1 className="text-2xl font-bold mb-4">Editar moneda</h1>
      <CoinForm coin={coin as Coin} />
    </main>
  )
}