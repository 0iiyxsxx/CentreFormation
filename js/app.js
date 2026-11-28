// ============================================================================
// Application, routeur et coquille (shell)
// ============================================================================
(() => {
  const NAV = [
    { group: 'Aperçu', items: [
      { key: 'dashboard', label: 'Tableau de bord', icon: iconGrid() },
      { key: 'explorer', label: 'Explorateur de base', icon: iconTable() },
    ] },
    { group: 'Gestion', items: [
      { key: 'students', label: 'Étudiants', icon: iconUser() },
      { key: 'modules', label: 'Modules', icon: iconBook() },
      { key: 'registrations', label: 'Inscriptions', icon: iconLink() },
      { key: 'relationships', label: 'Relations', icon: iconShare() },
    ] },
    { group: 'Requêtes', items: [
      { key: 'queryCenter', label: 'Centre de requêtes', icon: iconSearch() },
      { key: 'playground', label: 'Bac à sable SQL', icon: iconCode() },
    ] },
    { group: 'Apprendre', items: [
      { key: 'learning', label: "Centre d'apprentissage", icon: iconBulb() },
      { key: 'practice', label: 'Mode pratique', icon: iconTarget() },
    ] },
  ];

  function iconGrid() { return '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>'; }
  function iconTable() { return '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/></svg>'; }
  function iconUser() { return '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/></svg>'; }
  function iconBook() { return '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V2H6.5A2.5 2.5 0 0 0 4 4.5z"/><path d="M4 19.5V4.5"/></svg>'; }
  function iconLink() { return '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10 13a5 5 0 0 0 7.5.4l2-2a5 5 0 0 0-7-7l-1.2 1.2M14 11a5 5 0 0 0-7.5-.4l-2 2a5 5 0 0 0 7 7l1.1-1.1"/></svg>'; }
  function iconShare() { return '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.9 4M15.4 6.5l-6.8 4"/></svg>'; }
  function iconSearch() { return '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>'; }
  function iconCode() { return '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m8 18-6-6 6-6M16 6l6 6-6 6"/></svg>'; }
  function iconBulb() { return '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 18h6M10 22h4M12 2a6 6 0 0 0-4 10.5c.6.5 1 1.3 1 2.1V15h6v-.4c0-.8.4-1.6 1-2.1A6 6 0 0 0 12 2Z"/></svg>'; }
  function iconTarget() { return '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/></svg>'; }

  const app = document.getElementById('app');
  let currentKey = 'dashboard';

  async function boot() {
    SupabaseService.init();

    if (!SupabaseService.isConfigured()) {
      renderNotConfigured();
      return;
    }

    const { user } = await Auth.init();
    Auth.onChange(({ user: u }) => {
      if (!u) renderAuthScreen();
    });

    if (user) renderShell();
    else renderAuthScreen();

    app.dataset.ready = 'true';
  }

  function renderNotConfigured() {
    app.innerHTML = `
      <div class="auth-screen" style="grid-template-columns:1fr">
        <div class="auth-screen__form-wrap">
          <div class="card" style="max-width:520px">
            <div class="card__title">Supabase n'est pas encore configuré</div>
            <div class="card__sub">Modifiez <code class="mono">js/config.js</code> avec l'URL et la clé publishable de votre projet Supabase, exécutez la migration <code class="mono">sql/001_schema.sql</code>, puis rechargez la page.</div>
            <p style="font-size:var(--fs-sm);color:var(--text-secondary);line-height:var(--lh-relaxed)">Voir <code class="mono">README.md</code> pour le guide d'installation complet.</p>
          </div>
        </div>
      </div>
    `;
  }

  function renderAuthScreen() {
    app.innerHTML = `
      <div class="auth-screen">
        <div class="auth-screen__brand">
          <div class="auth-screen__logo"><span class="logo-mark">CF</span> CentreFormation Online</div>
          <h1 class="auth-screen__headline">Une vraie base de données, pilotée comme un IDE.</h1>
          <p class="auth-screen__sub">Étudiants, modules et inscriptions - en direct dans PostgreSQL via Supabase, avec la sécurité au niveau des lignes (RLS) pour chaque écriture.</p>
          <div class="auth-screen__schema">
            <span class="schema-chip"><b>ETUDIANT</b> IdEtudiant · Nom · Prenom · Ville</span>
            <span class="schema-chip"><b>MODULE</b> IdModule · Intitule · DureeHeures</span>
            <span class="schema-chip"><b>INSCRIPTION</b> IdInscription · Note · DateInscription</span>
          </div>
        </div>
        <div class="auth-screen__form-wrap">
          <div class="auth-card">
            <div class="auth-tabs" role="tablist">
              <button role="tab" aria-selected="true" data-tab="login">Se connecter</button>
              <button role="tab" aria-selected="false" data-tab="signup">Créer un compte</button>
            </div>
            <div id="auth-panel"></div>
          </div>
        </div>
      </div>
    `;

    const tabs = app.querySelectorAll('[data-tab]');
    let mode = 'login';
    tabs.forEach((t) => t.addEventListener('click', () => {
      mode = t.dataset.tab;
      tabs.forEach((x) => x.setAttribute('aria-selected', String(x === t)));
      renderAuthForm();
    }));

    function renderAuthForm() {
      const panel = app.querySelector('#auth-panel');
      panel.innerHTML = `
        <h2>${mode === 'login' ? 'Bon retour' : 'Créer votre compte'}</h2>
        <p class="auth-card__sub">${mode === 'login' ? 'Connectez-vous avec vos identifiants Supabase Auth.' : 'Le tout premier compte créé devient administrateur automatiquement.'}</p>
        <form id="auth-form">
          <div class="field">
            <label for="email">E-mail</label>
            <input class="input" type="email" id="email" required placeholder="vous@exemple.fr" />
          </div>
          <div class="field">
            <label for="password">Mot de passe</label>
            <input class="input" type="password" id="password" required minlength="6" placeholder="••••••••" />
          </div>
          <div id="auth-error" class="error-text" style="margin-bottom:var(--sp-3)"></div>
          <button class="btn btn-primary" type="submit" style="width:100%" id="auth-submit">
            ${mode === 'login' ? 'Se connecter' : 'Créer un compte'}
          </button>
        </form>
      `;
      panel.querySelector('#auth-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = panel.querySelector('#email').value.trim();
        const password = panel.querySelector('#password').value;
        const btn = panel.querySelector('#auth-submit');
        const errEl = panel.querySelector('#auth-error');
        errEl.textContent = '';
        btn.disabled = true;
        btn.innerHTML = '<span class="spinner"></span>';
        try {
          if (mode === 'login') {
            await Auth.signIn(email, password);
            renderShell();
          } else {
            await Auth.signUp(email, password);
            Toast.success('Compte créé', 'Vérifiez votre boîte de réception si la confirmation par e-mail est requise, puis connectez-vous.');
            mode = 'login';
            tabs.forEach((x) => x.setAttribute('aria-selected', String(x.dataset.tab === 'login')));
            renderAuthForm();
          }
        } catch (err) {
          errEl.textContent = err.message;
        } finally {
          btn.disabled = false;
          btn.textContent = mode === 'login' ? 'Se connecter' : 'Créer un compte';
        }
      });
    }

    renderAuthForm();
  }

  function renderShell() {
    app.innerHTML = `
      <div class="shell">
        <aside class="sidebar">
          <div class="sidebar__brand"><span class="logo-mark">CF</span> <div>CentreFormation<br><small>IDE base de données</small></div></div>
          <nav id="nav" style="flex:1;overflow-y:auto"></nav>
          <div class="sidebar__footer">
            <div class="conn-status"><span class="conn-dot" id="conn-dot" data-state="connecting"></span><span id="conn-text">Connexion…</span></div>
            <div class="user-card">
              <div class="user-card__avatar">${(Auth.user()?.email || '?')[0].toUpperCase()}</div>
              <div class="user-card__info">
                <div class="user-card__email">${UI.escapeHtml(Auth.user()?.email || '')}</div>
                <div class="user-card__role">${Auth.role() || 'viewer'}</div>
              </div>
              <button class="btn btn-icon btn-ghost" id="logout-btn" title="Se déconnecter" aria-label="Se déconnecter">
                <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/></svg>
              </button>
            </div>
          </div>
        </aside>
        <div class="main">
          <div class="topbar">
            <div class="topbar__crumb">CentreFormation <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:12px;height:12px"><path d="m9 18 6-6-6-6"/></svg> <strong id="crumb-current"></strong></div>
            <div class="topbar__actions"></div>
          </div>
          <div class="content" id="view-content"></div>
        </div>
      </div>
    `;

    const nav = app.querySelector('#nav');
    nav.innerHTML = NAV.map((group) => `
      <div class="nav-group">
        <div class="nav-group__label">${group.group.toUpperCase()}</div>
        ${group.items.map((item) => `
          <button class="nav-link" data-key="${item.key}">${item.icon}${item.label}</button>
        `).join('')}
      </div>
    `).join('');
    nav.querySelectorAll('[data-key]').forEach((btn) => btn.addEventListener('click', () => navigate(btn.dataset.key)));

    app.querySelector('#logout-btn').addEventListener('click', async () => {
      await Auth.signOut();
      renderAuthScreen();
    });

    checkConnection();
    setInterval(checkConnection, 20000);

    navigate(currentKey);
  }

  async function checkConnection() {
    const dot = app.querySelector('#conn-dot');
    const text = app.querySelector('#conn-text');
    if (!dot) return;
    dot.dataset.state = 'connecting';
    text.textContent = 'Connexion…';
    const res = await SupabaseService.ping();
    if (res.ok) {
      dot.dataset.state = 'online';
      text.textContent = 'Connecté à PostgreSQL';
    } else {
      dot.dataset.state = 'error';
      text.textContent = res.reason === 'network' ? 'Erreur de connexion' : 'Non connecté';
    }
  }

  async function navigate(key) {
    currentKey = key;
    const view = Views.get(key);
    if (!view) return;
    app.querySelectorAll('.nav-link').forEach((btn) => {
      if (btn.dataset.key === key) btn.setAttribute('aria-current', 'page');
      else btn.removeAttribute('aria-current');
    });
    app.querySelector('#crumb-current').textContent = view.title;
    const content = app.querySelector('#view-content');
    content.innerHTML = `
      <div class="view-header">
        <div><h1>${view.title}</h1><p>${view.subtitle}</p></div>
      </div>
      <div id="view-body"></div>
    `;
    const body = content.querySelector('#view-body');
    try {
      await view.render(body);
    } catch (err) {
      body.innerHTML = UI.errorState('Une erreur s\'est produite', err.message);
      console.error(err);
    }
  }

  document.addEventListener('DOMContentLoaded', boot);
})();
