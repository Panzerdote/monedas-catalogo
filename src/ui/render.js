import { fmt } from '../utils/helpers.js';
import { ESTADOS } from '../utils/constants.js';

export function renderCoinCard(coin, isAdmin) {
  const img = coin.imagenes?.[0];
  const badge = ESTADOS[coin.estado] || { label: coin.estado, badge: '' };

  return `
    <article class="coin-card" data-id="${coin.id}" role="listitem">
      <div class="coin-image">
        ${img ? `<img src="${fmt.escapeHtml(img)}" alt="${fmt.escapeHtml(coin.nombre)}" loading="lazy">`
               : `<div class="placeholder"><svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/></svg></div>`}
        <span class="coin-badge ${badge.badge}">${badge.label}</span>
      </div>
      <div class="coin-info">
        <div class="coin-header">
          <h3 class="coin-title">${fmt.escapeHtml(coin.nombre)}</h3>
          <span class="coin-year">${fmt.escapeHtml(coin.año)}</span>
        </div>
        <div class="coin-meta">
          <span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>${fmt.escapeHtml(coin.pais)}</span>
          ${coin.valor_facial ? `<span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>${fmt.escapeHtml(coin.valor_facial)}</span>` : ''}
          ${coin.composicion ? `<span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg>${fmt.escapeHtml(coin.composicion)}</span>` : ''}
        </div>
        ${coin.descripcion ? `<p class="coin-description">${fmt.escapeHtml(coin.descripcion)}</p>` : ''}
        <div class="coin-footer">
          <span style="font-size:.75rem;color:var(--ink-muted)">${coin.imagenes?.length || 0} foto${coin.imagenes?.length !== 1 ? 's' : ''}</span>
          ${isAdmin ? `
            <div class="coin-actions">
              <button class="coin-action-btn btn-edit" aria-label="Editar ${fmt.escapeHtml(coin.nombre)}" title="Editar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg></button>
              <button class="coin-action-btn btn-delete" aria-label="Eliminar ${fmt.escapeHtml(coin.nombre)}" title="Eliminar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg></button>
            </div>` : ''}
        </div>
      </div>
    </article>
  `;
}

export function renderGrid(gridEl, coins, isAdmin, onEdit, onDelete) {
  if (!coins.length) {
    gridEl.innerHTML = '';
    return;
  }
  gridEl.innerHTML = coins.map(c => renderCoinCard(c, isAdmin)).join('');
  gridEl.querySelectorAll('.btn-edit').forEach(btn => btn.onclick = e => { e.stopPropagation(); onEdit(btn.closest('.coin-card').dataset.id); });
  gridEl.querySelectorAll('.btn-delete').forEach(btn => btn.onclick = e => { e.stopPropagation(); onDelete(btn.closest('.coin-card').dataset.id); });
}