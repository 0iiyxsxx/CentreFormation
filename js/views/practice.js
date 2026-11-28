Views.register('practice', {
  title: 'Mode pratique',
  subtitle: "Exercices interactifs sur le schéma de ce projet, avec corrections immédiates.",
  async render(container) {
    const questions = [
      {
        q: 'Dans ce schéma, quelle colonne est la clé primaire de ETUDIANT ?',
        options: ['Nom', 'IdEtudiant', 'Ville', 'IdModule'],
        correct: 1,
        explain: 'IdEtudiant identifie chaque étudiant de façon unique - elle est déclarée PRIMARY KEY.',
      },
      {
        q: 'Que se passe-t-il si vous essayez de supprimer un MODULE qui a encore des inscriptions pointant vers lui ?',
        options: [
          'Il est supprimé silencieusement, et les inscriptions gardent un ID de module invalide',
          'Postgres bloque la suppression (ON DELETE RESTRICT) tant que ces inscriptions ne sont pas supprimées',
          'Les inscriptions sont supprimées automatiquement avec lui',
          'Rien - les modules ne peuvent jamais être supprimés',
        ],
        correct: 1,
        explain: "La clé étrangère utilise ON DELETE RESTRICT, donc l'intégrité référentielle empêche la suppression tant que les lignes INSCRIPTION dépendantes existent.",
      },
      {
        q: 'Quel SQL liste correctement toutes les inscriptions avec une note d\'au moins 14 ?',
        options: [
          'SELECT * FROM INSCRIPTION WHERE Note >= 14;',
          'SELECT * FROM INSCRIPTION WHERE Note = 14;',
          'SELECT * FROM MODULE WHERE Note >= 14;',
          'SELECT * FROM INSCRIPTION ORDER BY Note >= 14;',
        ],
        correct: 0,
        explain: 'Note est sur INSCRIPTION, et ">= 14" est un filtre WHERE, pas une expression ORDER BY - c\'est exactement la Q4 du Centre de requêtes.',
      },
      {
        q: 'Pour obtenir le nom de chaque étudiant avec le module auquel il est inscrit, il faut joindre :',
        options: [
          'ETUDIANT et MODULE directement',
          'ETUDIANT, INSCRIPTION et MODULE, via les clés étrangères de INSCRIPTION',
          'Seulement INSCRIPTION, puisqu\'elle a tout',
          'MODULE et INSCRIPTION seulement',
        ],
        correct: 1,
        explain: 'ETUDIANT et MODULE n\'ont aucune relation directe - INSCRIPTION est la table de liaison qui relie les deux, exactement comme la Q5.',
      },
      {
        q: 'Pourquoi INSCRIPTION.IdEtudiant a-t-elle un index dans ce schéma ?',
        options: [
          'Les index sont exigés par PostgreSQL sur chaque colonne',
          'Pour accélérer les jointures et recherches par étudiant, au lieu de scanner toute la table',
          'Pour garantir que la colonne est unique',
          'Aucun effet réel - c\'est décoratif',
        ],
        correct: 1,
        explain: 'Un index sur une clé étrangère accélère exactement le motif de jointure utilisé dans toute l\'app (ex. lister les inscriptions d\'un étudiant).',
      },
      {
        q: 'Un utilisateur connecté avec le rôle "viewer" essaie de supprimer un étudiant. Que se passe-t-il ?',
        options: [
          'Ça marche - tout utilisateur connecté peut supprimer',
          'C\'est bloqué par une politique RLS, seuls admin/editor peuvent écrire',
          'Ça marche, mais seulement pour les étudiants qu\'il a créés',
          'RLS ne s\'applique pas aux suppressions',
        ],
        correct: 1,
        explain: "Les politiques d'écriture *_write n'autorisent que role IN ('admin','editor') ; un viewer peut SELECT mais chaque écriture est rejetée par Postgres lui-même. (Si votre base n'a pas de table profiles et une politique authenticated USING (true), tout utilisateur connecté peut écrire.)",
      },
    ];

    let i = 0, score = 0, answered = false;

    container.innerHTML = `
      <div class="practice-progress" id="progress"></div>
      <div class="card practice-card" id="stage"></div>
    `;
    renderProgress();
    renderQuestion();

    function renderProgress() {
      const prog = container.querySelector('#progress');
      prog.innerHTML = questions.map((_, idx) => `
        <div class="practice-progress__dot" data-state="${idx < i ? 'done' : idx === i ? 'current' : ''}"></div>
      `).join('');
    }

    function renderQuestion() {
      answered = false;
      const stage = container.querySelector('#stage');
      if (i >= questions.length) {
        stage.innerHTML = `
          <div class="practice-score">
            <h2>Session terminée</h2>
            <div class="practice-score__value">${score} / ${questions.length}</div>
            <p style="color:var(--text-secondary);margin-bottom:var(--sp-5)">
              ${score === questions.length ? 'Score parfait - vous connaissez ce schéma par cœur.' : 'Revoyez le Centre d\'apprentissage pour ce que vous avez raté, puis réessayez.'}
            </p>
            <button class="btn btn-primary" id="restart">Recommencer</button>
          </div>
        `;
        stage.querySelector('#restart').addEventListener('click', () => { i = 0; score = 0; renderProgress(); renderQuestion(); });
        return;
      }
      const item = questions[i];
      stage.innerHTML = `
        <div class="practice-card__question">${item.q}</div>
        <div class="practice-options">
          ${item.options.map((opt, idx) => `<button class="practice-option" data-idx="${idx}">${opt}</button>`).join('')}
        </div>
        <div id="feedback"></div>
        <div style="display:flex;justify-content:flex-end">
          <button class="btn btn-primary" id="next-btn" disabled>Suivant</button>
        </div>
      `;
      stage.querySelectorAll('.practice-option').forEach((btn) => btn.addEventListener('click', () => {
        if (answered) return;
        answered = true;
        const idx = Number(btn.dataset.idx);
        const correct = idx === item.correct;
        if (correct) score += 1;
        stage.querySelectorAll('.practice-option').forEach((b, bIdx) => {
          if (bIdx === item.correct) b.dataset.state = 'correct';
          else if (bIdx === idx) b.dataset.state = 'incorrect';
        });
        stage.querySelector('#feedback').innerHTML = `
          <div class="practice-feedback ${correct ? 'correct' : 'incorrect'}">
            ${correct ? 'Correct - ' : 'Pas tout à fait - '}${item.explain}
          </div>
        `;
        stage.querySelector('#next-btn').disabled = false;
      }));
      stage.querySelector('#next-btn').addEventListener('click', () => { i += 1; renderProgress(); renderQuestion(); });
    }
  },
});
