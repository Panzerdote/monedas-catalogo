import { supabase } from './supabaseClient.js';
import { getSession, signInWithEmail, signOut, onAuthChange } from './auth.js';
import { fetchCoins, createCoin, updateCoin, deleteCoin } from './coins.js';
import { renderGrid } from './ui/render.js';
import { showAdminPanel } from './ui/adminPanel.js';
import { toast } from './ui/toast.js';
import { validateCoinForm, debounce, fmt } from './utils/helpers.js';
import { ESTADOS, CONSERVACION, MAX_IMAGES, MAX_FILE_SIZE, ALLOWED_TYPES } from './utils/constants.js';
import './style.css';

// Estado
let currentUser = null;
let coins = [];
let allPaises = new Set();
let allAños = new Set();
let editingCoinId = null;
let deleteCoinId = null;
let selectedFiles = [];

// DOM Elements
const els = {
  hero: document.getElementById('hero'),
  stats: document.getElementById('stats'),
  toolbar: document.getElementById('toolbar'),
  coinGrid: document.getElementById('coinGrid'),
  emptyState: document.getElementById('emptyState'),
  loadingState: document.getElementById('loadingState'),
  adminBar: document.getElementById('adminBar'),
  adminUser: document.getElementById('adminUser'),
  btnAddCoin: document.getElementById('btnAddCoin'),
  btnFirstCoin: document.getElementById('btnFirstCoin'),
  btnLogout: document.getElementById('btnLogout'),
  btnAdminPanel: document.getElementById('btnAdminPanel'),
  searchInput: document.getElementById('searchInput'),
  filterEstado: document.getElementById('filterEstado'),
  filterPais: document.getElementById('filterPais'),
  filterAño: document.getElementById('filterAño'),
  navLinks: document.querySelectorAll('.nav-link'),
  coinModal: document.getElementById('coinModal'),
  deleteModal: document.getElementById('deleteModal'),
  modalClose: document.getElementById('modalClose'),
  modalCancel: document.getElementById('modalCancel'),
  modalSave: document.getElementById('modalSave'),
  modalTitle: document.getElementById('modalTitle'),
  coinForm: document.getElementById('coinForm'),
  coinId: document.getElementById('coinId'),
  coinNombre: document.getElementById('coinNombre'),
  coinPais: document.getElementById('coinPais'),
  coinAño: document.getElementById('coinAño'),
  coinValor: document.getElementById('coinValor'),
  coinComposicion: document.getElementById('coinComposicion'),
  coinEstado: document.getElementById('coinEstado'),
  coinConservacion: document.getElementById('coinConservacion'),
  coinDescripcion: document.getElementById('coinDescripcion'),
  uploadZone: document.getElementById('uploadZone'),
  fileInput: document.getElementById('fileInput'),
  uploadPreview: document.getElementById('uploadPreview'),
  uploadHint: document.getElementById('uploadHint'),
  deleteCancel: document.getElementById('deleteCancel'),
  deleteConfirm: document.getElementById('deleteConfirm'),
  deleteCoinName: document.getElementById('deleteCoinName'),
  toastContainer: document.getElementById('toastContainer'),
};

// Exponer refreshCoins globalmente para el panel admin
window.refreshCoins = loadCoins;

// ============================================================
// INIT
// ============================================================
async function init() {
  // Verificar sesión existente
  const session = await getSession();
  if (session) setAdmin(session.user);

  // Escuchar cambios de auth
  onAuthChange((session) => setAdmin(session?.user || null));

  await loadCoins();
  bindEvents();
}

document.addEventListener('DOMContentLoaded', init);

// ============================================================
// AUTH & ADMIN STATE
// ============================================================
function setAdmin(user) {
  currentUser = user;
  const isAdmin = !!user;
  els.adminBar.style.display = isAdmin ? 'flex' : 'none';
  setTimeout(() => els.adminBar.classList.toggle('visible', isAdmin), 10);
  els.btnAddCoin.style.display = isAdmin ? 'inline-flex' : 'none';
  els.btnFirstCoin.style.display = isAdmin ? 'inline-flex' : 'none';
  els.btnAdminPanel.style.display = isAdmin ? 'inline-flex' : 'none';
  if (isAdmin) {
    els.adminUser.textContent = user.email || user.id.slice(0, 8);
    els.hero.style.display = 'none';
    els.stats.style.display = 'grid';
    els.toolbar.style.display = 'flex';
  } else {
    els.hero.style.display = 'block';
    els.stats.style.display = 'none';
    els.toolbar.style.display = 'none';
  }
  renderGrid();
}

