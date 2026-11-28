Views.register('dashboard', {
  title: 'Tableau de bord',
  subtitle: 'Statistiques en direct extraites directement de PostgreSQL.',
  async render(container) {
    container.innerHTML = `
      <div class="stat-grid" id="stat-grid">${UI.skeletonRows(1, 4)}</div>
      <div class="dash-grid">
        <div class="card">
          <div class="card__title">Heures de formation par module</div>
          <div class="card__sub">Durée (heures) de chaque module du catalogue.</div>
          <div id="bar-chart" class="bar-chart"></div>
        </div>
        <div class="card">
          <div class="card__title">Activité récente</div>
          <div class="card__sub">Dernières inscriptions enregistrées.</div>
          <div id="activity-list"></div>
        </div>
      </div>
    `;

    try {
      const [stats, modules, inscriptions] = await Promise.all([
        DB.dashboardStats(),
        DB.listModules(),
        DB.listInscriptions(),
      ]);

      renderStats(stats);
      renderBarChart(modules);
      renderActivity(inscriptions);
    } catch (err) {
      container.innerHTML = UI.errorState('Impossible de charger le tableau de bord', err.message);
    }

    function renderStats(stats) {
      const grid = document.getElementById('stat-grid');
      if (!stats) { grid.innerHTML = UI.emptyState('Aucune donnée', "Exécutez la migration SQL et insérez des données d'abord."); return; }
      const tiles = [
        { label: 'Étudiants', value: stats.total_etudiants, meta: 'inscrits au centre' },
        { label: 'Modules', value: stats.total_modules, meta: `${stats.total_heures}h de contenu total` },
        { label: 'Inscriptions', value: stats.total_inscriptions, meta: 'liens étudiant ↔ module' },
        { label: 'Moyenne générale', value: `${stats.moyenne_generale ?? '-'}`, meta: `/20 · ville la + représentée : ${stats.ville_plus_representee || '-'}` },
      ];
      grid.innerHTML = tiles.map((t) => `
        <div class="stat-tile">
          <div class="stat-tile__label">${t.label}</div>
          <div class="stat-tile__value">${t.value ?? 0}</div>
          <div class="stat-tile__meta">${t.meta}</div>
        </div>
      `).join('');
    }

    function renderBarChart(modules) {
      const el = document.getElementById('bar-chart');
      if (!modules.length) { el.innerHTML = UI.emptyState('Aucun module', 'Ajoutez un module pour voir le graphique.'); return; }
      const max = Math.max(...modules.map((m) => m.dureeheures), 1);
      el.innerHTML = modules.map((m) => `
        <div class="bar-chart__col">
          <div class="bar-chart__value">${m.dureeheures}h</div>
          <div class="bar-chart__bar" style="height:${Math.max(6, (m.dureeheures / max) * 100)}%"></div>
          <div class="bar-chart__label">${UI.escapeHtml(m.idmodule)}</div>
        </div>
      `).join('');
    }

    function renderActivity(inscriptions) {
      const el = document.getElementById('activity-list');
      if (!inscriptions.length) { el.innerHTML = UI.emptyState('Aucune inscription', 'Les nouvelles inscriptions apparaîtront ici.'); return; }
      el.innerHTML = inscriptions.slice(0, 6).map((i) => `
        <div class="activity-item">
          <span class="activity-item__dot"></span>
          <span class="activity-item__text">
            <strong>${UI.escapeHtml(i.etudiant?.prenom)} ${UI.escapeHtml(i.etudiant?.nom)}</strong>
            inscrit(e) à <strong>${UI.escapeHtml(i.module?.intitule)}</strong> - ${UI.noteBadge(i.note)}
          </span>
          <span class="activity-item__time">${UI.formatDate(i.dateinscription)}</span>
        </div>
      `).join('');
    }
  },
});
