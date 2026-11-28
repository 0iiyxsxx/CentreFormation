Views.register('modules', {
  title: 'Modules',
  subtitle: 'MODULE - CRUD complet, relié à PostgreSQL.',
  async render(container) {
    let rows = [];
    let sortKey = 'idmodule', sortDir = 'asc', search = '';

    container.innerHTML = `
      <div class="table-wrap">
        <div class="table-toolbar">
          <div class="table-toolbar__left">
            <input class="input" id="search" placeholder="Rechercher un module…" style="width:240px" />
            <span class="row-count" id="row-count"></span>
          </div>
          ${Auth.canWrite() ? `<button class="btn btn-primary" id="add-btn">
            <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14M5 12h14"/></svg>
            Ajouter un module
          </button>` : ''}
        </div>
        <div id="table-slot">${UI.skeletonRows(4, 4)}</div>
      </div>
    `;

    const slot = container.querySelector('#table-slot');
    container.querySelector('#search').addEventListener('input', (e) => { search = e.target.value.toLowerCase(); draw(); });
    container.querySelector('#add-btn')?.addEventListener('click', () => openForm());

    await load();

    async function load() {
      try { rows = await DB.listModules(); draw(); }
      catch (err) { slot.innerHTML = UI.errorState('Impossible de charger les modules', err.message); }
    }

    function draw() {
      let data = rows.filter((r) => !search || `${r.intitule} ${r.idmodule}`.toLowerCase().includes(search));
      data = UI.sortRows(data, sortKey, sortDir);
      container.querySelector('#row-count').textContent = `${data.length} / ${rows.length} lignes`;

      if (!rows.length) {
        slot.innerHTML = UI.emptyState('Aucun module', 'Ajoutez votre premier module de formation.',
          Auth.canWrite() ? '<button class="btn btn-primary" id="empty-add">Ajouter un module</button>' : '');
        slot.querySelector('#empty-add')?.addEventListener('click', () => openForm());
        return;
      }
      if (!data.length) { slot.innerHTML = UI.emptyState('Aucun résultat', 'Essayez un autre terme de recherche.'); return; }

      const th = (key, label) => `<th data-key="${key}">${label}${sortKey === key ? `<span class="sort-arrow">${sortDir === 'asc' ? '▲' : '▼'}</span>` : ''}</th>`;
      slot.innerHTML = `
        <table class="data-table">
          <thead><tr>${th('idmodule', 'ID')}${th('intitule', 'Intitulé')}${th('dureeheures', 'Durée (h)')}<th></th></tr></thead>
          <tbody>
            ${data.map((r) => `
              <tr data-id="${UI.escapeHtml(r.idmodule)}">
                <td class="cell-id">${UI.escapeHtml(r.idmodule)}</td>
                <td class="cell-primary">${UI.escapeHtml(r.intitule)}</td>
                <td>${r.dureeheures}h</td>
                <td class="cell-actions">
                  ${Auth.canWrite() ? `
                    <button class="btn btn-icon btn-ghost" data-edit title="Modifier"><svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg></button>
                    <button class="btn btn-icon btn-ghost" data-del title="Supprimer"><svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m2 0v14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V6"/></svg></button>
                  ` : ''}
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      `;

      slot.querySelectorAll('th[data-key]').forEach((th2) => th2.addEventListener('click', () => {
        const key = th2.dataset.key;
        if (sortKey === key) sortDir = sortDir === 'asc' ? 'desc' : 'asc'; else { sortKey = key; sortDir = 'asc'; }
        draw();
      }));
      slot.querySelectorAll('[data-edit]').forEach((btn) => btn.addEventListener('click', (e) => {
        const id = e.target.closest('tr').dataset.id;
        openForm(rows.find((r) => r.idmodule === id));
      }));
      slot.querySelectorAll('[data-del]').forEach((btn) => btn.addEventListener('click', async (e) => {
        const id = e.target.closest('tr').dataset.id;
        const ok = await Modal.confirmDialog({
          title: 'Supprimer le module ?',
          message: `Cette action supprime définitivement <strong>${UI.escapeHtml(id)}</strong>. Si des étudiants y sont inscrits, la suppression sera bloquée tant que ces inscriptions n'auront pas été supprimées.`,
          confirmText: 'Supprimer',
        });
        if (!ok) return;
        try {
          await DB.deleteModule(id);
          rows = rows.filter((r) => r.idmodule !== id);
          draw();
          Toast.success('Module supprimé', id);
        } catch (err) { Toast.error('Échec de la suppression', err.message); }
      }));
    }

    function openForm(existing) {
      const isEdit = Boolean(existing);
      Modal.open({
        title: isEdit ? `Modifier ${existing.idmodule}` : 'Ajouter un module',
        bodyHtml: `
          <form id="module-form">
            ${!isEdit ? `
              <div class="field">
                <label for="f-id">ID module</label>
                <input class="input" id="f-id" placeholder="M05" required maxlength="5" />
              </div>` : ''}
            <div class="field">
              <label for="f-intitule">Intitulé</label>
              <input class="input" id="f-intitule" value="${UI.escapeHtml(existing?.intitule || '')}" required />
            </div>
            <div class="field">
              <label for="f-duree">Durée (heures)</label>
              <input class="input" type="number" min="1" max="1000" id="f-duree" value="${existing?.dureeheures ?? ''}" required />
            </div>
          </form>
        `,
        footerHtml: `
          <button class="btn btn-secondary" data-modal-close>Annuler</button>
          <button class="btn btn-primary" id="save-btn">${isEdit ? 'Enregistrer' : 'Ajouter un module'}</button>
        `,
        onMount: (overlay) => {
          overlay.querySelector('#save-btn').addEventListener('click', async () => {
            const intitule = overlay.querySelector('#f-intitule').value.trim();
            const dureeheures = Number(overlay.querySelector('#f-duree').value);
            const id = isEdit ? existing.idmodule : overlay.querySelector('#f-id').value.trim();
            if (!intitule || !id || !dureeheures || dureeheures <= 0) { Toast.error('Champs manquants', 'Tous les champs sont obligatoires et la durée doit être positive.'); return; }
            const btn = overlay.querySelector('#save-btn');
            btn.disabled = true; btn.innerHTML = '<span class="spinner"></span>';
            try {
              if (isEdit) {
                const updated = await DB.updateModule(id, { intitule, dureeheures });
                rows = rows.map((r) => (r.idmodule === id ? updated : r));
                Toast.success('Module mis à jour', id);
              } else {
                const created = await DB.createModule({ idmodule: id, intitule, dureeheures });
                rows.push(created);
                Toast.success('Module ajouté', id);
              }
              Modal.close();
              draw();
            } catch (err) {
              Toast.error('Échec de l\'enregistrement', err.message);
              btn.disabled = false; btn.textContent = isEdit ? 'Enregistrer' : 'Ajouter un module';
            }
          });
        },
      });
    }
  },
});
