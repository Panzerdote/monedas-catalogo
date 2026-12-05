import Link from 'next/link'
import type { Coin } from '@/types/coin'

export default function CoinCard({ coin }: { coin: Coin }) {
  return (
    <Link
      href={`/moneda/${coin.id}`}
      className="border rounded-lg p-4 bg-white hover:shadow-lg transition-shadow"
    >
      <div className="flex gap-2 mb-2 justify-center items-center h-32">
        {coin.obverse_url ? (
          <img
            src={coin.obverse_url}
            alt="Anverso"
            className="max-h-32 object-contain"
          />
        ) : (
          <div className="text-gray-300 text-4xl">🪙</div>
        )}
        {coin.reverse_url && (
          <img
            src={coin.reverse_url}
            alt="Reverso"
            className="max-h-32 object-contain"
          />
        )}
      </div>
      <h3 className="font-bold">
        {coin.denomination} · {coin.country}
      </h3>
      <p className="text-gray-600 text-sm">
        {coin.year} · {coin.material}
      </p>
      <div className="flex gap-2 mt-2 flex-wrap">
        {coin.is_for_trade && (
          <span className="bg-green-100 text-green-800 text-xs px-2 py-1 rounded">
            Para intercambio
          </span>
        )}
        <span className="bg-gray-100 text-gray-700 text-xs px-2 py-1 rounded">
          Stock: {coin.stock}
        </span>
      </div>
    </Link>
  )
}