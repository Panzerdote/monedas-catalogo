import { createServerSupabase } from '@/lib/supabase-server'
import { notFound } from 'next/navigation'
import Link from 'next/link'

export default async function DetalleMoneda({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createServerSupabase()

  const { data: coin } = await supabase
    .from('coins')
    .select('*')
    .eq('id', id)
    .eq('is_published', true)
    .single()

  if (!coin) notFound()

  return (
    <main className="max-w-3xl mx-auto p-4">
      <Link href="/" className="text-blue-600 text-sm hover:underline">
        ← Volver al catálogo
      </Link>

      <h1 className="text-2xl font-bold mt-2 mb-4">
        {coin.denomination} · {coin.country} · {coin.year}
      </h1>

      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <div className="flex-1">
          <p className="text-sm text-gray-500 mb-1">Anverso</p>
          {coin.obverse_url ? (
            <img
              src={coin.obverse_url}
              alt="Anverso"
              className="w-full h-64 object-contain border rounded bg-white"
            />
          ) : (
            <div className="h-64 flex items-center justify-center bg-gray-100 rounded text-gray-400">
              Sin imagen
            </div>
          )}
        </div>
        <div className="flex-1">
          <p className="text-sm text-gray-500 mb-1">Reverso</p>
          {coin.reverse_url ? (
            <img
              src={coin.reverse_url}
              alt="Reverso"
              className="w-full h-64 object-contain border rounded bg-white"
            />
          ) : (
            <div className="h-64 flex items-center justify-center bg-gray-100 rounded text-gray-400">
              Sin imagen
            </div>
          )}
        </div>
      </div>

      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 bg-white p-4 rounded border">
        <Row label="País" value={coin.country} />
        <Row label="Denominación" value={coin.denomination} />
        <Row label="Año" value={String(coin.year)} />
        <Row label="Material" value={coin.material} />
        <Row label="Alineación" value={coin.alignment} />
        <Row label="Stock" value={String(coin.stock)} />
        {coin.conservation && <Row label="Conservación" value={coin.conservation} />}
        {coin.reference && <Row label="Referencia" value={coin.reference} />}
      </dl>

      {coin.notes && (
        <div className="mt-4 bg-white p-4 rounded border">
          <p className="font-semibold mb-1">Notas</p>
          <p className="text-gray-700 whitespace-pre-wrap">{coin.notes}</p>
        </div>
      )}

      {coin.is_for_trade && (
        <p className="mt-4 bg-green-100 text-green-800 p-2 rounded inline-block">
          ✓ Disponible para intercambio
        </p>
      )}
    </main>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between border-b py-1">
      <dt className="font-semibold text-gray-700">{label}</dt>
      <dd>{value}</dd>
    </div>
  )
}