// ============================================================
// COINS CRUD
// ============================================================
async function loadCoins() {
  setLoading(true);
  try {
    const { data, error } = await supabase.from('monedas').select('*').order('created_at', { ascending: false });
    if (error) throw error;
    coins = data || [];
    allPaises = new Set(coins.map(c => c.pais).filter(Boolean));
    allAños = new Set(coins.map(c => c.año).filter(Boolean));
    updateFilters();
    updateStats();
    renderGrid();
  } catch (err) {
    console.error(err);
    toast('Error cargando monedas: ' + err.message, 'error');
    els.coinGrid.innerHTML = '';
    els.loadingState.style.display = 'none';
    els.emptyState.style.display = 'block';
  }
}

function setLoading(show) {
  els.loadingState.style.display = show ? 'flex' : 'none';
  els.coinGrid.style.display = show ? 'none' : 'grid';
  els.emptyState.style.display = 'none';
}

function updateFilters() {
  const currentPais = els.filterPais.value;
  els.filterPais.innerHTML = '<option value="">Todos los países</option>' +
    Array.from(allPaises).sort().map(p => `<option value="${fmt.escapeHtml(p)}"${p === currentPais ? ' selected' : ''}>${fmt.escapeHtml(p)}</option>`).join('');
  const currentAño = els.filterAño.value;
  els.filterAño.innerHTML = '<option value="">Todos los años</option>' +
    Array.from(allAños).sort((a, b) => b - a).map(a => `<option value="${a}"${a === currentAño ? ' selected' : ''}>${a}</option>`).join('');
}

function updateStats() {
  document.getElementById('stat-total').textContent = coins.length;
  document.getElementById('stat-repetidas').textContent = coins.filter(c => c.estado === 'repetida').length;
  document.getElementById('stat-unicas').textContent = coins.filter(c => c.estado === 'unica').length;
  document.getElementById('stat-intercambio').textContent = coins.filter(c => c.estado === 'intercambio').length;
}

function getFilteredCoins() {
  const search = els.searchInput.value.toLowerCase().trim();
  const estadoFilter = els.filterEstado.value;
  const paisFilter = els.filterPais.value;
  const añoFilter = els.filterAño.value;
  return coins.filter(coin => {
    if (search && !`${coin.nombre} ${coin.pais} ${coin.año} ${coin.descripcion || ''} ${coin.valor_facial || ''} ${coin.composicion || ''}`.toLowerCase().includes(search)) return false;
    if (estadoFilter && coin.estado !== estadoFilter) return false;
    if (paisFilter && coin.pais !== paisFilter) return false;
    if (añoFilter && String(coin.año) !== añoFilter) return false;
    return true;
  });
}

// ============================================================
// RENDER
// ============================================================
function renderGrid() {
  const filtered = getFilteredCoins();
  if (filtered.length === 0) {
    els.coinGrid.innerHTML = '';
    els.coinGrid.style.display = 'none';
    els.emptyState.style.display = 'block';
    els.btnFirstCoin.style.display = currentUser ? 'inline-flex' : 'none';
    return;
  }
  els.emptyState.style.display = 'none';
  els.coinGrid.style.display = 'grid';
  els.coinGrid.innerHTML = filtered.map(c => renderCoinCard(c, !!currentUser)).join('');

  els.coinGrid.querySelectorAll('.btn-edit').forEach(btn => {
    btn.onclick = e => { e.stopPropagation(); openEditModal(btn.closest('.coin-card').dataset.id); };
  });
  els.coinGrid.querySelectorAll('.btn-delete').forEach(btn => {
    btn.onclick = e => { e.stopPropagation(); openDeleteModal(btn.closest('.coin-card').dataset.id); };
  });
}

