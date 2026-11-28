// ============================================================================
// Authentication
// ============================================================================
const Auth = (() => {
  let currentUser = null;
  let currentProfile = null;
  const listeners = [];

  function onChange(fn) { listeners.push(fn); }
  function notify() { listeners.forEach((fn) => fn({ user: currentUser, profile: currentProfile })); }

  async function fetchProfile(userId) {
    const sb = SupabaseService.get();
    if (!sb) return null;
    const { data, error } = await sb.from('profiles').select('*').eq('id', userId).maybeSingle();
    if (error) {
      console.error('Impossible de charger le profil', error);
      return null;
    }
    return data;
  }

  async function init() {
    const sb = SupabaseService.get();
    if (!sb) return { user: null, profile: null };

    const { data: { session } } = await sb.auth.getSession();
    currentUser = session?.user || null;
    currentProfile = currentUser ? await fetchProfile(currentUser.id) : null;

    sb.auth.onAuthStateChange(async (_event, session) => {
      currentUser = session?.user || null;
      currentProfile = currentUser ? await fetchProfile(currentUser.id) : null;
      notify();
    });

    return { user: currentUser, profile: currentProfile };
  }

  async function signIn(email, password) {
    const sb = SupabaseService.get();
    const { data, error } = await sb.auth.signInWithPassword({ email, password });
    if (error) throw error;
    currentUser = data.user;
    currentProfile = await fetchProfile(data.user.id);
    return data;
  }

  async function signUp(email, password) {
    const sb = SupabaseService.get();
    const { data, error } = await sb.auth.signUp({ email, password });
    if (error) throw error;
    return data;
  }

  async function signOut() {
    const sb = SupabaseService.get();
    await sb.auth.signOut();
    currentUser = null;
    currentProfile = null;
  }

  function user() { return currentUser; }
  function profile() { return currentProfile; }
  function role() { return currentProfile?.role || null; }
  // L'accès en écriture dépend du rôle (profil). Si la table public.profiles
  // n'existe pas (ou pas de ligne pour cet utilisateur), on ne bloque PAS
  // l'interface : la base applique de toute façon ses propres politiques RLS.
  // Seul un rôle explicite 'viewer' désactive les boutons d'écriture.
  function canWrite() { return role() !== 'viewer'; }
  function isAdmin() { return role() === 'admin'; }

  return { init, signIn, signUp, signOut, onChange, user, profile, role, canWrite, isAdmin, fetchProfile };
})();
