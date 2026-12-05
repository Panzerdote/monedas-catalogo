import { createServerSupabase } from '@/lib/supabase-server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import DeleteButton from '@/components/DeleteButton'
import type { Coin } from '@/types/coin'

export const dynamic = 'force-dynamic'

export default async function AdminPanel() {
  const supabase = await createServerSupabase()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/admin/login')

  const { data: coins } = await supabase
    .from('coins')
    .select('*')
    .order('created_at', { ascending: false })

  return (
    <main className="max-w-5xl mx-auto p-4">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Panel de Administración</h1>
        <Link
          href="/admin/monedas/nueva"
          className="bg-green-600 text-white px-4 py-2 rounded"
        >
          + Nueva moneda
        </Link>
      </div>

      {!coins || coins.length === 0 ? (
        <p className="text-gray-500">Todavía no has añadido ninguna moneda.</p>
      ) : (
        <div className="overflow-x-auto bg-white rounded border">
          <table className="w-full text-sm">
            <thead className="bg-gray-100">
              <tr>
                <th className="p-2 text-left">Denominación</th>
                <th className="p-2 text-left">País</th>
                <th className="p-2">Año</th>
                <th className="p-2">Publicada</th>
                <th className="p-2">Intercambio</th>
                <th className="p-2">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {(coins as Coin[]).map((coin) => (
                <tr key={coin.id} className="border-t">
                  <td className="p-2">{coin.denomination}</td>
                  <td className="p-2">{coin.country}</td>
                  <td className="p-2 text-center">{coin.year}</td>
                  <td className="p-2 text-center">
                    {coin.is_published ? '✅' : '❌'}
                  </td>
                  <td className="p-2 text-center">
                    {coin.is_for_trade ? '✅' : '—'}
                  </td>
                  <td className="p-2 text-center space-x-3">
                    <Link
                      href={`/admin/monedas/${coin.id}`}
                      className="text-blue-600 hover:underline"
                    >
                      Editar
                    </Link>
                    <DeleteButton id={coin.id} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  )
}