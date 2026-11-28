// ============================================================================
// Supabase client bootstrap
// ============================================================================
// Expects the Supabase UMD SDK to already be loaded as window.supabase
// (see index.html <script src=".../@supabase/supabase-js@2">).

const SupabaseService = (() => {
  let client = null;
  let configured = false;

  function init() {
    const cfg = window.SUPABASE_CONFIG || {};
    const url = cfg.url || '';
    const key = cfg.publishableKey || '';
    configured = Boolean(
      url && key &&
      !url.includes('YOUR-PROJECT-REF') &&
      !key.includes('YOUR-PUBLISHABLE')
    );

    if (!configured) {
      console.warn('[CentreFormation] Supabase n\'est pas encore configuré - modifiez js/config.js avec l\'URL et la clé publishable de votre projet.');
      return null;
    }

    client = window.supabase.createClient(url, key, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    });
    return client;
  }

  function isConfigured() {
    return configured;
  }

  function get() {
    if (!client && configured) init();
    return client;
  }

  /** Lightweight round trip used to show live DB connection status. */
  async function ping() {
    if (!configured) return { ok: false, reason: 'not_configured' };
    try {
      // Table réelle : public."MODULE", colonne réelle : "IdModule" (casse exacte).
      const { error } = await get().from('MODULE').select('IdModule', { count: 'exact', head: true });
      if (error && error.code !== 'PGRST301') {
        // PGRST301 = JWT/RLS related but server reachable; anything else surfaces as reachable too
      }
      if (error && error.message && /fetch|network/i.test(error.message)) {
        return { ok: false, reason: 'network' };
      }
      return { ok: true };
    } catch (err) {
      return { ok: false, reason: 'network', error: err };
    }
  }

  return { init, get, isConfigured, ping };
})();
