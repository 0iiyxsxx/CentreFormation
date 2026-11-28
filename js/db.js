// ============================================================================
// Couche d'accès aux données - chaque appel ici touche la vraie base
// Supabase/PostgreSQL. Rien n'est simulé ; les erreurs sont remontées.
// ============================================================================
//
// IMPORTANT - schéma réel de la base (PostgreSQL, identifiants sensibles à la
// casse). Les tables sont créées en MAJUSCULES avec des noms de colonnes en
// « PascalCase ». PostgREST (l'API REST de Supabase) distingue la casse :
//   public."ETUDIANT"   : IdEtudiant, Nom, Prenom, Ville
//   public."MODULE"     : IdModule, Intitule, DureeHeures
//   public."INSCRIPTION": IdInscription, DateInscription, Note, IdEtudiant, IdModule
// Les clés étrangères : INSCRIPTION.IdEtudiant -> ETUDIANT.IdEtudiant
//                       INSCRIPTION.IdModule   -> MODULE.IdModule
//
// Pour ne rien casser côté interface, ce module :
//   - envoie les vrais noms (casse exacte) à PostgREST ;
//   - renvoie aux vues des objets en camelCase/minuscules stables
//     (idetudiant, nom, prenom, ville, idmodule, intitule, dureeheures,
//      idinscription, dateinscription, note, etudiant{nom,prenom}, module{intitule}).
// ============================================================================
const DB = (() => {
  // Noms exacts des tables (schéma public).
  const T_ETUDIANT = 'ETUDIANT';
  const T_MODULE = 'MODULE';
  const T_INSCRIPTION = 'INSCRIPTION';

  // Noms exacts des colonnes (sensibles à la casse).
  const COL = {
    ETUDIANT: { idEtudiant: 'IdEtudiant', nom: 'Nom', prenom: 'Prenom', ville: 'Ville' },
    MODULE: { idModule: 'IdModule', intitule: 'Intitule', dureeHeures: 'DureeHeures' },
    INSCRIPTION: {
      idInscription: 'IdInscription', dateInscription: 'DateInscription', note: 'Note',
      idEtudiant: 'IdEtudiant', idModule: 'IdModule',
    },
  };

  function sb() {
    const client = SupabaseService.get();
    if (!client) throw new Error('Supabase n\'est pas configuré. Modifiez js/config.js avec l\'URL et la clé de votre projet.');
    return client;
  }

  // Renvoie la première valeur non nulle parmi plusieurs noms de clés.
  function pick(obj, ...names) {
    if (!obj) return undefined;
    for (const n of names) {
      if (obj[n] !== undefined && obj[n] !== null) return obj[n];
    }
    return undefined;
  }

  // -------------------------------------------------- Normalisation des sorties
  function normEtudiant(r) {
    if (!r) return r;
    return {
      ...r,
      idetudiant: pick(r, 'IdEtudiant', 'IDETUDIANT', 'idetudiant'),
      nom: pick(r, 'Nom', 'NOM', 'nom'),
      prenom: pick(r, 'Prenom', 'PRENOM', 'prenom'),
      ville: pick(r, 'Ville', 'VILLE', 'ville'),
    };
  }
  function normModule(r) {
    if (!r) return r;
    return {
      ...r,
      idmodule: pick(r, 'IdModule', 'IDMODULE', 'idmodule'),
      intitule: pick(r, 'Intitule', 'INTITULE', 'intitule'),
      dureeheures: pick(r, 'DureeHeures', 'DUREEHEURES', 'dureeheures'),
    };
  }
  function normEtudiantRef(e) {
    if (!e) return null;
    return { ...e, nom: pick(e, 'Nom', 'NOM', 'nom'), prenom: pick(e, 'Prenom', 'PRENOM', 'prenom') };
  }
  function normModuleRef(m) {
    if (!m) return null;
    return { ...m, intitule: pick(m, 'Intitule', 'INTITULE', 'intitule') };
  }
  function normInscription(r) {
    if (!r) return r;
    return {
      ...r,
      idinscription: pick(r, 'IdInscription', 'IDINSCRIPTION', 'idinscription'),
      dateinscription: pick(r, 'DateInscription', 'DATEINSCRIPTION', 'dateinscription'),
      note: pick(r, 'Note', 'NOTE', 'note'),
      idetudiant: pick(r, 'IdEtudiant', 'IDETUDIANT', 'idetudiant'),
      idmodule: pick(r, 'IdModule', 'IDMODULE', 'idmodule'),
      etudiant: normEtudiantRef(r.etudiant ?? r.ETUDIANT ?? null),
      module: normModuleRef(r.module ?? r.MODULE ?? null),
    };
  }

  // ------------------------------------------- Traduction des entrées (écriture)
  function toDbEtudiant(row = {}) {
    const o = {};
    const id = pick(row, 'idetudiant', 'IdEtudiant', 'IDETUDIANT');
    const nom = pick(row, 'nom', 'Nom', 'NOM');
    const prenom = pick(row, 'prenom', 'Prenom', 'PRENOM');
    const ville = pick(row, 'ville', 'Ville', 'VILLE');
    if (id !== undefined) o[COL.ETUDIANT.idEtudiant] = id;
    if (nom !== undefined) o[COL.ETUDIANT.nom] = nom;
    if (prenom !== undefined) o[COL.ETUDIANT.prenom] = prenom;
    if (ville !== undefined) o[COL.ETUDIANT.ville] = ville;
    return o;
  }
  function toDbModule(row = {}) {
    const o = {};
    const id = pick(row, 'idmodule', 'IdModule', 'IDMODULE');
    const intitule = pick(row, 'intitule', 'Intitule', 'INTITULE');
    const duree = pick(row, 'dureeheures', 'DureeHeures', 'DUREEHEURES');
    if (id !== undefined) o[COL.MODULE.idModule] = id;
    if (intitule !== undefined) o[COL.MODULE.intitule] = intitule;
    if (duree !== undefined) o[COL.MODULE.dureeHeures] = duree;
    return o;
  }
  function toDbInscription(row = {}) {
    const o = {};
    const id = pick(row, 'idinscription', 'IdInscription', 'IDINSCRIPTION');
    const date = pick(row, 'dateinscription', 'DateInscription', 'DATEINSCRIPTION');
    const note = pick(row, 'note', 'Note', 'NOTE');
    const idEtudiant = pick(row, 'idetudiant', 'IdEtudiant', 'IDETUDIANT');
    const idModule = pick(row, 'idmodule', 'IdModule', 'IDMODULE');
    if (id !== undefined) o[COL.INSCRIPTION.idInscription] = id;
    if (date !== undefined) o[COL.INSCRIPTION.dateInscription] = date;
    if (note !== undefined) o[COL.INSCRIPTION.note] = note;
    if (idEtudiant !== undefined) o[COL.INSCRIPTION.idEtudiant] = idEtudiant;
    if (idModule !== undefined) o[COL.INSCRIPTION.idModule] = idModule;
    return o;
  }

  // ---------------------------------------------------------------- Étudiants
  async function listEtudiants() {
    const { data, error } = await sb().from(T_ETUDIANT).select('*').order(COL.ETUDIANT.nom);
    if (error) throw error;
    return (data || []).map(normEtudiant);
  }
  async function createEtudiant(row) {
    const { data, error } = await sb().from(T_ETUDIANT).insert(toDbEtudiant(row)).select().single();
    if (error) throw error;
    return normEtudiant(data);
  }
  async function updateEtudiant(id, patch) {
    const { data, error } = await sb().from(T_ETUDIANT).update(toDbEtudiant(patch)).eq(COL.ETUDIANT.idEtudiant, id).select().single();
    if (error) throw error;
    return normEtudiant(data);
  }
  async function deleteEtudiant(id) {
    const { error } = await sb().from(T_ETUDIANT).delete().eq(COL.ETUDIANT.idEtudiant, id);
    if (error) throw error;
  }

  // ------------------------------------------------------------------ Modules
  async function listModules() {
    const { data, error } = await sb().from(T_MODULE).select('*').order(COL.MODULE.idModule);
    if (error) throw error;
    return (data || []).map(normModule);
  }
  async function createModule(row) {
    const { data, error } = await sb().from(T_MODULE).insert(toDbModule(row)).select().single();
    if (error) throw error;
    return normModule(data);
  }
  async function updateModule(id, patch) {
    const { data, error } = await sb().from(T_MODULE).update(toDbModule(patch)).eq(COL.MODULE.idModule, id).select().single();
    if (error) throw error;
    return normModule(data);
  }
  async function deleteModule(id) {
    const { error } = await sb().from(T_MODULE).delete().eq(COL.MODULE.idModule, id);
    if (error) throw error;
  }

  // ------------------------------------------------------------- Inscriptions
  async function listInscriptions() {
    const { data, error } = await sb()
      .from(T_INSCRIPTION)
      .select('*, etudiant:ETUDIANT(Nom, Prenom), module:MODULE(Intitule)')
      .order(COL.INSCRIPTION.dateInscription, { ascending: false });
    if (error) throw error;
    return (data || []).map(normInscription);
  }
  async function createInscription(row) {
    const { data, error } = await sb().from(T_INSCRIPTION).insert(toDbInscription(row)).select().single();
    if (error) throw error;
    return normInscription(data);
  }
  async function updateInscription(id, patch) {
    const { data, error } = await sb().from(T_INSCRIPTION).update(toDbInscription(patch)).eq(COL.INSCRIPTION.idInscription, id).select().single();
    if (error) throw error;
    return normInscription(data);
  }
  async function deleteInscription(id) {
    const { error } = await sb().from(T_INSCRIPTION).delete().eq(COL.INSCRIPTION.idInscription, id);
    if (error) throw error;
  }

  // --------------------------------------------------------------- Tableau de bord
  // Statistiques calculées directement à partir des trois tables réelles
  // (aucune fonction SQL obligatoire ; fonctionne avec RLS + rôle authenticated).
  async function dashboardStats() {
    const [etudiants, modules, inscriptions] = await Promise.all([
      listEtudiants(),
      listModules(),
      listInscriptions(),
    ]);

    const totalEtudiants = etudiants.length;
    const totalModules = modules.length;
    const totalInscriptions = inscriptions.length;

    const notes = inscriptions
      .map((i) => Number(i.note))
      .filter((n) => Number.isFinite(n));
    const moyenneGenerale = notes.length
      ? Math.round((notes.reduce((a, b) => a + b, 0) / notes.length) * 100) / 100
      : null;

    const totalHeures = modules.reduce((sum, m) => sum + (Number(m.dureeheures) || 0), 0);

    // Ville la plus représentée (égalité : ordre alphabétique, comme en SQL).
    const counts = new Map();
    etudiants.forEach((e) => {
      if (!e.ville) return;
      counts.set(e.ville, (counts.get(e.ville) || 0) + 1);
    });
    let villePlusRepresentee = null;
    let best = -1;
    [...counts.keys()].sort().forEach((ville) => {
      const c = counts.get(ville);
      if (c > best) { best = c; villePlusRepresentee = ville; }
    });

    return {
      total_etudiants: totalEtudiants,
      total_modules: totalModules,
      total_inscriptions: totalInscriptions,
      moyenne_generale: moyenneGenerale,
      total_heures: totalHeures,
      ville_plus_representee: villePlusRepresentee,
    };
  }

  // -------------------------------------------------- Requêtes prédéfinies (Q1-Q5)
  // La page envoie ces requêtes sous forme de fonctions PostgreSQL sûres
  // (SECURITY DEFINER) via supabase.rpc(). Si elles n'existent pas encore dans
  // votre base, exécutez le SQL fourni séparément dans sql/002_fix_*.sql.
  // Les champs `sql` ci-dessous sont affichés à titre pédagogique ; ils utilisent
  // les vrais noms de tables/colonnes de votre base.
  const E = `"${T_ETUDIANT}"`;
  const M = `"${T_MODULE}"`;
  const I = `"${T_INSCRIPTION}"`;
  const QUERY_DEFS = {
    q1: {
      name: 'Q1 - Étudiants (Nom, Prénom, Ville)',
      desc: 'Nom, prénom et ville de chaque étudiant.',
      sql: `SELECT "Nom", "Prenom", "Ville" FROM ${E} ORDER BY "Nom";`,
      rpc: 'q1_etudiants_nom_prenom_ville',
      params: [],
    },
    q2: {
      name: 'Q2 - Étudiants par ville',
      desc: 'Étudiants habitant une ville donnée (par défaut : Larache).',
      sql: `SELECT * FROM ${E} WHERE "Ville" = :ville ORDER BY "Nom";`,
      rpc: 'q2_etudiants_par_ville',
      params: [{ key: 'p_ville', label: 'Ville', type: 'text', default: 'Larache' }],
    },
    q3: {
      name: 'Q3 - Modules de longue durée',
      desc: 'Modules dont la durée est supérieure ou égale à un seuil (par défaut : 30h).',
      sql: `SELECT * FROM ${M} WHERE "DureeHeures" >= :duree ORDER BY "DureeHeures" DESC;`,
      rpc: 'q3_modules_duree_min',
      params: [{ key: 'p_duree', label: 'Durée min. (heures)', type: 'number', default: 30 }],
    },
    q4: {
      name: 'Q4 - Inscriptions avec bonne note',
      desc: 'Inscriptions dont la note est supérieure ou égale à un seuil (par défaut : 14/20).',
      sql: `SELECT * FROM ${I} WHERE "Note" >= :note ORDER BY "Note" DESC;`,
      rpc: 'q4_inscriptions_note_min',
      params: [{ key: 'p_note', label: 'Note min. (/20)', type: 'number', default: 14 }],
    },
    q5: {
      name: 'Q5 - Jointure des trois tables',
      desc: 'Nom, prénom, module suivi et note obtenue - jointure ETUDIANT + INSCRIPTION + MODULE.',
      sql: `SELECT e."Nom", e."Prenom", m."Intitule", i."Note", i."DateInscription"
FROM ${I} i
JOIN ${E} e ON e."IdEtudiant" = i."IdEtudiant"
JOIN ${M} m ON m."IdModule"   = i."IdModule"
ORDER BY i."DateInscription";`,
      rpc: 'q5_nom_prenom_module_note',
      params: [],
    },
  };

  async function runQuery(queryId, paramValues = {}) {
    const def = QUERY_DEFS[queryId];
    if (!def) throw new Error('Requête inconnue : ' + queryId);
    const args = {};
    def.params.forEach((p) => {
      args[p.key] = paramValues[p.key] !== undefined && paramValues[p.key] !== '' ? paramValues[p.key] : p.default;
    });
    const { data, error } = await sb().rpc(def.rpc, args);
    if (error) throw error;
    return data;
  }

  return {
    listEtudiants, createEtudiant, updateEtudiant, deleteEtudiant,
    listModules, createModule, updateModule, deleteModule,
    listInscriptions, createInscription, updateInscription, deleteInscription,
    dashboardStats, QUERY_DEFS, runQuery,
  };
})();