function renderCoinCard(coin, isAdmin) {
  const img = coin.imagenes?.[0];
  const badgeClass = { repetida: 'badge-repetida', unica: 'badge-unica', intercambio: 'badge-intercambio' }[coin.estado] || '';
  const badgeLabel = { repetida: 'Repetida', unica: 'Única', intercambio: 'Intercambio' }[coin.estado] || coin.estado;

  return `
    <article class="coin-card" data-id="${coin.id}" role="listitem">
      <div class="coin-image">
        ${img ? `<img src="${fmt.escapeHtml(img)}" alt="${fmt.escapeHtml(coin.nombre)}" loading="lazy">` : `<div class="placeholder"><svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/></svg></div>`}
        ${badgeLabel ? `<span class="coin-badge ${badgeClass}">${badgeLabel}</span>` : ''}
      </div>
      <div class="coin-info">
        <div class="coin-header">
          <h3 class="coin-title">${fmt.escapeHtml(coin.nombre)}</h3>
          <span class="coin-year">${fmt.escapeHtml(coin.año)}</span>
        </div>
        <div class="coin-meta">
          <span><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>${fmt.escapeHtml(coin.pais)}</span>
          ${coin.valor_facial ? `<span><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>${fmt.escapeHtml(coin.valor_facial)}</span>` : ''}
          ${coin.composicion ? `<span><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg>${fmt.escapeHtml(coin.composicion)}</span>` : ''}
        </div>
        ${coin.descripcion ? `<p class="coin-description">${fmt.escapeHtml(coin.descripcion)}</p>` : ''}
        <div class="coin-footer">
          <span style="font-size:.75rem;color:var(--ink-muted)">${coin.imagenes?.length || 0} foto${coin.imagenes?.length !== 1 ? 's' : ''}</span>
          ${isAdmin ? `
            <div class="coin-actions">
              <button class="coin-action-btn btn-edit" aria-label="Editar ${fmt.escapeHtml(coin.nombre)}" title="Editar"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg></button>
              <button class="coin-action-btn btn-delete" aria-label="Eliminar ${fmt.escapeHtml(coin.nombre)}" title="Eliminar"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg></button>
            </div>` : ''}
        </div>
      </div>
    </article>
  `;
}

// ============================================================
// MODALS & FORMS
// ============================================================
function openModal(modal) { modal.classList.add('open'); document.body.style.overflow = 'hidden'; setTimeout(() => modal.querySelector('button, input, select, textarea, [tabindex="0"]')?.focus(), 100); }
function closeModal(modal) { modal.classList.remove('open'); document.body.style.overflow = ''; }

function resetForm() {
  els.coinForm.reset();
  els.coinId.value = '';
  selectedFiles = [];
  els.uploadZone.classList.remove('has-files');
  els.uploadPreview.innerHTML = '';
  els.modalTitle.textContent = 'Añadir moneda';
  els.coinForm.querySelectorAll('.error').forEach(el => el.classList.remove('error'));
  els.coinForm.querySelectorAll('.form-error.visible').forEach(el => el.classList.remove('visible'));
  validateForm();
}

function openAddModal() { editingCoinId = null; resetForm(); openModal(els.coinModal); }

function openEditModal(id) {
  const coin = coins.find(c => c.id === id); if (!coin) return;
  editingCoinId = id;
  els.modalTitle.textContent = 'Editar moneda';
  els.coinId.value = coin.id;
  els.coinNombre.value = coin.nombre || '';
  els.coinPais.value = coin.pais || '';
  els.coinAño.value = coin.año || '';
  els.coinValor.value = coin.valor_facial || '';
  els.coinComposicion.value = coin.composicion || '';
  els.coinEstado.value = coin.estado || '';
  els.coinConservacion.value = coin.conservacion || '';
  els.coinDescripcion.value = coin.descripcion || '';
  selectedFiles = []; els.uploadPreview.innerHTML = '';
  if (coin.imagenes?.length) {
    els.uploadZone.classList.add('has-files');
    coin.imagenes.forEach((url, i) => {
      const item = document.createElement('div');
      item.className = 'upload-preview-item';
      item.innerHTML = `<img src="${fmt.escapeHtml(url)}" alt="Imagen ${i+1}"><button type="button" aria-label="Eliminar imagen ${i+1}">&times;</button>`;
      item.querySelector('button').onclick = e => { e.stopPropagation(); coin.imagenes.splice(i, 1); item.remove(); if (!coin.imagenes.length) els.uploadZone.classList.remove('has-files'); };
      els.uploadPreview.appendChild(item);
    });
  }
  validateForm();
  openModal(els.coinModal);
}

