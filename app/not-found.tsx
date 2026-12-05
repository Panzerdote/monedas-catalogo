import Link from 'next/link'

export default function NotFound() {
  return (
    <main className="max-w-md mx-auto mt-20 text-center">
      <h1 className="text-2xl font-bold mb-2">No encontrada</h1>
      <p className="text-gray-600 mb-4">
        La moneda que buscas no existe o no está publicada.
      </p>
      <Link href="/" className="text-blue-600 hover:underline">
        Volver al catálogo
      </Link>
    </main>
  )
}