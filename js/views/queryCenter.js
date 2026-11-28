Views.register('queryCenter', {
  title: 'Centre de requêtes',
  subtitle: "Les cinq requêtes de l'énoncé original, exécutées en direct sur PostgreSQL.",
  async render(container) {
    const defs = DB.QUERY_DEFS;
    container.innerHTML = `
      <div class="query-grid">
        ${Object.entries(defs).map(([key, def]) => `
          <div class="card query-card" data-key="${key}">
            <span class="badge badge-blue" style="align-self:flex-start;margin-bottom:var(--sp-2)">${key.toUpperCase()}</span>
            <div class="query-card__name">${def.name}</div>
            <div class="query-card__desc">${def.desc}</div>
            <div class="code-block" style="font-size:11px;max-height:110px">${highlightSql(def.sql)}</div>
            ${def.params.length ? `
              <div class="pg-params" style="margin-top:var(--sp-3)">
                ${def.params.map((p) => `
                  <div class="field">
                    <label>${p.label}</label>
                    <input class="input" data-param="${p.key}" type="${p.type}" placeholder="${p.default}" />
                  </div>
                `).join('')}
              </div>
            ` : ''}
            <div class="query-card__footer">
              <button class="btn btn-primary btn-sm" data-run>Exécuter la requête</button>
              <span class="row-count" data-count></span>
            </div>
            <div class="query-card__result" data-result></div>
          </div>
        `).join('')}
      </div>
    `;

    function highlightSql(sql) {
      return UI.escapeHtml(sql)
        .replace(/\b(SELECT|FROM|WHERE|ORDER BY|JOIN|ON|AND|DESC|ASC)\b/g, '<span class="kw">$1</span>')
        .replace(/'([^']*)'/g, '<span class="str">\'$1\'</span>')
        .replace(/:(\w+)/g, '<span class="num">:$1</span>');
    }

    container.querySelectorAll('.query-card').forEach((card) => {
      const key = card.dataset.key;
      card.querySelector('[data-run]').addEventListener('click', async () => {
        const btn = card.querySelector('[data-run]');
        const resultEl = card.querySelector('[data-result]');
        const countEl = card.querySelector('[data-count]');
        const paramValues = {};
        card.querySelectorAll('[data-param]').forEach((input) => { paramValues[input.dataset.param] = input.value; });

        btn.disabled = true;
        btn.innerHTML = '<span class="spinner"></span>';
        resultEl.innerHTML = '';
        try {
          const start = performance.now();
          const data = await DB.runQuery(key, paramValues);
          const ms = Math.round(performance.now() - start);
          countEl.textContent = `${data.length} lignes · ${ms}ms`;
          resultEl.innerHTML = renderResultTable(data);
        } catch (err) {
          resultEl.innerHTML = UI.errorState('Échec de la requête', err.message);
        } finally {
          btn.disabled = false;
          btn.textContent = 'Exécuter la requête';
        }
      });
    });

    function renderResultTable(rows) {
      if (!rows.length) return UI.emptyState('Aucune ligne retournée', 'Cette requête ne correspond à rien avec les paramètres actuels.');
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
  },
});
