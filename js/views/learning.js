Views.register('learning', {
  title: 'Learning Center',
  subtitle: 'Database concepts explained using this project\'s actual schema.',
  async render(container) {
    const concepts = [
      {
        icon: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>',
        title: 'Primary key',
        body: `A primary key uniquely identifies every row in a table and can never be duplicated or left empty.
          Here, <code class="mono">etudiant.idetudiant</code>, <code class="mono">module.idmodule</code> and
          <code class="mono">inscription.idinscription</code> are each declared <code class="mono">PRIMARY KEY</code> —
          PostgreSQL automatically builds a unique index on them, which is also what makes lookups by ID instant.`,
      },
      {
        icon: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10 13a5 5 0 0 0 7.5.4l2-2a5 5 0 0 0-7-7l-1.2 1.2M14 11a5 5 0 0 0-7.5-.4l-2 2a5 5 0 0 0 7 7l1.1-1.1"/></svg>',
        title: 'Foreign key & referential integrity',
        body: `<code class="mono">inscription.idetudiant</code> references <code class="mono">etudiant.idetudiant</code>,
          and <code class="mono">inscription.idmodule</code> references <code class="mono">module.idmodule</code>.
          PostgreSQL enforces this automatically: you cannot insert a registration pointing to a student or module
          that doesn't exist, and (with <code class="mono">ON DELETE RESTRICT</code>) you cannot delete a student or
          module while registrations still reference it. Try deleting a student with registrations in the
          <strong>Students</strong> tab to see this enforced live.`,
      },
      {
        icon: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.9 4M15.4 6.5l-6.8 4"/></svg>',
        title: 'One-to-many relationships',
        body: `One student can have many registrations, and one module can have many registrations — but each
          registration points to exactly one student and one module. That's a classic one-to-many relationship on
          both sides of <code class="mono">INSCRIPTION</code>, which is why it exists as its own table instead of
          cramming module info directly onto ETUDIANT.`,
      },
      {
        icon: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 7V4h16v3M9 20h6M12 4v16"/></svg>',
        title: 'Appropriate data types',
        body: `<code class="mono">dureeheures</code> and <code class="mono">note</code> are <code class="mono">integer</code>
          (with a <code class="mono">CHECK</code> keeping grades between 0 and 20 — the French /20 scale).
          <code class="mono">dateinscription</code> is a true <code class="mono">date</code>, not text, so it sorts and
          filters correctly. Names and cities are unbounded <code class="mono">text</code> rather than fixed-length
          <code class="mono">varchar(n)</code>, which is the modern Postgres recommendation.`,
      },
      {
        icon: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16ZM21 21l-4.3-4.3"/></svg>',
        title: 'Indexes',
        body: `Every foreign key here (<code class="mono">idetudiant</code>, <code class="mono">idmodule</code> on
          INSCRIPTION) has its own index, because that's exactly the column Postgres needs to search fast when it
          joins INSCRIPTION back to ETUDIANT or MODULE — without it, every join would scan the whole table.`,
      },
      {
        icon: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/><path d="M12 15v3"/></svg>',
        title: 'Row Level Security',
        body: `RLS is enabled on every table. A signed-out visitor has zero access — there is no policy granting the
          <code class="mono">anon</code> role anything. A signed-in <strong>viewer</strong> can read every table but
          not write; <strong>editor</strong> and <strong>admin</strong> can also insert/update/delete. The check
          happens inside Postgres itself, not in this JavaScript — so it holds even if someone bypasses the UI
          entirely and calls the API directly.`,
      },
    ];

    container.innerHTML = `
      <div class="concept-grid" style="margin-bottom:var(--sp-6)">
        ${concepts.map((c) => `
          <div class="card concept-card">
            <div class="concept-card__icon">${c.icon}</div>
            <div class="card__title">${c.title}</div>
            <div style="font-size:var(--fs-sm);color:var(--text-secondary);line-height:var(--lh-relaxed)">${c.body}</div>
          </div>
        `).join('')}
      </div>
      <div class="card">
        <div class="card__title">Reference — complete schema</div>
        <div class="card__sub">The exact DDL running in your Supabase project (see sql/001_schema.sql for the full file).</div>
        <div class="code-block">${schemaSnippet()}</div>
      </div>
    `;

    function schemaSnippet() {
      return UI.escapeHtml(
`CREATE TABLE etudiant (
  idetudiant   text PRIMARY KEY,
  nom          text NOT NULL,
  prenom       text NOT NULL,
  ville        text NOT NULL
);

CREATE TABLE module (
  idmodule     text PRIMARY KEY,
  intitule     text NOT NULL,
  dureeheures  integer NOT NULL CHECK (dureeheures > 0)
);

CREATE TABLE inscription (
  idinscription   text PRIMARY KEY,
  dateinscription date NOT NULL,
  note            integer NOT NULL CHECK (note BETWEEN 0 AND 20),
  idetudiant      text NOT NULL REFERENCES etudiant(idetudiant),
  idmodule        text NOT NULL REFERENCES module(idmodule)
);`
      ).replace(/\b(CREATE TABLE|PRIMARY KEY|NOT NULL|CHECK|REFERENCES)\b/g, '<span class="kw">$1</span>');
    }
  },
});
