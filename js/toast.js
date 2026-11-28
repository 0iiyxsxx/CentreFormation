// ============================================================================
// Toast notifications
// ============================================================================
const Toast = (() => {
  let stack;

  function ensureStack() {
    if (!stack) {
      stack = document.createElement('div');
      stack.className = 'toast-stack';
      stack.setAttribute('role', 'status');
      stack.setAttribute('aria-live', 'polite');
      document.body.appendChild(stack);
    }
    return stack;
  }

  const ICONS = {
    success: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 6 9 17l-5-5"/></svg>',
    error: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M15 9l-6 6M9 9l6 6"/></svg>',
    info: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/></svg>',
  };

  function show({ type = 'info', title, message, duration = 4200 }) {
    const el = document.createElement('div');
    el.className = `toast toast-${type}`;
    el.innerHTML = `
      <span class="toast__icon">${ICONS[type] || ICONS.info}</span>
      <div>
        ${title ? `<div class="toast__title">${escapeHtml(title)}</div>` : ''}
        ${message ? `<div class="toast__msg">${escapeHtml(message)}</div>` : ''}
      </div>
      <button class="toast__close" aria-label="Dismiss">&times;</button>
    `;
    ensureStack().appendChild(el);
    const remove = () => {
      el.classList.add('leaving');
      setTimeout(() => el.remove(), 180);
    };
    el.querySelector('.toast__close').addEventListener('click', remove);
    if (duration) setTimeout(remove, duration);
    return remove;
  }

  function escapeHtml(str) {
    const d = document.createElement('div');
    d.textContent = str;
    return d.innerHTML;
  }

  return {
    success: (title, message) => show({ type: 'success', title, message }),
    error: (title, message) => show({ type: 'error', title, message, duration: 6000 }),
    info: (title, message) => show({ type: 'info', title, message }),
  };
})();
