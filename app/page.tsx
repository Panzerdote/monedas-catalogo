import { createServerSupabase } from '@/lib/supabase-server'
import CoinCard from '@/components/CoinCard'
import type { Coin } from '@/types/coin'

export const dynamic = 'force-dynamic'

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ pais?: string; q?: string }>
}) {
  const params = await searchParams
  const supabase = await createServerSupabase()

  let query = supabase
    .from('coins')
    .select('*')
    .eq('is_published', true)
    .order('country', { ascending: true })
    .order('year', { ascending: false })

  if (params.pais) query = query.eq('country', params.pais)
  if (params.q) {
    query = query.or(
      `denomination.ilike.%${params.q}%,year.eq.${Number(params.q) || 0}`
    )
  }

  const { data: coins } = await query

  const { data: countryRows } = await supabase
    .from('coins')
    .select('country')
    .eq('is_published', true)

  const countries = Array.from(
    new Set((countryRows ?? []).map((r) => r.country))
  ).sort()

  return (
    <main className="max-w-6xl mx-auto p-4">
      <h1 className="text-3xl font-bold mb-6">Catálogo</h1>

      <form className="flex flex-wrap gap-2 mb-6 bg-white p-3 rounded border">
        <select
          name="pais"
          defaultValue={params.pais || ''}
          className="border p-2 rounded"
        >
          <option value="">Todos los países</option>
          {countries.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <input
          name="q"
          placeholder="Buscar denominación o año..."
          defaultValue={params.q || ''}
          className="border p-2 rounded flex-1 min-w-[200px]"
        />
        <button
          type="submit"
          className="bg-blue-600 text-white px-4 py-2 rounded"
        >
          Filtrar
        </button>
      </form>

      {!coins || coins.length === 0 ? (
        <p className="text-gray-500">No hay monedas publicadas todavía.</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
          {(coins as Coin[]).map((coin) => (
            <CoinCard key={coin.id} coin={coin} />
          ))}
        </div>
      )}
    </main>
  )
}