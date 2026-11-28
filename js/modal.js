// ============================================================================
// Modal dialog helper
// ============================================================================
const Modal = (() => {
  let activeOverlay = null;

  function close() {
    if (activeOverlay) {
      activeOverlay.remove();
      activeOverlay = null;
      document.removeEventListener('keydown', onKeydown);
    }
  }

  function onKeydown(e) {
    if (e.key === 'Escape') close();
  }

  /**
   * open({ title, bodyHtml, footerHtml, onMount, width })
   * Returns the modal root element so callers can wire up their own listeners.
   */
  function open({ title, bodyHtml = '', footerHtml = '', onMount, width }) {
    close();
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.innerHTML = `
      <div class="modal" role="dialog" aria-modal="true" aria-label="${title || ''}" ${width ? `style="max-width:${width}"` : ''}>
        <div class="modal__header">
          <h3>${title || ''}</h3>
          <button class="btn btn-icon btn-ghost" data-modal-close aria-label="Fermer">
            <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18M6 6l12 12"/></svg>
          </button>
        </div>
        <div class="modal__body">${bodyHtml}</div>
        ${footerHtml ? `<div class="modal__footer">${footerHtml}</div>` : ''}
      </div>
    `;
    overlay.addEventListener('mousedown', (e) => {
      if (e.target === overlay) close();
    });
    overlay.querySelector('[data-modal-close]').addEventListener('click', close);
    document.body.appendChild(overlay);
    activeOverlay = overlay;
    document.addEventListener('keydown', onKeydown);
    if (onMount) onMount(overlay);
    return overlay;
  }

  function confirmDialog({ title, message, confirmText = 'Confirmer', danger = true }) {
    return new Promise((resolve) => {
      const overlay = open({
        title,
        bodyHtml: `<p style="color:var(--text-secondary);font-size:var(--fs-sm);line-height:var(--lh-relaxed)">${message}</p>`,
        footerHtml: `
          <button class="btn btn-secondary" data-cancel>Annuler</button>
          <button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-confirm style="${danger ? 'background:var(--danger-600);color:#fff;border-color:var(--danger-600)' : ''}">${confirmText}</button>
        `,
      });
      overlay.querySelector('[data-cancel]').addEventListener('click', () => { close(); resolve(false); });
      overlay.querySelector('[data-confirm]').addEventListener('click', () => { close(); resolve(true); });
    });
  }

  return { open, close, confirmDialog };
})();
