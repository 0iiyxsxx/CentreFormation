Views.register('playground', {
  title: 'Bac à sable SQL',
  subtitle: 'Un éditeur de requêtes professionnel - SQL réel via des fonctions PostgreSQL sécurisées.',
  async render(container) {
    const defs = DB.QUERY_DEFS;
    let active = 'q1';

    container.innerHTML = `
      <div class="card" style="margin-bottom:var(--sp-5); display:flex; gap:var(--sp-3); align-items:flex-start">
        <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="color:var(--accent-400);flex-shrink:0;margin-top:2px"><path d="M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/></svg>
        <div style="font-size:var(--fs-sm);color:var(--text-secondary)">
          Pour des raisons de sécurité, le navigateur n'envoie jamais de SQL brut à Postgres. Chaque instruction ci-dessous est une
          fonction <code class="mono">SECURITY DEFINER</code> vérifiée et paramétrée exécutée via <code class="mono">supabase.rpc()</code> -
          vous pouvez modifier les paramètres et relancer, mais pas la forme de la requête elle-même.
        </div>
      </div>
      <div class="playground-layout">
        <div class="card" style="padding:var(--sp-3)">
          <div class="nav-group__label" style="padding:0 var(--sp-2);margin-bottom:var(--sp-2)">REQUÊTES ENREGISTRÉES</div>
          <div id="pg-list"></div>
        </div>
        <div class="card">
          <div class="pg-editor-toolbar">
            <span class="card__title" id="pg-title" style="margin:0"></span>
            <button class="btn btn-primary btn-sm" id="pg-run">
              <svg class="icon" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
              Exécuter
            </button>
          </div>
          <div class="code-block" id="pg-sql"></div>
          <div id="pg-params" class="pg-params"></div>
          <div id="pg-result"></div>
          <div class="pg-result-meta" id="pg-meta"></div>
        </div>
      </div>
    `;

    const list = container.querySelector('#pg-list');
    const sqlEl = container.querySelector('#pg-sql');
    const paramsEl = container.querySelector('#pg-params');
    const titleEl = container.querySelector('#pg-title');
    const resultEl = container.querySelector('#pg-result');
    const metaEl = container.querySelector('#pg-meta');

    function highlightSql(sql) {
      return UI.escapeHtml(sql)
        .replace(/\b(SELECT|FROM|WHERE|ORDER BY|JOIN|ON|AND|DESC|ASC)\b/g, '<span class="kw">$1</span>')
        .replace(/'([^']*)'/g, '<span class="str">\'$1\'</span>')
        .replace(/:(\w+)/g, '<span class="num">:$1</span>');
    }

    function renderList() {
      list.innerHTML = Object.entries(defs).map(([key, def]) => `
        <button class="pg-list__item" data-key="${key}" aria-selected="${active === key}">
          <span class="name">${def.name}</span>
          <span class="desc">${def.desc}</span>
        </button>
      `).join('');
      list.querySelectorAll('[data-key]').forEach((btn) => btn.addEventListener('click', () => { active = btn.dataset.key; renderEditor(); }));
    }

    function renderEditor() {
      const def = defs[active];
      titleEl.textContent = def.name;
      sqlEl.innerHTML = highlightSql(def.sql);
      paramsEl.innerHTML = def.params.map((p) => `
        <div class="field">
          <label>${p.label}</label>
          <input class="input" data-param="${p.key}" type="${p.type}" placeholder="${p.default}" />
        </div>
      `).join('');
      resultEl.innerHTML = '';
      metaEl.innerHTML = '';
      renderList();
    }

    container.querySelector('#pg-run').addEventListener('click', async () => {
      const btn = container.querySelector('#pg-run');
      const paramValues = {};
      paramsEl.querySelectorAll('[data-param]').forEach((input) => { paramValues[input.dataset.param] = input.value; });
      btn.disabled = true;
      resultEl.innerHTML = `<div class="table-wrap"><div style="padding:var(--sp-4)">${UI.skeletonRows(3, 4)}</div></div>`;
      try {
        const start = performance.now();
        const data = await DB.runQuery(active, paramValues);
        const ms = Math.round(performance.now() - start);
        resultEl.innerHTML = renderResultTable(data);
        metaEl.innerHTML = `<span>${data.length} lignes</span><span>${ms} ms</span><span>via rpc : ${defs[active].rpc}()</span>`;
      } catch (err) {
        resultEl.innerHTML = UI.errorState('Échec de la requête', err.message);
        metaEl.innerHTML = '';
      } finally {
        btn.disabled = false;
      }
    });

    function renderResultTable(rows) {
      if (!rows.length) return UI.emptyState('Aucune ligne retournée', 'Essayez d\'autres valeurs de paramètres.');
      const cols = Object.keys(rows[0]);
      return `
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr>${cols.map((c) => `<th>${c}</th>`).join('')}</tr></thead>
            <tbody>${rows.map((r) => `<tr>${cols.map((c) => `<td>${typeof r[c] === 'number' && c.toLowerCase() === 'note' ? UI.noteBadge(r[c]) : UI.escapeHtml(r[c])}</td>`).join('')}</tr>`).join('')}</tbody>
          </table>
        </div>
      `;
    }

    renderEditor();
  },
});