function validateForm() {
  let valid = true;
  const fields = [
    { el: els.coinNombre, err: document.getElementById('errNombre') },
    { el: els.coinPais, err: document.getElementById('errPais') },
    { el: els.coinAño, err: document.getElementById('errAño') },
    { el: els.coinEstado, err: document.getElementById('errEstado') },
  ];
  fields.forEach(({ el, err }) => {
    const isValid = el.tagName === 'SELECT' ? el.value !== '' : el.value.trim() !== '';
    el.classList.toggle('error', !isValid);
    if (err) err.classList.toggle('visible', !isValid);
    if (!isValid) valid = false;
  });
  const año = parseInt(els.coinAño.value);
  if (els.coinAño.value && (isNaN(año) || año < 1000 || año > 2100)) {
    els.coinAño.classList.add('error');
    document.getElementById('errAño').classList.add('visible');
    valid = false;
  }
  els.modalSave.disabled = !valid;
  return valid;
}

// ============================================================
// STORAGE (IMÁGENES)
// ============================================================
async function uploadImages(files, coinId) {
  const urls = [];
  for (const file of files) {
    const ext = file.name.split('.').pop().toLowerCase();
    const path = `${coinId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { data, error } = await supabase.storage.from('monedas').upload(path, file, { cacheControl: '3600', upsert: false });
    if (error) throw new Error(`Error subiendo ${file.name}: ${error.message}`);
    const { data: { publicUrl } } = supabase.storage.from('monedas').getPublicUrl(data.path);
    urls.push(publicUrl);
  }
  return urls;
}

async function deleteImages(imageUrls) {
  if (!imageUrls?.length) return;
  const paths = imageUrls.map(url => {
    try {
      const u = new URL(url);
      const parts = u.pathname.split('/monedas/');
      return parts[1] ? `monedas/${parts[1]}` : null;
    } catch { return null; }
  }).filter(Boolean);
  if (paths.length) await supabase.storage.from('monedas').remove(paths);
}

// ============================================================
// SAVE / DELETE COIN
// ============================================================
async function saveCoin() {
  if (!validateForm()) return;
  els.modalSave.disabled = true;
  els.modalSave.innerHTML = '<svg class="loading" style="width:18px;height:18px" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 2a10 10 0 0 1 10 10"/></svg> Guardando...';

  const payload = {
    nombre: els.coinNombre.value.trim(),
    pais: els.coinPais.value.trim(),
    año: parseInt(els.coinAño.value),
    valor_facial: els.coinValor.value.trim() || null,
    composicion: els.coinComposicion.value.trim() || null,
    estado: els.coinEstado.value,
    conservacion: els.coinConservacion.value || null,
    descripcion: els.coinDescripcion.value.trim() || null,
  };

  try {
    let existingImages = [];
    if (editingCoinId) {
      const { data } = await supabase.from('monedas').select('imagenes').eq('id', editingCoinId).single();
      existingImages = data?.imagenes || [];
      const { error } = await supabase.from('monedas').update(payload).eq('id', editingCoinId);
      if (error) throw error;
    } else {
      const { data, error } = await supabase.from('monedas').insert(payload).select('id').single();
      if (error) throw error;
      editingCoinId = data.id;
    }

    let finalImages = [...existingImages];
    if (selectedFiles.length) {
      const newUrls = await uploadImages(selectedFiles, editingCoinId);
      finalImages = [...existingImages, ...newUrls];
      const { error } = await supabase.from('monedas').update({ imagenes: finalImages }).eq('id', editingCoinId);
      if (error) throw error;
    }

    toast(editingCoinId ? 'Moneda actualizada' : 'Moneda creada', 'success');
    closeModal(els.coinModal);
    await loadCoins();
  } catch (err) {
    console.error(err);
    toast('Error guardando: ' + err.message, 'error');
  } finally {
    els.modalSave.disabled = false;
    els.modalSave.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="margin-right:.25rem"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>Guardar';
  }
}

function openDeleteModal(id) {
  const coin = coins.find(c => c.id === id); if (!coin) return;
  deleteCoinId = id;
  els.deleteCoinName.textContent = coin.nombre;
  openModal(els.deleteModal);
}

async function confirmDelete() {
  if (!deleteCoinId) return;
  els.deleteConfirm.disabled = true; els.deleteConfirm.textContent = 'Eliminando...';
  try {
    const { data: coin } = await supabase.from('monedas').select('imagenes').eq('id', deleteCoinId).single();
    if (coin?.imagenes?.length) await deleteImages(coin.imagenes);
    const { error } = await supabase.from('monedas').delete().eq('id', deleteCoinId);
    if (error) throw error;
    toast('Moneda eliminada', 'success');
    closeModal(els.deleteModal);
    await loadCoins();
  } catch (err) {
    console.error(err);
    toast('Error eliminando: ' + err.message, 'error');
  } finally {
    els.deleteConfirm.disabled = false; els.deleteConfirm.textContent = 'Eliminar';
    deleteCoinId = null;
  }
}

// ============================================================
// UPLOAD ZONE
// ============================================================
function initUploadZone() {
  ['dragenter', 'dragover'].forEach(evt => els.uploadZone.addEventListener(evt, e => { e.preventDefault(); e.stopPropagation(); els.uploadZone.classList.add('drag-active'); }));
  ['dragleave', 'drop'].forEach(evt => els.uploadZone.addEventListener(evt, e => { e.preventDefault(); e.stopPropagation(); els.uploadZone.classList.remove('drag-active'); }));
  els.uploadZone.addEventListener('drop', e => handleFiles(e.dataTransfer.files));
  els.uploadZone.addEventListener('click', () => els.fileInput.click());
  els.uploadZone.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); els.fileInput.click(); } });
  els.fileInput.addEventListener('change', e => handleFiles(e.target.files));
}

function handleFiles(files) {
  const validFiles = Array.from(files).filter(f => {
    if (!ALLOWED_TYPES.includes(f.type)) { toast(`${f.name}: solo JPG/PNG/WEBP`, 'error'); return false; }
    if (f.size > MAX_FILE_SIZE) { toast(`${f.name}: máx 5 MB`, 'error'); return false; }
    return true;
  });
  if (selectedFiles.length + validFiles.length > MAX_IMAGES) { toast('Máximo 5 imágenes en total', 'error'); return; }
  validFiles.forEach(file => {
    selectedFiles.push(file);
    const url = URL.createObjectURL(file);
    const idx = selectedFiles.length - 1;
    const item = document.createElement('div');
    item.className = 'upload-preview-item';
    item.innerHTML = `<img src="${url}" alt="${fmt.escapeHtml(file.name)}"><button type="button" aria-label="Eliminar ${fmt.escapeHtml(file.name)}">&times;</button>`;
    item.querySelector('button').onclick = e => { e.stopPropagation(); URL.revokeObjectURL(url); selectedFiles.splice(idx, 1); item.remove(); if (!selectedFiles.length) els.uploadZone.classList.remove('has-files'); };
    els.uploadPreview.appendChild(item);
  });
  els.uploadZone.classList.add('has-files');
}

// ============================================================
// SIGN IN (MAGIC LINK)
// ============================================================
async function signIn() {
  const email = prompt('Introduce tu email de administrador:');
  if (!email) return;
  const { error } = await signInWithEmail(email);
  if (error) toast('Error: ' + error.message, 'error');
  else toast('Revisa tu email para el enlace de acceso', 'success');
}

// ============================================================
// EVENT BINDINGS
// ============================================================
function bindEvents() {
  els.navLinks.forEach(link => link.addEventListener('click', e => { e.preventDefault(); els.navLinks.forEach(l => l.classList.remove('active')); link.classList.add('active'); }));

  let searchDebounce;
  els.searchInput.addEventListener('input', () => { clearTimeout(searchDebounce); searchDebounce = setTimeout(renderGrid, 150); });
  [els.filterEstado, els.filterPais, els.filterAño].forEach(el => el.addEventListener('change', renderGrid));

  els.btnAddCoin.addEventListener('click', openAddModal);
  els.btnFirstCoin.addEventListener('click', openAddModal);
  els.btnLogout.addEventListener('click', signOut);
  els.btnAdminPanel.addEventListener('click', e => { e.preventDefault(); showAdminPanel(); });

  els.modalClose.addEventListener('click', () => closeModal(els.coinModal));
  els.modalCancel.addEventListener('click', () => closeModal(els.coinModal));
  els.coinModal.addEventListener('click', e => { if (e.target === els.coinModal) closeModal(els.coinModal); });
  els.coinForm.addEventListener('input', validateForm);
  els.coinForm.addEventListener('submit', e => { e.preventDefault(); saveCoin(); });

  els.deleteCancel.addEventListener('click', () => closeModal(els.deleteModal));
  els.deleteConfirm.addEventListener('click', confirmDelete);
  els.deleteModal.addEventListener('click', e => { if (e.target === els.deleteModal) closeModal(els.deleteModal); });

  document.addEventListener('keydown', e => { if (e.key === 'Escape') { if (els.coinModal.classList.contains('open')) closeModal(els.coinModal); if (els.deleteModal.classList.contains('open')) closeModal(els.deleteModal); } });

  els.hero.addEventListener('click', () => { if (!currentUser) signIn(); });

  initUploadZone();
}