'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase-browser'

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const router = useRouter()
  const supabase = createClient()

  async function handleLogout() {
    await supabase.auth.signOut()
    router.push('/admin/login')
    router.refresh()
  }

  return (
    <div>
      <div className="bg-gray-800 text-white">
        <nav className="max-w-5xl mx-auto flex items-center justify-between p-3">
          <div className="flex gap-4">
            <Link href="/admin" className="hover:underline">
              Panel
            </Link>
            <Link href="/" className="hover:underline text-sm opacity-80">
              Ver catálogo
            </Link>
          </div>
          <button
            onClick={handleLogout}
            className="text-sm bg-gray-700 hover:bg-gray-600 px-3 py-1 rounded"
          >
            Cerrar sesión
          </button>
        </nav>
      </div>
      {children}
    </div>
  )
}