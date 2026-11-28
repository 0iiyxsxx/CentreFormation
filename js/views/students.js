Views.register('students', {
  title: 'Étudiants',
  subtitle: 'ETUDIANT - CRUD complet, relié à PostgreSQL.',
  async render(container) {
    let rows = [];
    let sortKey = 'nom', sortDir = 'asc', search = '';

    container.innerHTML = `
      <div class="table-wrap">
        <div class="table-toolbar">
          <div class="table-toolbar__left">
            <input class="input" id="search" placeholder="Rechercher un étudiant…" style="width:240px" />
            <span class="row-count" id="row-count"></span>
          </div>
          ${Auth.canWrite() ? `<button class="btn btn-primary" id="add-btn">
            <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14M5 12h14"/></svg>
            Ajouter un étudiant
          </button>` : ''}
        </div>
        <div id="table-slot">${UI.skeletonRows(4, 5)}</div>
      </div>
    `;

    const slot = container.querySelector('#table-slot');
    container.querySelector('#search').addEventListener('input', (e) => { search = e.target.value.toLowerCase(); draw(); });
    container.querySelector('#add-btn')?.addEventListener('click', () => openForm());

    await load();

    async function load() {
      try {
        rows = await DB.listEtudiants();
        draw();
      } catch (err) {
        slot.innerHTML = UI.errorState('Impossible de charger les étudiants', err.message);
      }
    }

    function draw() {
      let data = rows.filter((r) =>
        !search || `${r.nom} ${r.prenom} ${r.ville} ${r.idetudiant}`.toLowerCase().includes(search)
      );
      data = UI.sortRows(data, sortKey, sortDir);
      container.querySelector('#row-count').textContent = `${data.length} / ${rows.length} lignes`;

      if (!rows.length) {
        slot.innerHTML = UI.emptyState('Aucun étudiant', 'Ajoutez votre premier étudiant pour commencer.',
          Auth.canWrite() ? '<button class="btn btn-primary" id="empty-add">Ajouter un étudiant</button>' : '');
        slot.querySelector('#empty-add')?.addEventListener('click', () => openForm());
        return;
      }
      if (!data.length) { slot.innerHTML = UI.emptyState('Aucun résultat', 'Essayez un autre terme de recherche.'); return; }

      const th = (key, label) => `<th data-key="${key}">${label}${sortKey === key ? `<span class="sort-arrow">${sortDir === 'asc' ? '▲' : '▼'}</span>` : ''}</th>`;
      slot.innerHTML = `
        <table class="data-table">
          <thead><tr>${th('idetudiant', 'ID')}${th('nom', 'Nom')}${th('prenom', 'Prénom')}${th('ville', 'Ville')}<th></th></tr></thead>
          <tbody>
            ${data.map((r) => `
              <tr data-id="${UI.escapeHtml(r.idetudiant)}">
                <td class="cell-id">${UI.escapeHtml(r.idetudiant)}</td>
                <td class="cell-primary">${UI.escapeHtml(r.nom)}</td>
                <td>${UI.escapeHtml(r.prenom)}</td>
                <td>${UI.escapeHtml(r.ville)}</td>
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
        openForm(rows.find((r) => r.idetudiant === id));
      }));
      slot.querySelectorAll('[data-del]').forEach((btn) => btn.addEventListener('click', async (e) => {
        const id = e.target.closest('tr').dataset.id;
        const ok = await Modal.confirmDialog({
          title: 'Supprimer l\'étudiant ?',
          message: `Cette action supprime définitivement <strong>${UI.escapeHtml(id)}</strong>. Si cet étudiant a des inscriptions, la suppression sera bloquée par la clé étrangère tant que ces inscriptions n'auront pas été supprimées.`,
          confirmText: 'Supprimer',
        });
        if (!ok) return;
        try {
          await DB.deleteEtudiant(id);
          rows = rows.filter((r) => r.idetudiant !== id);
          draw();
          Toast.success('Étudiant supprimé', id);
        } catch (err) {
          Toast.error('Échec de la suppression', err.message);
        }
      }));
    }

    function openForm(existing) {
      const isEdit = Boolean(existing);
      Modal.open({
        title: isEdit ? `Modifier ${existing.idetudiant}` : 'Ajouter un étudiant',
        bodyHtml: `
          <form id="student-form">
            ${!isEdit ? `
              <div class="field">
                <label for="f-id">ID étudiant</label>
                <input class="input" id="f-id" placeholder="E05" required maxlength="5" />
                <div class="hint">Code court unique, ex. E05.</div>
              </div>` : ''}
            <div class="input-row">
              <div class="field">
                <label for="f-nom">Nom</label>
                <input class="input" id="f-nom" value="${UI.escapeHtml(existing?.nom || '')}" required />
              </div>
              <div class="field">
                <label for="f-prenom">Prénom</label>
                <input class="input" id="f-prenom" value="${UI.escapeHtml(existing?.prenom || '')}" required />
              </div>
            </div>
            <div class="field">
              <label for="f-ville">Ville</label>
              <input class="input" id="f-ville" value="${UI.escapeHtml(existing?.ville || '')}" required />
            </div>
          </form>
        `,
        footerHtml: `
          <button class="btn btn-secondary" data-modal-close>Annuler</button>
          <button class="btn btn-primary" id="save-btn">${isEdit ? 'Enregistrer' : 'Ajouter un étudiant'}</button>
        `,
        onMount: (overlay) => {
          overlay.querySelector('#save-btn').addEventListener('click', async () => {
            const nom = overlay.querySelector('#f-nom').value.trim();
            const prenom = overlay.querySelector('#f-prenom').value.trim();
            const ville = overlay.querySelector('#f-ville').value.trim();
            const id = isEdit ? existing.idetudiant : overlay.querySelector('#f-id').value.trim();
            if (!nom || !prenom || !ville || !id) { Toast.error('Champs manquants', 'Tous les champs sont obligatoires.'); return; }
            const btn = overlay.querySelector('#save-btn');
            btn.disabled = true; btn.innerHTML = '<span class="spinner"></span>';
            try {
              if (isEdit) {
                const updated = await DB.updateEtudiant(id, { nom, prenom, ville });
                rows = rows.map((r) => (r.idetudiant === id ? updated : r));
                Toast.success('Étudiant mis à jour', id);
              } else {
                const created = await DB.createEtudiant({ idetudiant: id, nom, prenom, ville });
                rows.push(created);
                Toast.success('Étudiant ajouté', id);
              }
              Modal.close();
              draw();
            } catch (err) {
              Toast.error('Échec de l\'enregistrement', err.message);
              btn.disabled = false; btn.textContent = isEdit ? 'Enregistrer' : 'Ajouter un étudiant';
            }
          });
        },
      });
    }
  },
});
