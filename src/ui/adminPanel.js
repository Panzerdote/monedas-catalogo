import { supabase } from '../supabaseClient.js';
import { fetchCoins, deleteCoin } from '../coins.js';
import { importCSV } from '../coins.js';
import { toast } from './toast.js';
import { fmt } from '../utils/helpers.js';

export function showAdminPanel() {
  if (document.getElementById('adminPanel')) return;

  const html = `
    <div class="modal-overlay" id="adminPanel" role="dialog" aria-modal="true">
      <div class="modal" style="max-width:800px">
        <header class="modal-header">
          <h2 class="modal-title">⚙️ Panel de Administración</h2>
          <button class="modal-close" id="closeAdmin">&times;</button>
        </header>
        <div class="modal-body" style="padding:0; max-height:75vh">
          <nav class="admin-tabs" role="tablist">
            <button role="tab" class="admin-tab active" data-tab="import">📥 Importar CSV</button>
            <button role="tab" class="admin-tab" data-tab="export">📤 Exportar</button>
            <button role="tab" class="admin-tab" data-tab="users">👥 Usuarios</button>
            <button role="tab" class="admin-tab" data-tab="settings">🔧 Ajustes</button>
            <button role="tab" class="admin-tab" data-tab="backup">💾 Backup</button>
          </nav>
          <div class="admin-panels">
            <section role="tabpanel" id="panel-import" class="admin-panel active">
              <div class="panel-content">
                <h3>Importar monedas desde CSV</h3>
                <p class="hint">Columnas: <code>nombre, pais, año</code> · Opcionales: <code>valor_facial, composicion, estado, conservacion, descripcion</code></p>
                <div class="dropzone" id="csvDropzone">
                  <input type="file" id="csvFile" accept=".csv,.txt" style="display:none">
                  <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                  <p>Arrastra CSV aquí o <strong>haz clic</strong></p>
                  <p class="hint">Máx 5 MB · UTF-8 · Coma</p>
                </div>
                <div id="csvPreview" style="display:none;margin-top:1rem"></div>
                <button class="btn btn-primary" id="btnImportCsv" style="margin-top:1rem;width:100%" disabled>Importar</button>
              </div>
            </section>

            <section role="tabpanel" id="panel-export" class="admin-panel" hidden>
              <div class="panel-content">
                <h3>Exportar catálogo</h3>
                <div style="display:flex;gap:1rem;flex-wrap:wrap;margin-top:1rem">
                  <button class="btn btn-primary" id="exportJson">📄 JSON</button>
                  <button class="btn btn-secondary" id="exportCsv">📊 CSV</button>
                  <button class="btn btn-secondary" id="exportImages">🖼️ URLs imágenes</button>
                </div>
                <div id="exportStatus" style="margin-top:1rem"></div>
              </div>
            </section>

            <section role="tabpanel" id="panel-users" class="admin-panel" hidden>
              <div class="panel-content">
                <h3>Administradores</h3>
                <div id="usersList" class="users-list"></div>
                <p class="hint">Gestión completa: Supabase Dashboard → Authentication → Users</p>
              </div>
            </section>

            <section role="tabpanel" id="panel-settings" class="admin-panel" hidden>
              <div class="panel-content">
                <h3>Ajustes del catálogo</h3>
                <div class="form-field"><label>Título</label><input type="text" id="settingTitle" class="form-input" value="Mi Catálogo de Monedas"></div>
                <div class="form-field"><label>Descripción</label><textarea id="settingDesc" class="form-input" rows="3">Organiza, filtra y gestiona tu colección</textarea></div>
                <div class="form-field"><label>Moneda</label><input type="text" id="settingCurrency" class="form-input" value="€"></div>
                <div class="form-field"><label>Items/página</label><input type="number" id="settingPageSize" class="form-input" value="50" min="10" max="200"></div>
                <fieldset class="form-field"><legend>Mantenimiento</legend><label style="display:flex;align-items:center;gap:.5rem"><input type="checkbox" id="settingMaintenance"> Solo admins ven contenido</label></fieldset>
                <button class="btn btn-primary" id="saveSettings" style="margin-top:1rem">Guardar</button>
              </div>
            </section>

            <section role="tabpanel" id="panel-backup" class="admin-panel" hidden>
              <div class="panel-content">
                <h3>Backup / Restaurar</h3>
                <p class="hint">Backup completo en localStorage (monedas + ajustes)</p>
                <div style="display:flex;gap:1rem;flex-wrap:wrap;margin-top:1rem">
                  <button class="btn btn-primary" id="createBackup">📦 Crear backup</button>
                  <button class="btn btn-secondary" id="downloadBackup" disabled>⬇️ Descargar</button>
                </div>
                <div class="form-field" style="margin-top:1.5rem">
                  <label>Restaurar</label>
                  <input type="file" id="restoreFile" accept=".json" style="display:block;margin-top:.5rem">
                  <button class="btn btn-danger" id="restoreBackup" style="margin-top:.5rem">⚠️ Restaurar (borra todo)</button>
                </div>
                <div id="backupStatus" style="margin-top:1rem"></div>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  `;

  document.body.insertAdjacentHTML('beforeend', html);
  bindAdminEvents();
}

