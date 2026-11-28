Views.register('learning', {
  title: "Centre d'apprentissage",
  subtitle: "Concepts de bases de données expliqués à partir du schéma réel de ce projet.",
  async render(container) {
    const concepts = [
      {
        icon: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>',
        title: 'Clé primaire',
        body: `Une clé primaire identifie de façon unique chaque ligne d'une table et ne peut être dupliquée ni vide.
          Ici, <code class="mono">ETUDIANT.IdEtudiant</code>, <code class="mono">MODULE.IdModule</code> et
          <code class="mono">INSCRIPTION.IdInscription</code> sont chacune déclarée <code class="mono">PRIMARY KEY</code> -
          PostgreSQL construit automatiquement un index unique dessus, ce qui rend les recherches par ID instantanées.`,
      },
      {
        icon: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10 13a5 5 0 0 0 7.5.4l2-2a5 5 0 0 0-7-7l-1.2 1.2M14 11a5 5 0 0 0-7.5-.4l-2 2a5 5 0 0 0 7 7l1.1-1.1"/></svg>',
        title: 'Clé étrangère et intégrité référentielle',
        body: `<code class="mono">INSCRIPTION.IdEtudiant</code> référence <code class="mono">ETUDIANT.IdEtudiant</code>,
          et <code class="mono">INSCRIPTION.IdModule</code> référence <code class="mono">MODULE.IdModule</code>.
          PostgreSQL l'applique automatiquement : on ne peut pas insérer une inscription pointant vers un étudiant ou un
          module inexistant, et (avec <code class="mono">ON DELETE RESTRICT</code>) on ne peut pas supprimer un étudiant
          ou un module tant que des inscriptions y font référence. Essayez de supprimer un étudiant ayant des
          inscriptions dans l'onglet <strong>Étudiants</strong> pour le voir appliqué en direct.`,
      },
      {
        icon: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.9 4M15.4 6.5l-6.8 4"/></svg>',
        title: 'Relations un-à-plusieurs',
        body: `Un étudiant peut avoir plusieurs inscriptions, et un module peut avoir plusieurs inscriptions - mais chaque
          inscription pointe vers exactement un étudiant et un module. C'est une relation classique un-à-plusieurs des
          deux côtés de <code class="mono">INSCRIPTION</code>, ce qui justifie qu'elle soit sa propre table plutôt que
          d'ajouter les infos du module directement sur ETUDIANT.`,
      },
      {
        icon: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 7V4h16v3M9 20h6M12 4v16"/></svg>',
        title: 'Types de données appropriés',
        body: `<code class="mono">DureeHeures</code> et <code class="mono">Note</code> sont <code class="mono">integer</code>
          (avec un <code class="mono">CHECK</code> gardant les notes entre 0 et 20 - l'échelle française /20).
          <code class="mono">DateInscription</code> est une vraie <code class="mono">date</code>, pas du texte, donc trie
          et filtre correctement. Les noms et villes sont du <code class="mono">text</code> sans limite plutôt que
          <code class="mono">varchar(n)</code>, la recommandation moderne Postgres.`,
      },
      {
        icon: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16ZM21 21l-4.3-4.3"/></svg>',
        title: 'Index',
        body: `Chaque clé étrangère ici (<code class="mono">IdEtudiant</code>, <code class="mono">IdModule</code> sur
          INSCRIPTION) a son propre index, parce que c'est exactement la colonne que Postgres doit chercher vite lors
          d'une jointure de INSCRIPTION vers ETUDIANT ou MODULE - sans lui, chaque jointure scannerait toute la table.`,
      },
      {
        icon: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/><path d="M12 15v3"/></svg>',
        title: 'Sécurité au niveau des lignes (RLS)',
        body: `RLS est activé sur chaque table. Un visiteur déconnecté n'a aucun accès - il n'existe aucune politique
          accordant quoi que ce soit au rôle <code class="mono">anon</code>. Un utilisateur connecté (rôle
          <code class="mono">authenticated</code>) peut lire et, selon les politiques <code class="mono">WITH CHECK</code>,
          écrire. La vérification a lieu dans Postgres lui-même, pas dans ce JavaScript - elle tient donc même si on
          contourne l'interface et appelle l'API directement.`,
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
        <div class="card__title">Référence - schéma complet</div>
        <div class="card__sub">Le DDL exact tournant dans votre projet Supabase (voir sql/001_schema.sql pour le fichier complet, et sql/ pour les correctifs).</div>
        <div class="code-block">${schemaSnippet()}</div>
      </div>
    `;

    function schemaSnippet() {
      return UI.escapeHtml(
`CREATE TABLE public."ETUDIANT" (
  "IdEtudiant" text PRIMARY KEY,
  "Nom"        text NOT NULL,
  "Prenom"     text NOT NULL,
  "Ville"      text NOT NULL
);

CREATE TABLE public."MODULE" (
  "IdModule"    text PRIMARY KEY,
  "Intitule"    text NOT NULL,
  "DureeHeures" integer NOT NULL CHECK ("DureeHeures" > 0)
);

CREATE TABLE public."INSCRIPTION" (
  "IdInscription"   text PRIMARY KEY,
  "DateInscription" date NOT NULL,
  "Note"            integer NOT NULL CHECK ("Note" BETWEEN 0 AND 20),
  "IdEtudiant"      text NOT NULL REFERENCES public."ETUDIANT"("IdEtudiant"),
  "IdModule"        text NOT NULL REFERENCES public."MODULE"("IdModule")
);`
      ).replace(/\b(CREATE TABLE|PRIMARY KEY|NOT NULL|CHECK|REFERENCES)\b/g, '<span class="kw">$1</span>');
    }
  },
});
