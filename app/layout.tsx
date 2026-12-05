import './globals.css'
import Link from 'next/link'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Catálogo de Monedas',
  description: 'Colección personal de monedas',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="es">
      <body>
        <header className="bg-white border-b">
          <nav className="max-w-6xl mx-auto flex items-center justify-between p-4">
            <Link href="/" className="font-bold text-lg">
              🪙 Catálogo de Monedas
            </Link>
            <Link href="/admin" className="text-sm text-blue-600 hover:underline">
              Admin
            </Link>
          </nav>
        </header>
        {children}
      </body>
    </html>
  )
}