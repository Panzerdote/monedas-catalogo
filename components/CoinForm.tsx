'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase-browser'
import type { Coin } from '@/types/coin'

export default function CoinForm({ coin }: { coin?: Coin }) {
  const router = useRouter()
  const supabase = createClient()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const [form, setForm] = useState({
    country: coin?.country || '',
    denomination: coin?.denomination || '',
    year: coin?.year || new Date().getFullYear(),
    material: coin?.material || '',
    stock: coin?.stock ?? 0,
    is_for_trade: coin?.is_for_trade ?? false,
    is_published: coin?.is_published ?? false,
    conservation: coin?.conservation || '',
    reference: coin?.reference || '',
    notes: coin?.notes || '',
  })

  const [obverseFile, setObverseFile] = useState<File | null>(null)
  const [reverseFile, setReverseFile] = useState<File | null>(null)

  async function uploadImage(file: File, prefix: string) {
    const ext = file.name.split('.').pop()
    const path = `${prefix}-${Date.now()}.${ext}`
    const { error } = await supabase.storage
      .from('coin-images')
      .upload(path, file, { upsert: false })
    if (error) throw error
    const { data } = supabase.storage.from('coin-images').getPublicUrl(path)
    return data.publicUrl
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      let obverse_url = coin?.obverse_url ?? null
      let reverse_url = coin?.reverse_url ?? null

      if (obverseFile) obverse_url = await uploadImage(obverseFile, 'obverse')
      if (reverseFile) reverse_url = await uploadImage(reverseFile, 'reverse')

      const payload = {
        ...form,
        alignment: 'moneda' as const,
        conservation: form.conservation || null,
        reference: form.reference || null,
        notes: form.notes || null,
        obverse_url,
        reverse_url,
      }

      if (coin?.id) {
        const { error } = await supabase
          .from('coins')
          .update(payload)
          .eq('id', coin.id)
        if (error) throw error
      } else {
        const { error } = await supabase.from('coins').insert(payload)
        if (error) throw error
      }

      router.push('/admin')
      router.refresh()
    } catch (err: any) {
      setError(err.message || 'Error desconocido')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 bg-white p-6 rounded border">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <input
          placeholder="País *"
          value={form.country}
          onChange={(e) => setForm({ ...form, country: e.target.value })}
          className="border p-2 rounded"
          required
        />
        <input
          placeholder="Denominación *"
          value={form.denomination}
          onChange={(e) => setForm({ ...form, denomination: e.target.value })}
          className="border p-2 rounded"
          required
        />
        <input
          type="number"
          placeholder="Año *"
          value={form.year}
          onChange={(e) => setForm({ ...form, year: +e.target.value })}
          className="border p-2 rounded"
          required
        />
        <input
          placeholder="Material *"
          value={form.material}
          onChange={(e) => setForm({ ...form, material: e.target.value })}
          className="border p-2 rounded"
          required
        />
        <input
          type="number"
          min="0"
          placeholder="Stock *"
          value={form.stock}
          onChange={(e) => setForm({ ...form, stock: +e.target.value })}
          className="border p-2 rounded"
          required
        />
        <input
          placeholder="Conservación"
          value={form.conservation}
          onChange={(e) => setForm({ ...form, conservation: e.target.value })}
          className="border p-2 rounded"
        />
        <input
          placeholder="Referencia"
          value={form.reference}
          onChange={(e) => setForm({ ...form, reference: e.target.value })}
          className="border p-2 rounded"
        />
      </div>

      <textarea
        placeholder="Notas"
        value={form.notes}
        onChange={(e) => setForm({ ...form, notes: e.target.value })}
        className="w-full border p-2 rounded"
        rows={2}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div>
          <label className="block text-sm mb-1 font-medium">Foto Anverso</label>
          <input
            type="file"
            accept="image/*"
            onChange={(e) => setObverseFile(e.target.files?.[0] || null)}
            className="text-sm"
          />
          {coin?.obverse_url && !obverseFile && (
            <img src={coin.obverse_url} alt="Anverso actual" className="mt-2 h-24 object-contain" />
          )}
        </div>
        <div>
          <label className="block text-sm mb-1 font-medium">Foto Reverso</label>
          <input
            type="file"
            accept="image/*"
            onChange={(e) => setReverseFile(e.target.files?.[0] || null)}
            className="text-sm"
          />
          {coin?.reverse_url && !reverseFile && (
            <img src={coin.reverse_url} alt="Reverso actual" className="mt-2 h-24 object-contain" />
          )}
        </div>
      </div>

      <div className="flex gap-6">
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={form.is_for_trade}
            onChange={(e) => setForm({ ...form, is_for_trade: e.target.checked })}
          />
          Para intercambio
        </label>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={form.is_published}
            onChange={(e) => setForm({ ...form, is_published: e.target.checked })}
          />
          Publicada
        </label>
      </div>

      {error && <p className="text-red-600 text-sm">{error}</p>}

      <div className="flex gap-2">
        <button
          type="submit"
          disabled={loading}
          className="bg-blue-600 text-white px-6 py-2 rounded disabled:opacity-50"
        >
          {loading ? 'Guardando...' : coin ? 'Actualizar' : 'Crear moneda'}
        </button>
        <button
          type="button"
          onClick={() => router.push('/admin')}
          className="bg-gray-200 px-6 py-2 rounded"
        >
          Cancelar
        </button>
      </div>
    </form>
  )
}