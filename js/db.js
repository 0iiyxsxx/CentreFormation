// ============================================================================
// Data access layer — every call here hits the real Supabase/PostgreSQL
// database. Nothing in this file is mocked; errors are surfaced, not swallowed.
// ============================================================================
const DB = (() => {
  function sb() {
    const client = SupabaseService.get();
    if (!client) throw new Error('Supabase is not configured. Edit js/config.js with your project URL and key.');
    return client;
  }

  // ---------------------------------------------------------------- Students
  async function listEtudiants() {
    const { data, error } = await sb().from('etudiant').select('*').order('nom');
    if (error) throw error;
    return data;
  }
  async function createEtudiant(row) {
    const { data, error } = await sb().from('etudiant').insert(row).select().single();
    if (error) throw error;
    return data;
  }
  async function updateEtudiant(id, patch) {
    const { data, error } = await sb().from('etudiant').update(patch).eq('idetudiant', id).select().single();
    if (error) throw error;
    return data;
  }
  async function deleteEtudiant(id) {
    const { error } = await sb().from('etudiant').delete().eq('idetudiant', id);
    if (error) throw error;
  }

  // ----------------------------------------------------------------- Modules
  async function listModules() {
    const { data, error } = await sb().from('module').select('*').order('idmodule');
    if (error) throw error;
    return data;
  }
  async function createModule(row) {
    const { data, error } = await sb().from('module').insert(row).select().single();
    if (error) throw error;
    return data;
  }
  async function updateModule(id, patch) {
    const { data, error } = await sb().from('module').update(patch).eq('idmodule', id).select().single();
    if (error) throw error;
    return data;
  }
  async function deleteModule(id) {
    const { error } = await sb().from('module').delete().eq('idmodule', id);
    if (error) throw error;
  }

  // ------------------------------------------------------------ Registrations
  async function listInscriptions() {
    const { data, error } = await sb()
      .from('inscription')
      .select('*, etudiant:idetudiant(nom, prenom), module:idmodule(intitule)')
      .order('dateinscription', { ascending: false });
    if (error) throw error;
    return data;
  }
  async function createInscription(row) {
    const { data, error } = await sb().from('inscription').insert(row).select().single();
    if (error) throw error;
    return data;
  }
  async function updateInscription(id, patch) {
    const { data, error } = await sb().from('inscription').update(patch).eq('idinscription', id).select().single();
    if (error) throw error;
    return data;
  }
  async function deleteInscription(id) {
    const { error } = await sb().from('inscription').delete().eq('idinscription', id);
    if (error) throw error;
  }

  // -------------------------------------------------------------- Dashboard
  async function dashboardStats() {
    const { data, error } = await sb().rpc('dashboard_stats');
    if (error) throw error;
    return data?.[0] || null;
  }

  // ---------------------------------------------------- Predefined queries
  const QUERY_DEFS = {
    q1: {
      name: 'Q1 — Étudiants (Nom, Prénom, Ville)',
      desc: 'Toutes les colonnes identitaires de chaque étudiant.',
      sql: "SELECT nom, prenom, ville FROM etudiant ORDER BY nom;",
      rpc: 'q1_etudiants_nom_prenom_ville',
      params: [],
    },
    q2: {
      name: 'Q2 — Étudiants par ville',
      desc: "Étudiants habitant une ville donnée (par défaut : Larache).",
      sql: "SELECT * FROM etudiant WHERE ville = :ville ORDER BY nom;",
      rpc: 'q2_etudiants_par_ville',
      params: [{ key: 'p_ville', label: 'Ville', type: 'text', default: 'Larache' }],
    },
    q3: {
      name: 'Q3 — Modules de longue durée',
      desc: 'Modules dont la durée est supérieure ou égale à un seuil (par défaut : 30h).',
      sql: "SELECT * FROM module WHERE dureeheures >= :duree ORDER BY dureeheures DESC;",
      rpc: 'q3_modules_duree_min',
      params: [{ key: 'p_duree', label: 'Durée min. (heures)', type: 'number', default: 30 }],
    },
    q4: {
      name: 'Q4 — Inscriptions avec bonne note',
      desc: 'Inscriptions dont la note est supérieure ou égale à un seuil (par défaut : 14/20).',
      sql: "SELECT * FROM inscription WHERE note >= :note ORDER BY note DESC;",
      rpc: 'q4_inscriptions_note_min',
      params: [{ key: 'p_note', label: 'Note min. (/20)', type: 'number', default: 14 }],
    },
    q5: {
      name: 'Q5 — Jointure des trois tables',
      desc: 'Nom, prénom, module suivi et note obtenue — jointure ETUDIANT + INSCRIPTION + MODULE.',
      sql: "SELECT e.nom, e.prenom, m.intitule, i.note, i.dateinscription\nFROM inscription i\nJOIN etudiant e ON e.idetudiant = i.idetudiant\nJOIN module   m ON m.idmodule   = i.idmodule\nORDER BY i.dateinscription;",
      rpc: 'q5_nom_prenom_module_note',
      params: [],
    },
  };

  async function runQuery(queryId, paramValues = {}) {
    const def = QUERY_DEFS[queryId];
    if (!def) throw new Error('Unknown query: ' + queryId);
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