function bindAdminEvents() {
  const panel = document.getElementById('adminPanel');

  panel.querySelectorAll('.admin-tab').forEach(btn => {
    btn.onclick = () => {
      panel.querySelectorAll('.admin-tab').forEach(b => b.classList.remove('active'));
      panel.querySelectorAll('.admin-panel').forEach(p => p.hidden = true);
      btn.classList.add('active');
      document.getElementById(`panel-${btn.dataset.tab}`).hidden = false;
    };
  });

  document.getElementById('closeAdmin').onclick = () => panel.remove();
  panel.onclick = e => { if (e.target === panel) panel.remove(); };

  // Import CSV
  const dropzone = document.getElementById('csvDropzone');
  const fileInput = document.getElementById('csvFile');
  let csvData = null;

  ['dragenter','dragover'].forEach(e => dropzone.addEventListener(e, ev => { ev.preventDefault(); dropzone.classList.add('drag-active'); }));
  ['dragleave','drop'].forEach(e => dropzone.addEventListener(e, ev => { ev.preventDefault(); dropzone.classList.remove('drag-active'); }));
  dropzone.addEventListener('drop', ev => handleCsvFile(ev.dataTransfer.files[0]));
  dropzone.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', ev => handleCsvFile(ev.target.files[0]));

  function handleCsvFile(file) {
    if (!file || !file.name.endsWith('.csv')) return toast('Solo .csv', 'error');
    const reader = new FileReader();
    reader.onload = e => { csvData = e.target.result; previewCsv(csvData); };
    reader.readAsText(file);
  }

  function previewCsv(text) {
    const lines = text.trim().split('\n');
    const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, ''));
    const rows = lines.slice(1, 6).map(l => l.split(',').map(v => v.trim().replace(/"/g, '')));
    document.getElementById('csvPreview').innerHTML = `
      <strong>Vista previa (${lines.length-1} filas):</strong>
      <table style="width:100%;font-size:.8rem;margin-top:.5rem;border-collapse:collapse">
        <thead><tr>${headers.map(h => `<th style="text-align:left;padding:.25rem;border-bottom:1px solid var(--border)">${h}</th>`).join('')}</tr></thead>
        <tbody>${rows.map(r => `<tr>${r.map(v => `<td style="padding:.25rem;border-bottom:1px solid var(--border)">${v}</td>`).join('')}</tr>`).join('')}</tbody>
      </table>
      ${lines.length > 6 ? `<p class="hint">... y ${lines.length-6} más</p>` : ''}
    `;
    document.getElementById('csvPreview').style.display = 'block';
    document.getElementById('btnImportCsv').disabled = false;
  }

  document.getElementById('btnImportCsv').onclick = async () => {
    const btn = document.getElementById('btnImportCsv');
    btn.disabled = true; btn.textContent = 'Importando...';
    try {
      const data = await importCSV(supabase, csvData);
      toast(`${data.length} monedas importadas`, 'success');
      document.getElementById('csvPreview').style.display = 'none';
      document.getElementById('btnImportCsv').disabled = true;
      fileInput.value = ''; csvData = null;
      if (window.refreshCoins) window.refreshCoins();
    } catch (e) { toast('Error: ' + e.message, 'error'); }
    finally { btn.disabled = false; btn.textContent = 'Importar'; }
  };

  // Export JSON
  document.getElementById('exportJson').onclick = async () => {
    const btn = document.getElementById('exportJson');
    btn.disabled = true; btn.textContent = 'Generando...';
    try {
      const { data, error } = await supabase.from('monedas').select('*').order('created_at', { ascending: false });
      if (error) throw error;
      downloadBlob(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }), `catalogo-${Date.now()}.json`);
      toast('JSON descargado', 'success');
    } catch (e) { toast('Error: ' + e.message, 'error'); }
    finally { btn.disabled = false; btn.textContent = '📄 JSON'; }
  };

  // Export CSV
  document.getElementById('exportCsv').onclick = async () => {
    const btn = document.getElementById('exportCsv');
    btn.disabled = true; btn.textContent = 'Generando...';
    try {
      const { data, error } = await supabase.from('monedas').select('*').order('created_at', { ascending: false });
      if (error) throw error;
      if (!data.length) return toast('Sin datos', 'error');
      const headers = Object.keys(data[0]);
      const rows = data.map(d => headers.map(h => `"${String(d[h] || '').replace(/"/g, '""')}"`).join(','));
      downloadBlob(new Blob([headers.join(',') + '\n' + rows.join('\n')], { type: 'text/csv' }), `catalogo-${Date.now()}.csv`);
      toast('CSV descargado', 'success');
    } catch (e) { toast('Error: ' + e.message, 'error'); }
    finally { btn.disabled = false; btn.textContent = '📊 CSV'; }
  };

  // Export Images URLs
  document.getElementById('exportImages').onclick = async () => {
    try {
      const { data, error } = await supabase.from('monedas').select('imagenes');
      if (error) throw error;
      const urls = data.flatMap(d => d.imagenes || []).filter(Boolean);
      if (!urls.length) return toast('Sin imágenes', 'error');
      downloadBlob(new Blob([urls.join('\n')], { type: 'text/plain' }), `imagenes-${Date.now()}.txt`);
      toast(`${urls.length} URLs`, 'success');
    } catch (e) { toast('Error: ' + e.message, 'error'); }
  };

  // Users
  loadUsers();
  async function loadUsers() {
    const { data: { user } } = await supabase.auth.getUser();
    document.getElementById('usersList').innerHTML = `
      <div class="user-item">
        <div class="user-info">
          <strong>${user?.email || 'Desconocido'}</strong>
          <span class="badge badge-admin">Admin actual</span>
        </div>
      </div>
    `;
  }

  // Settings
  const settings = JSON.parse(localStorage.getItem('monedas_settings') || '{}');
  document.getElementById('settingTitle').value = settings.title || 'Mi Catálogo de Monedas';
  document.getElementById('settingDesc').value = settings.desc || '';
  document.getElementById('settingCurrency').value = settings.currency || '€';
  document.getElementById('settingPageSize').value = settings.pageSize || 50;
  document.getElementById('settingMaintenance').checked = settings.maintenance || false;

  document.getElementById('saveSettings').onclick = () => {
    const newSettings = {
      title: document.getElementById('settingTitle').value,
      desc: document.getElementById('settingDesc').value,
      currency: document.getElementById('settingCurrency').value,
      pageSize: parseInt(document.getElementById('settingPageSize').value),
      maintenance: document.getElementById('settingMaintenance').checked
    };
    localStorage.setItem('monedas_settings', JSON.stringify(newSettings));
    toast('Ajustes guardados', 'success');
    const bt = document.querySelector('.brand-title'); if (bt) bt.textContent = newSettings.title;
    const ht = document.getElementById('hero-title'); if (ht) ht.textContent = newSettings.title;
    const hs = document.querySelector('.hero-subtitle'); if (hs) hs.textContent = newSettings.desc;
  };

  // Backup
  document.getElementById('createBackup').onclick = async () => {
    const btn = document.getElementById('createBackup');
    btn.disabled = true; btn.textContent = 'Creando...';
    try {
      const { data, error } = await supabase.from('monedas').select('*').order('created_at', { ascending: false });
      if (error) throw error;
      const backup = { version: 1, date: new Date().toISOString(), coins: data, settings: JSON.parse(localStorage.getItem('monedas_settings') || '{}') };
      localStorage.setItem('monedas_backup', JSON.stringify(backup));
      document.getElementById('downloadBackup').disabled = false;
      toast('Backup creado', 'success');
    } catch (e) { toast('Error: ' + e.message, 'error'); }
    finally { btn.disabled = false; btn.textContent = '📦 Crear backup'; }
  };

  document.getElementById('downloadBackup').onclick = () => {
    const backup = localStorage.getItem('monedas_backup');
    if (!backup) return toast('Sin backup', 'error');
    downloadBlob(new Blob([backup], { type: 'application/json' }), `backup-${Date.now()}.json`);
  };
  document.getElementById('downloadBackup').disabled = !localStorage.getItem('monedas_backup');

  document.getElementById('restoreBackup').onclick = async () => {
    const file = document.getElementById('restoreFile').files[0];
    if (!file) return toast('Selecciona archivo', 'error');
    if (!confirm('⚠️ BORRARÁ todo y restaurará. ¿Continuar?')) return;
    const reader = new FileReader();
    reader.onload = async e => {
      try {
        const backup = JSON.parse(e.target.result);
        const { data: all } = await supabase.from('monedas').select('id, imagenes');
        if (all?.length) {
          const imgPaths = all.flatMap(c => c.imagenes || []);
          if (imgPaths.length) {
            const paths = imgPaths.map(u => { try { const url = new URL(u); const parts = url.pathname.split('/monedas/'); return parts[1] ? `monedas/${parts[1]}` : null; } catch { return null; } }).filter(Boolean);
            await supabase.storage.from('monedas').remove(paths);
          }
          await supabase.from('monedas').delete().neq('id', '00000000-0000-0000-0000-000000000000');
        }
        if (backup.coins?.length) await supabase.from('monedas').insert(backup.coins.map(({id, ...c}) => c));
        if (backup.settings) localStorage.setItem('monedas_settings', JSON.stringify(backup.settings));
        toast('Restaurado', 'success');
        if (window.refreshCoins) window.refreshCoins();
      } catch (err) { toast('Error: ' + err.message, 'error'); }
    };
    reader.readAsText(file);
  };
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

