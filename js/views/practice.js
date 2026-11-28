Views.register('practice', {
  title: 'Practice Mode',
  subtitle: 'Interactive exercises on this project\'s schema, with instant corrections.',
  async render(container) {
    const questions = [
      {
        q: 'In this schema, which column is the primary key of ETUDIANT?',
        options: ['nom', 'idetudiant', 'ville', 'idmodule'],
        correct: 1,
        explain: 'idetudiant uniquely identifies each student — it\'s declared PRIMARY KEY in the migration.',
      },
      {
        q: 'What happens if you try to delete a MODULE that still has registrations pointing to it?',
        options: [
          'It deletes silently, and the registrations keep an invalid module ID',
          'Postgres blocks the delete (ON DELETE RESTRICT) until those registrations are removed',
          'The registrations are deleted automatically along with it',
          'Nothing — modules can never be deleted',
        ],
        correct: 1,
        explain: 'The foreign key uses ON DELETE RESTRICT, so referential integrity stops the delete until the dependent INSCRIPTION rows are gone.',
      },
      {
        q: 'Which SQL correctly lists every registration with a grade of at least 14?',
        options: [
          'SELECT * FROM inscription WHERE note >= 14;',
          'SELECT * FROM inscription WHERE note = 14;',
          'SELECT * FROM module WHERE note >= 14;',
          'SELECT * FROM inscription ORDER BY note >= 14;',
        ],
        correct: 0,
        explain: 'note lives on INSCRIPTION, and ">= 14" is a WHERE filter, not an ORDER BY expression — this is exactly Q4 in the Query Center.',
      },
      {
        q: 'To get each student\'s name alongside the module they\'re registered for, you need to join:',
        options: [
          'ETUDIANT and MODULE directly',
          'ETUDIANT, INSCRIPTION and MODULE, via the foreign keys on INSCRIPTION',
          'Only INSCRIPTION, since it has everything',
          'MODULE and INSCRIPTION only',
        ],
        correct: 1,
        explain: 'ETUDIANT and MODULE have no direct relationship — INSCRIPTION is the bridge table joining them both, exactly like Q5.',
      },
      {
        q: 'Why does inscription.idetudiant have an index in this schema?',
        options: [
          'Indexes are required by PostgreSQL on every column',
          'To make joins and lookups by student fast, instead of scanning the whole table',
          'To enforce that the column is unique',
          'It has no real effect — it\'s just decoration',
        ],
        correct: 1,
        explain: 'An index on a foreign key column speeds up exactly the join pattern used throughout this app (e.g. listing a student\'s registrations).',
      },
      {
        q: 'A signed-in user with role "viewer" tries to delete a student. What happens?',
        options: [
          'It works — any logged-in user can delete',
          'It is blocked by a Row Level Security policy, since only admin/editor can write',
          'It works, but only for students they created',
          'RLS does not apply to deletes',
        ],
        correct: 1,
        explain: 'The *_write RLS policies only allow role IN (\'admin\',\'editor\'); a viewer can SELECT but every write is rejected by Postgres itself.',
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
            <h2>Session complete</h2>
            <div class="practice-score__value">${score} / ${questions.length}</div>
            <p style="color:var(--text-secondary);margin-bottom:var(--sp-5)">
              ${score === questions.length ? 'Perfect score — you know this schema cold.' : 'Review the Learning Center for anything you missed, then try again.'}
            </p>
            <button class="btn btn-primary" id="restart">Start over</button>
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
          <button class="btn btn-primary" id="next-btn" disabled>Next</button>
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
            ${correct ? 'Correct — ' : 'Not quite — '}${item.explain}
          </div>
        `;
        stage.querySelector('#next-btn').disabled = false;
      }));
      stage.querySelector('#next-btn').addEventListener('click', () => { i += 1; renderProgress(); renderQuestion(); });
    }
  },
});
