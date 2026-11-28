Views.register('relationships', {
  title: 'Relations',
  subtitle: 'Diagramme ER interactif de la structure réelle de la base.',
  async render(container) {
    container.innerHTML = `
      <div class="card" style="margin-bottom:var(--sp-5)">
        <div class="card__title">Relations un-à-plusieurs</div>
        <div class="card__sub">ETUDIANT et MODULE sont chacune une table parente de INSCRIPTION, qui porte les clés étrangères. Glissez une table pour la réorganiser.</div>
      </div>
      <div class="er-canvas" id="er-canvas">
        <svg class="er-lines" id="er-lines"></svg>
        <div class="er-table" id="tbl-etudiant" style="left:40px;top:40px">
          <div class="er-table__head">
            <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/></svg>
            ETUDIANT
          </div>
          <div class="er-table__row is-pk"><span>IdEtudiant</span><span class="col-type">PK · text</span></div>
          <div class="er-table__row"><span>Nom</span><span class="col-type">text</span></div>
          <div class="er-table__row"><span>Prenom</span><span class="col-type">text</span></div>
          <div class="er-table__row"><span>Ville</span><span class="col-type">text</span></div>
        </div>
        <div class="er-table" id="tbl-module" style="left:40px;top:300px">
          <div class="er-table__head">
            <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/></svg>
            MODULE
          </div>
          <div class="er-table__row is-pk"><span>IdModule</span><span class="col-type">PK · text</span></div>
          <div class="er-table__row"><span>Intitule</span><span class="col-type">text</span></div>
          <div class="er-table__row"><span>DureeHeures</span><span class="col-type">int</span></div>
        </div>
        <div class="er-table" id="tbl-inscription" style="left:420px;top:170px">
          <div class="er-table__head">
            <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/></svg>
            INSCRIPTION
          </div>
          <div class="er-table__row is-pk"><span>IdInscription</span><span class="col-type">PK · text</span></div>
          <div class="er-table__row"><span>DateInscription</span><span class="col-type">date</span></div>
          <div class="er-table__row"><span>Note</span><span class="col-type">int 0-20</span></div>
          <div class="er-table__row is-fk"><span>IdEtudiant</span><span class="col-type">FK → ETUDIANT</span></div>
          <div class="er-table__row is-fk"><span>IdModule</span><span class="col-type">FK → MODULE</span></div>
        </div>
      </div>
      <div class="er-legend">
        <span><i style="background:var(--accent-200)"></i> Clé primaire</span>
        <span><i style="background:var(--warning-400)"></i> Clé étrangère</span>
        <span><i style="background:var(--accent-500)"></i> Relation (1 → plusieurs)</span>
      </div>
    `;

    const canvas = container.querySelector('#er-canvas');
    const svg = container.querySelector('#er-lines');
    const tables = ['tbl-etudiant', 'tbl-module', 'tbl-inscription'].map((id) => container.querySelector('#' + id));

    function drawLines() {
      const canvasRect = canvas.getBoundingClientRect();
      const pt = (el, side) => {
        const r = el.getBoundingClientRect();
        const x = side === 'right' ? r.right : r.left;
        return { x: x - canvasRect.left + canvas.scrollLeft, y: r.top + r.height / 2 - canvasRect.top + canvas.scrollTop };
      };
      const etu = container.querySelector('#tbl-etudiant');
      const mod = container.querySelector('#tbl-module');
      const insc = container.querySelector('#tbl-inscription');
      const link = (from, to) => {
        const a = pt(from, 'right'), b = pt(to, 'left');
        const mx = (a.x + b.x) / 2;
        return `<path d="M${a.x},${a.y} C${mx},${a.y} ${mx},${b.y} ${b.x},${b.y}"/><circle cx="${a.x}" cy="${a.y}" r="3.5"/><circle cx="${b.x}" cy="${b.y}" r="3.5"/>`;
      };
      svg.innerHTML = link(etu, insc) + link(mod, insc);
    }

    // Glisser pour réorganiser
    tables.forEach((el) => {
      let dragging = false, offX = 0, offY = 0;
      el.querySelector('.er-table__head').style.cursor = 'grab';
      el.querySelector('.er-table__head').addEventListener('mousedown', (e) => {
        dragging = true;
        const r = el.getBoundingClientRect(), cr = canvas.getBoundingClientRect();
        offX = e.clientX - r.left; offY = e.clientY - r.top;
        el.querySelector('.er-table__head').style.cursor = 'grabbing';
      });
      window.addEventListener('mousemove', (e) => {
        if (!dragging) return;
        const cr = canvas.getBoundingClientRect();
        el.style.left = `${e.clientX - cr.left - offX + canvas.scrollLeft}px`;
        el.style.top = `${e.clientY - cr.top - offY + canvas.scrollTop}px`;
        drawLines();
      });
      window.addEventListener('mouseup', () => { dragging = false; el.querySelector('.er-table__head').style.cursor = 'grab'; });
    });

    requestAnimationFrame(drawLines);
    window.addEventListener('resize', drawLines);
    canvas.addEventListener('scroll', drawLines);
  },
});