// Estilos
const style = document.createElement('style');
style.textContent = `
.admin-tabs{display:flex;border-bottom:1px solid var(--border);background:var(--bg);overflow-x:auto;padding:0 .5rem}
.admin-tab{padding:.75rem 1rem;border:none;background:transparent;color:var(--ink-muted);font-weight:500;white-space:nowrap;border-bottom:2px solid transparent;margin-bottom:-1px;cursor:pointer}
.admin-tab:hover{color:var(--ink)}.admin-tab.active{color:var(--accent);border-bottom-color:var(--accent)}
.admin-panel{display:none}.admin-panel.active{display:block}
.panel-content{padding:1.5rem}
.hint{font-size:.8rem;color:var(--ink-muted);margin:.5rem 0}
.dropzone{border:2px dashed var(--border);border-radius:var(--radius);padding:2rem;text-align:center;background:var(--bg);cursor:pointer;transition:var(--transition)}
.dropzone:hover,.dropzone.drag-active{border-color:var(--accent);background:var(--accent-light)}
.users-list{max-height:300px;overflow:auto}
.user-item{display:flex;justify-content:space-between;align-items:center;padding:1rem;border-bottom:1px solid var(--border)}
.user-info{display:flex;flex-direction:column;gap:.25rem}
.badge{padding:.15rem .5rem;border-radius:999px;font-size:.65rem;font-weight:700;text-transform:uppercase}
.badge-admin{background:var(--accent-light);color:var(--accent)}
`;
document.head.appendChild(style);