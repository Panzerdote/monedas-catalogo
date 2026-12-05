export const fmt = {
  escapeHtml: (s) => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),
  formatNumber: (n) => new Intl.NumberFormat('es-ES').format(n),
  truncate: (s, n=120) => s.length > n ? s.slice(0,n).trim() + '…' : s
};

export function validateCoinForm(formData) {
  const errors = {};
  if (!formData.nombre?.trim()) errors.nombre = 'Nombre obligatorio';
  if (!formData.pais?.trim()) errors.pais = 'País obligatorio';
  if (!formData.año || formData.año < 1000 || formData.año > 2100) errors.año = 'Año inválido';
  if (!formData.estado) errors.estado = 'Selecciona estado';
  return { valid: Object.keys(errors).length === 0, errors };
}

export function debounce(fn, ms=150) { let t; return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); }; }