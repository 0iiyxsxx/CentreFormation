Views.register('registrations', {
  title: 'Inscriptions',
  subtitle: 'INSCRIPTION - relie un étudiant à un module via des clés étrangères.',
  async render(container) {
    let rows = [], students = [], modules = [];
    let sortKey = 'dateinscription', sortDir = 'desc', search = '';

    container.innerHTML = `
      <div class="table-wrap">
        <div class="table-toolbar">
          <div class="table-toolbar__left">
            <input class="input" id="search" placeholder="Rechercher…" style="width:240px" />
            <span class="row-count" id="row-count"></span>
          </div>
          ${Auth.canWrite() ? `<button class="btn btn-primary" id="add-btn">
            <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14M5 12h14"/></svg>
            Ajouter une inscription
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
        [rows, students, modules] = await Promise.all([DB.listInscriptions(), DB.listEtudiants(), DB.listModules()]);
        draw();
      } catch (err) {
        slot.innerHTML = UI.errorState('Impossible de charger les inscriptions', err.message);
      }
    }

    function draw() {
      let data = rows.filter((r) => !search ||
        `${r.etudiant?.nom} ${r.etudiant?.prenom} ${r.module?.intitule} ${r.idinscription}`.toLowerCase().includes(search));
      data = UI.sortRows(data, sortKey, sortDir);
      container.querySelector('#row-count').textContent = `${data.length} / ${rows.length} lignes`;

      if (!rows.length) {
        const canAdd = students.length && modules.length;
        slot.innerHTML = UI.emptyState('Aucune inscription', canAdd ? 'Reliez un étudiant à un module pour commencer.' : 'Ajoutez d\'abord au moins un étudiant et un module.',
          Auth.canWrite() && canAdd ? '<button class="btn btn-primary" id="empty-add">Ajouter une inscription</button>' : '');
        slot.querySelector('#empty-add')?.addEventListener('click', () => openForm());
        return;
      }
      if (!data.length) { slot.innerHTML = UI.emptyState('Aucun résultat', 'Essayez un autre terme de recherche.'); return; }

      const th = (key, label) => `<th data-key="${key}">${label}${sortKey === key ? `<span class="sort-arrow">${sortDir === 'asc' ? '▲' : '▼'}</span>` : ''}</th>`;
      slot.innerHTML = `
        <table class="data-table">
          <thead><tr>${th('idinscription', 'ID')}<th>Étudiant</th><th>Module</th>${th('dateinscription', 'Date')}${th('note', 'Note')}<th></th></tr></thead>
          <tbody>
            ${data.map((r) => `
              <tr data-id="${UI.escapeHtml(r.idinscription)}">
                <td class="cell-id">${UI.escapeHtml(r.idinscription)}</td>
                <td class="cell-primary">${UI.escapeHtml(r.etudiant?.prenom)} ${UI.escapeHtml(r.etudiant?.nom)}</td>
                <td>${UI.escapeHtml(r.module?.intitule)}</td>
                <td>${UI.formatDate(r.dateinscription)}</td>
                <td>${UI.noteBadge(r.note)}</td>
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
        openForm(rows.find((r) => r.idinscription === id));
      }));
      slot.querySelectorAll('[data-del]').forEach((btn) => btn.addEventListener('click', async (e) => {
        const id = e.target.closest('tr').dataset.id;
        const ok = await Modal.confirmDialog({ title: 'Supprimer l\'inscription ?', message: `Cette action supprime définitivement <strong>${UI.escapeHtml(id)}</strong>.`, confirmText: 'Supprimer' });
        if (!ok) return;
        try {
          await DB.deleteInscription(id);
          rows = rows.filter((r) => r.idinscription !== id);
          draw();
          Toast.success('Inscription supprimée', id);
        } catch (err) { Toast.error('Échec de la suppression', err.message); }
      }));
    }

    function openForm(existing) {
      const isEdit = Boolean(existing);
      if (!isEdit && (!students.length || !modules.length)) {
        Toast.error('Rien à relier', 'Ajoutez d\'abord au moins un étudiant et un module.');
        return;
      }
      const studentOpts = students.map((s) => `<option value="${UI.escapeHtml(s.idetudiant)}" ${existing?.idetudiant === s.idetudiant ? 'selected' : ''}>${UI.escapeHtml(s.prenom)} ${UI.escapeHtml(s.nom)} (${s.idetudiant})</option>`).join('');
      const moduleOpts = modules.map((m) => `<option value="${UI.escapeHtml(m.idmodule)}" ${existing?.idmodule === m.idmodule ? 'selected' : ''}>${UI.escapeHtml(m.intitule)} (${m.idmodule})</option>`).join('');

      Modal.open({
        title: isEdit ? `Modifier ${existing.idinscription}` : 'Ajouter une inscription',
        bodyHtml: `
          <form id="insc-form">
            ${!isEdit ? `
              <div class="field">
                <label for="f-id">ID inscription</label>
                <input class="input" id="f-id" placeholder="I05" required maxlength="5" />
              </div>` : ''}
            <div class="field">
              <label for="f-etu">Étudiant</label>
              <select class="input" id="f-etu">${studentOpts}</select>
            </div>
            <div class="field">
              <label for="f-mod">Module</label>
              <select class="input" id="f-mod">${moduleOpts}</select>
            </div>
            <div class="input-row">
              <div class="field">
                <label for="f-date">Date d'inscription</label>
                <input class="input" type="date" id="f-date" value="${existing?.dateinscription || new Date().toISOString().slice(0, 10)}" required />
              </div>
              <div class="field">
                <label for="f-note">Note (/20)</label>
                <input class="input" type="number" min="0" max="20" id="f-note" value="${existing?.note ?? ''}" required />
              </div>
            </div>
          </form>
        `,
        footerHtml: `
          <button class="btn btn-secondary" data-modal-close>Annuler</button>
          <button class="btn btn-primary" id="save-btn">${isEdit ? 'Enregistrer' : 'Ajouter une inscription'}</button>
        `,
        onMount: (overlay) => {
          overlay.querySelector('#save-btn').addEventListener('click', async () => {
            const idetudiant = overlay.querySelector('#f-etu').value;
            const idmodule = overlay.querySelector('#f-mod').value;
            const dateinscription = overlay.querySelector('#f-date').value;
            const note = Number(overlay.querySelector('#f-note').value);
            const id = isEdit ? existing.idinscription : overlay.querySelector('#f-id').value.trim();
            if (!id || !dateinscription || note < 0 || note > 20 || Number.isNaN(note)) { Toast.error('Formulaire invalide', 'Vérifiez la date et la note (0-20).'); return; }
            const btn = overlay.querySelector('#save-btn');
            btn.disabled = true; btn.innerHTML = '<span class="spinner"></span>';
            try {
              if (isEdit) {
                await DB.updateInscription(id, { idetudiant, idmodule, dateinscription, note });
                Toast.success('Inscription mise à jour', id);
              } else {
                await DB.createInscription({ idinscription: id, idetudiant, idmodule, dateinscription, note });
                Toast.success('Inscription ajoutée', id);
              }
              rows = await DB.listInscriptions();
              Modal.close();
              draw();
            } catch (err) {
              Toast.error('Échec de l\'enregistrement', err.message);
              btn.disabled = false; btn.textContent = isEdit ? 'Enregistrer' : 'Ajouter une inscription';
            }
          });
        },
      });
    }
  },
});
