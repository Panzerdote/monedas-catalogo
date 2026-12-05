import { supabase } from './supabaseClient.js';
import { STORAGE_BUCKET } from './utils/constants.js';

export async function fetchCoins() {
  const { data, error } = await supabase
    .from('monedas')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function createCoin(payload, files = []) {
  const { data: coin, error } = await supabase
    .from('monedas')
    .insert(payload)
    .select('id')
    .single();
  if (error) throw error;

  if (files.length) {
    const urls = await uploadImages(files, coin.id);
    const { error: updErr } = await supabase
      .from('monedas')
      .update({ imagenes: urls })
      .eq('id', coin.id);
    if (updErr) throw updErr;
    return { ...coin, imagenes: urls };
  }
  return { ...coin, imagenes: [] };
}

export async function updateCoin(id, payload, newFiles = [], existingImages = []) {
  const { error } = await supabase.from('monedas').update(payload).eq('id', id);
  if (error) throw error;

  let finalImages = [...existingImages];
  if (newFiles.length) {
    const urls = await uploadImages(newFiles, id);
    finalImages = [...existingImages, ...urls];
    const { error: updErr } = await supabase
      .from('monedas')
      .update({ imagenes: finalImages })
      .eq('id', id);
    if (updErr) throw updErr;
  }
  return finalImages;
}

export async function deleteCoin(id) {
  const { data: coin } = await supabase.from('monedas').select('imagenes').eq('id', id).single();
  if (coin?.imagenes?.length) await deleteImages(coin.imagenes);

  const { error } = await supabase.from('monedas').delete().eq('id', id);
  if (error) throw error;
}

async function uploadImages(files, coinId) {
  const urls = [];
  for (const file of files) {
    const ext = file.name.split('.').pop().toLowerCase();
    const path = `${coinId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { data, error } = await supabase.storage.from(STORAGE_BUCKET).upload(path, file, {
      cacheControl: '3600',
      upsert: false
    });
    if (error) throw new Error(`Subida fallida: ${error.message}`);
    const { data: { publicUrl } } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(data.path);
    urls.push(publicUrl);
  }
  return urls;
}

async function deleteImages(imageUrls) {
  const paths = imageUrls.map(u => {
    try {
      const url = new URL(u);
      const parts = url.pathname.split(`/${STORAGE_BUCKET}/`);
      return parts[1] ? `${STORAGE_BUCKET}/${parts[1]}` : null;
    } catch { return null; }
  }).filter(Boolean);
  if (paths.length) await supabase.storage.from(STORAGE_BUCKET).remove(paths);
}

// NUEVA: Importar CSV
export async function importCSV(supabaseClient, text) {
  const lines = text.trim().split('\n');
  const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, ''));
  const rows = lines.slice(1).map(line => {
    const vals = line.split(',').map(v => v.trim().replace(/"/g, ''));
    return headers.reduce((obj, h, i) => { obj[h] = vals[i]; return obj; }, {});
  });

  const validRows = rows.map(r => ({
    nombre: r.nombre || r.name,
    pais: r.pais || r.country,
    año: parseInt(r.año || r.year || r.anio),
    valor_facial: r.valor_facial || r.face_value || null,
    composicion: r.composicion || r.composition || null,
    estado: r.estado || r.status || 'repetida',
    conservacion: r.conservacion || r.condition || null,
    descripcion: r.descripcion || r.notes || r.description || null,
    imagenes: []
  })).filter(r => r.nombre && r.pais && r.año);

  const { data, error } = await supabaseClient.from('monedas').insert(validRows).select();
  if (error) throw error;
  return data;
}
