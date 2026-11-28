Views.register('explorer', {
  title: 'Explorateur de base',
  subtitle: 'Contenu brut des tables, directement depuis Supabase - choisissez une table.',
  async render(container) {
    const tables = {
      etudiant: { label: 'ETUDIANT', load: DB.listEtudiants, cols: ['idetudiant', 'nom', 'prenom', 'ville'] },
      module: { label: 'MODULE', load: DB.listModules, cols: ['idmodule', 'intitule', 'dureeheures'] },
      inscription: { label: 'INSCRIPTION', load: DB.listInscriptions, cols: ['idinscription', 'dateinscription', 'note', 'idetudiant', 'idmodule'] },
    };
    let active = 'etudiant';
    const cache = {};

    container.innerHTML = `
      <div class="explorer-layout">
        <div class="card" style="padding:var(--sp-3)">
          <div class="nav-group__label" style="padding:0 var(--sp-2);margin-bottom:var(--sp-2)">TABLES</div>
          <div class="explorer-tree" id="tree"></div>
        </div>
        <div>
          <div class="table-wrap">
            <div class="table-toolbar">
              <div class="table-toolbar__left">
                <span class="mono" id="table-title" style="font-weight:700"></span>
              </div>
              <span class="row-count" id="row-count"></span>
            </div>
            <div id="table-slot">${UI.skeletonRows(5, 4)}</div>
          </div>
        </div>
      </div>
    `;

    const tree = container.querySelector('#tree');
    const slot = container.querySelector('#table-slot');

    async function renderTree() {
      tree.innerHTML = await Promise.all(Object.entries(tables).map(async ([key, t]) => {
        if (!cache[key]) { try { cache[key] = await t.load(); } catch { cache[key] = []; } }
        return `<button class="explorer-tree__item" data-key="${key}" aria-selected="${active === key}">
          <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:14px;height:14px"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/></svg>
          ${t.label}
          <span class="explorer-tree__count">${cache[key].length}</span>
        </button>`;
      })).then((arr) => arr.join(''));
      tree.querySelectorAll('[data-key]').forEach((btn) => btn.addEventListener('click', () => { active = btn.dataset.key; renderTree(); renderTable(); }));
    }

    async function renderTable() {
      const t = tables[active];
      container.querySelector('#table-title').textContent = t.label;
      slot.innerHTML = UI.skeletonRows(5, t.cols.length);
      try {
        const rows = cache[active] || (cache[active] = await t.load());
        container.querySelector('#row-count').textContent = `${rows.length} lignes`;
        if (!rows.length) { slot.innerHTML = UI.emptyState('Table vide', 'Aucune ligne dans ' + t.label + '.'); return; }
        slot.innerHTML = `
          <table class="data-table">
            <thead><tr>${t.cols.map((c) => `<th>${c}</th>`).join('')}</tr></thead>
            <tbody>
              ${rows.map((r) => `<tr>${t.cols.map((c) => `<td class="${c.startsWith('id') ? 'cell-id' : ''}">${UI.escapeHtml(r[c])}</td>`).join('')}</tr>`).join('')}
            </tbody>
          </table>
        `;
      } catch (err) {
        slot.innerHTML = UI.errorState('Impossible de charger la table', err.message);
      }
    }

    await renderTree();
    await renderTable();
  },
});
