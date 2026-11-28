// ============================================================================
// Simple view registry - each view file calls Views.register(...)
// ============================================================================
const Views = (() => {
  const registry = {};
  function register(key, def) { registry[key] = def; }
  function get(key) { return registry[key]; }
  function all() { return registry; }
  return { register, get, all };
})();

// Shared tiny helpers used across views
const UI = {
  escapeHtml(str) {
    if (str === null || str === undefined) return '';
    const d = document.createElement('div');
    d.textContent = String(str);
    return d.innerHTML;
  },
  formatDate(d) {
    if (!d) return '-';
    const date = new Date(d);
    if (isNaN(date)) return d;
    return date.toLocaleDateString('fr-FR', { year: 'numeric', month: 'short', day: '2-digit' });
  },
  noteBadge(note) {
    const n = Number(note);
    let cls = 'badge-red';
    if (n >= 14) cls = 'badge-green';
    else if (n >= 10) cls = 'badge-amber';
    return `<span class="badge ${cls}">${n}/20</span>`;
  },
  initials(nom, prenom) {
    return `${(prenom || ' ').trim()[0] || ''}${(nom || ' ').trim()[0] || ''}`.toUpperCase();
  },
  skeletonRows(n = 5, cols = 4) {
    return Array.from({ length: n }).map(() => `
      <div class="skeleton-row">${Array.from({ length: cols }).map(() => '<div class="skeleton"></div>').join('')}</div>
    `).join('');
  },
  emptyState(title, msg, actionHtml = '') {
    return `
      <div class="empty-state">
        <svg class="icon-xl" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="M3.3 7 12 12l8.7-5M12 22V12"/></svg>
        <h3>${title}</h3>
        <p>${msg}</p>
        ${actionHtml}
      </div>
    `;
  },
  errorState(title, msg) {
    return `
      <div class="error-state">
        <svg class="icon-xl" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="10"/><path d="M12 8v5M12 16h.01"/></svg>
        <h3>${title}</h3>
        <p>${UI.escapeHtml(msg)}</p>
      </div>
    `;
  },
  sortRows(rows, key, dir) {
    return [...rows].sort((a, b) => {
      let av = a[key], bv = b[key];
      if (typeof av === 'string') av = av.toLowerCase();
      if (typeof bv === 'string') bv = bv.toLowerCase();
      if (av < bv) return dir === 'asc' ? -1 : 1;
      if (av > bv) return dir === 'asc' ? 1 : -1;
      return 0;
    });
  },
};
