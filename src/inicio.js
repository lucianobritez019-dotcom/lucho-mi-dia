// Mi día: pantalla INICIO (familia Inicio de familias.js). Un tablero con una tarjeta por familia:
// Hoy (primeros pendientes), Cuerpo (anillos, sueño, peso, comidas, pulso, VFC, hábitos del cuerpo),
// Mente (hábitos de la cabeza), Plata (saldo si Plata está a la vista, BTC), BES (facturas a anular) y Juego (oculto).
// Lee las mismas funciones que el resto de la app; lo privado lo filtra privado.js como siempre.
(function () {
  const sb = window.supabase.createClient('https://xdwfnfsxnuvwwoxzwqne.supabase.co',
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inhkd2ZuZnN4bnV2d3dveHp3cW5lIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTg1NDQwMTUsImV4cCI6MjA3NDEyMDAxNX0.fBhtfAEEhd5FbfmE4aziLH-1zoHDmVPJWWZ5Lr-d4Mk',
    {auth: {persistSession: true, autoRefreshToken: false, detectSessionInUrl: false}});
  const ZONA = 'America/Asuncion';
  const hoyPY = () => new Intl.DateTimeFormat('en-CA', {timeZone: ZONA}).format(new Date());
  const fechaPY = (t) => new Intl.DateTimeFormat('en-CA', {timeZone: ZONA}).format(new Date(t));
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const num = (v) => (v === null || v === undefined || v === '' || !isFinite(Number(v)) ? null : Number(v));
  const miles = (v) => Math.round(v).toLocaleString('es-PY');
  const dec1 = (v) => (Math.round(v * 10) / 10).toLocaleString('es-PY', {minimumFractionDigits: 1, maximumFractionDigits: 1});
  const hm = (m) => { m = Math.round(m); return Math.floor(m / 60) + 'h' + String(m % 60).padStart(2, '0'); };
  const hmLargo = (m) => { m = Math.round(m); const h = Math.floor(m / 60); return h ? h + 'h' + String(m % 60).padStart(2, '0') : (m % 60) + ' min'; };
  const diaMes = (f) => Number(String(f).slice(8, 10)) + '/' + Number(String(f).slice(5, 7));
  const vibrar = (p) => { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) { /* sin vibración */ } };
  const ses = (k) => { try { return sessionStorage.getItem(k) === '1'; } catch (e) { return false; } };
  const fijarSes = (k, v) => { try { if (v) sessionStorage.setItem(k, '1'); else sessionStorage.removeItem(k); } catch (e) { /* sin storage */ } };
  const recargarApp = () => { const r = document.getElementById('recargar'); if (r) r.click(); };

  const META = {sueno: 480, mover: 500, ejercicio: 30};
  const C = {sueno: '#7c5cff', mover: '#ff4fd8', ejercicio: '#2de2c4', hoy: '#ffb547', cuerpo: '#a48cff', mente: '#2de2c4', plata: '#f7c948', bes: '#b9d157', juego: '#8a82a8'};
  // Hábitos del cuerpo (el resto va a Mente)
  const ES_CUERPO = /sauna|caldo|solcito|sol\b|protector|luz roja|m[aá]scara|gym|entren|correr|caminar|agua|creatina|vitamina|dormir/i;

  let hoy = null, salud = null, anillos = null, cripto = null, plata = null, orden = {};
  let pedida = null;

  const estilo = () => {
    if (document.getElementById('in-estilo')) return;
    const s = document.createElement('style');
    s.id = 'in-estilo';
    s.textContent =
      '#fa-inicio{display:none}' +
      'body.fam-inicio #fa-inicio{display:grid}' +
      'body.fam-inicio .tablero,body.fam-inicio .pie{display:none}' +
      '#fa-inicio{grid-template-columns:repeat(3,minmax(0,1fr));gap:16px;align-items:stretch;margin-bottom:24px}' +
      '.in-card{position:relative;display:flex;flex-direction:column;gap:14px;padding:20px 22px;border:1px solid var(--line2);background:rgba(18,15,34,.85);min-width:0}' +
      '.in-card.ancha{grid-column:span 2}' +
      '.in-cab{display:flex;justify-content:space-between;align-items:baseline;gap:10px}' +
      '.in-cab h2{margin:0;font-family:var(--mono);font-size:13px;letter-spacing:.22em;color:var(--c);cursor:pointer}' +
      '.in-cab h2:hover{text-shadow:0 0 10px var(--c)}' +
      '.in-cab small{font-family:var(--mono);font-size:11px;color:var(--mut);letter-spacing:.06em}' +
      '.in-grande{font-family:var(--mono);font-size:40px;font-weight:800;line-height:1;color:var(--c);text-shadow:0 0 18px var(--c)}' +
      '.in-grande small{font-size:15px;font-weight:400;color:var(--mut);text-shadow:none;margin-left:8px}' +
      '.in-lista{display:flex;flex-direction:column;gap:8px;margin:0;padding:0;list-style:none}' +
      '.in-pen{display:flex;align-items:flex-start;gap:12px;padding:12px;font-size:14px;line-height:1.35}' +
      '.in-pen.top{background:rgba(255,255,255,.04);border:1px solid var(--line2)}' +
      '.in-pen.rest{color:var(--mut)}' +
      '.in-pen b{font-family:var(--mono);color:var(--c);min-width:14px}' +
      '.in-pen .tx{flex:1;min-width:0}' +
      '.in-pen .tag2{font-family:var(--mono);font-size:10px;letter-spacing:.14em;color:#f7c948;align-self:center}' +
      '.in-ok{flex:none;width:26px;height:26px;border:1.5px solid var(--line2);background:none;color:var(--c);cursor:pointer;font:inherit;display:grid;place-items:center;border-radius:50%}' +
      '.in-ok{color:transparent}.in-ok:hover{border-color:var(--c);color:var(--c);opacity:.6}.in-ok.si:hover{opacity:1}.in-ok.si{background:var(--c);color:#0b0912;border-color:var(--c)}' +
      '.in-link{margin-top:auto;align-self:flex-start;background:none;border:0;padding:6px 0;color:#2de2c4;font-family:var(--mono);font-size:12px;letter-spacing:.06em;cursor:pointer}' +
      '.in-link:hover{text-decoration:underline}' +
      '.in-cuerpo{display:flex;gap:24px;align-items:center;flex-wrap:wrap}' +
      '.in-cuerpo svg{flex:none;cursor:pointer}' +
      '.in-vals{display:flex;flex-direction:column;gap:12px;min-width:150px}' +
      '.in-vals span{display:block;font-family:var(--mono);font-size:11px;letter-spacing:.16em;color:var(--mut)}' +
      '.in-vals b{font-family:var(--mono);font-size:26px;color:var(--c)}.in-vals b small{font-size:12px;color:var(--mut);font-weight:400;margin-left:6px}' +
      '.in-datos{flex:1 1 260px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}' +
      '.in-dato{padding:12px 14px;border:1px solid var(--line2);background:rgba(255,255,255,.02)}' +
      '.in-dato span{display:block;font-family:var(--mono);font-size:10.5px;letter-spacing:.14em;color:var(--mut)}' +
      '.in-dato b{font-family:var(--mono);font-size:24px;color:var(--c,var(--fg))}.in-dato b small{font-size:12px;color:var(--mut);font-weight:400;margin-left:4px}' +
      '.in-dato i{display:block;font-style:normal;font-family:var(--mono);font-size:11px;color:var(--mut);margin-top:2px}' +
      '.in-fases{display:flex;height:10px;gap:2px}.in-fases b{display:block;height:100%}' +
      '.in-ley{display:flex;gap:16px;flex-wrap:wrap;font-family:var(--mono);font-size:11.5px;color:var(--mut)}' +
      '.in-chips{display:flex;gap:8px;flex-wrap:wrap}' +
      '.in-chip{min-height:36px;padding:0 14px;border:1px solid var(--line2);background:none;color:var(--fg);font-family:var(--mono);font-size:12px;cursor:pointer}' +
      '.in-chip.si{border-color:#2de2c4;color:#2de2c4;background:rgba(45,226,196,.08)}' +
      '.in-hab{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 12px;border:1px solid var(--line2);font-size:14px}' +
      '.in-hab.si{border-color:rgba(45,226,196,.5)}.in-hab.si .n{color:#2de2c4}' +
      '.in-hab .n{flex:1;min-width:0}.in-hab small{font-family:var(--mono);font-size:11px;color:var(--mut)}' +
      '.in-et{font-family:var(--mono);font-size:10.5px;letter-spacing:.16em;color:var(--mut)}' +
      '.in-btc{display:flex;flex-direction:column;gap:6px;padding:14px;border:1px solid var(--line2);cursor:pointer}' +
      '.in-btc .fila{display:flex;justify-content:space-between;font-size:13px}' +
      '.in-rojo{color:#ff6b8f!important}.in-verde{color:#2de2c4!important}' +
      '.in-oculto{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px;border:1px dashed var(--line2);color:var(--mut);font-size:12.5px;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}' +
      '.in-col{display:flex;flex-direction:column;gap:16px;min-width:0}' +
      '.in-col .in-card{flex:1}' +
      '.in-card.juego{border-style:dashed;background:rgba(14,12,22,.7);flex:0 0 auto;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}' +
      '@media (max-width:1100px){#fa-inicio{grid-template-columns:repeat(2,minmax(0,1fr))}.in-card.ancha{grid-column:1/-1}}' +
      '@media (max-width:700px){#fa-inicio{grid-template-columns:minmax(0,1fr)}.in-card{padding:16px}.in-cuerpo{justify-content:center}.in-grande{font-size:34px}}';
    document.head.append(s);
  };

  const anillosSvg = (size) => {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('width', size); svg.setAttribute('height', size); svg.setAttribute('viewBox', '0 0 100 100');
    svg.setAttribute('role', 'img');
    const a = anillos || {};
    const vals = [['sueno', num(a.sueno_min)], ['mover', num(a.kcal_activas)], ['ejercicio', num(a.ejercicio_min) || 0]];
    svg.setAttribute('aria-label', 'Anillos de sueño, mover y ejercicio');
    const lw = 12, gap = 2;
    vals.forEach(([k, v], i) => {
      const r = 50 - lw / 2 - i * (lw + gap), c = 2 * Math.PI * r;
      const p = v == null ? 0 : Math.max(0, Math.min(1, v / META[k]));
      const f = document.createElementNS(ns, 'circle');
      f.setAttribute('cx', 50); f.setAttribute('cy', 50); f.setAttribute('r', r); f.setAttribute('fill', 'none');
      f.setAttribute('stroke', C[k]); f.setAttribute('stroke-opacity', '.2'); f.setAttribute('stroke-width', lw);
      svg.append(f);
      if (p > 0) {
        const g = document.createElementNS(ns, 'circle');
        g.setAttribute('cx', 50); g.setAttribute('cy', 50); g.setAttribute('r', r); g.setAttribute('fill', 'none');
        g.setAttribute('stroke', C[k]); g.setAttribute('stroke-width', lw); g.setAttribute('stroke-linecap', 'round');
        g.setAttribute('transform', 'rotate(-90 50 50)'); g.setAttribute('stroke-dasharray', Math.max(0.01, p * c) + ' ' + c);
        g.style.filter = 'drop-shadow(0 0 3px ' + C[k] + ')';
        svg.append(g);
      }
    });
    return svg;
  };

  const ir = (fam) => { if (window.miDiaFamilia) window.miDiaFamilia(fam); };
  const card = (fam, titulo, sub, ancha) => {
    const c = el('section', 'in-card' + (ancha ? ' ancha' : ''));
    c.style.setProperty('--c', C[fam]);
    const cab = el('div', 'in-cab');
    const h = el('h2', null, titulo);
    h.onclick = () => ir(fam);
    cab.append(h);
    if (sub) cab.append(el('small', null, sub));
    c.append(cab);
    return c;
  };
  const mantener = (nodo, ms, fn) => {
    let t = null;
    const cortar = () => { if (t) { clearTimeout(t); t = null; } };
    nodo.addEventListener('pointerdown', () => { cortar(); t = setTimeout(() => { t = null; fn(); }, ms); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => nodo.addEventListener(ev, cortar));
    nodo.addEventListener('contextmenu', (ev) => ev.preventDefault());
  };
  const hechos = () => new Set((hoy && hoy.hechos) || []);
  const fecha = () => window.miDiaFecha || hoyPY();
  const marcar = async (clave, v, boton) => {
    vibrar(10);
    if (boton) boton.disabled = true;
    const set = hechos();
    if (v) set.add(clave); else set.delete(clave);
    if (hoy) hoy.hechos = [...set];
    pintar();
    await sb.rpc('mi_dia_marcar', {p_fecha: fecha(), p_clave: clave, p_hecho: v});
    recargarApp();
  };
  const cerrarNota = async (n) => {
    vibrar(12);
    n.cerrada = true;
    pintar();
    await sb.rpc('mi_dia_nota_cerrar', {p_id: n.id, p_cerrada: true});
    recargarApp();
  };

  // ---- HOY ----
  const tarjetaHoy = () => {
    const n = (hoy && hoy.notas) || {};
    const f = fecha();
    const recs = (n.recordatorios || []).filter((r) => !r.dias && !r.cerrada && (!r.fecha || r.fecha <= f));
    const pens = (n.pendientes || []).filter((p) => !p.cerrada);
    const pos = (x) => orden['nota:' + x.id];
    const ordenar = (a, b) => {
      const pa = pos(a), pb = pos(b);
      if ((pa != null) !== (pb != null)) return pa != null ? -1 : 1;
      if (pa != null) return pa - pb;
      if (!!a.importante !== !!b.importante) return a.importante ? -1 : 1;
      return String(b.creada || '').localeCompare(String(a.creada || ''));
    };
    const lista = [...recs, ...pens.sort(ordenar)];
    const c = card('hoy', 'HOY', lista.length === 1 ? '1 para hacer' : lista.length + ' para hacer');
    const tops = lista.slice(0, 2);
    c.append(el('div', 'in-grande', lista.length ? String(tops.length) : '✓'));
    c.querySelector('.in-grande').append(el('small', null, lista.length ? (tops.length === 1 ? 'primero' : 'primeros') : 'todo hecho'));
    const ul = el('ul', 'in-lista');
    lista.slice(0, 4).forEach((x, i) => {
      const li = el('li', 'in-pen ' + (i < 2 ? 'top' : 'rest'));
      li.append(el('b', null, i < 2 ? String(i + 1) : '·'));
      const tx = el('span', 'tx', x.texto);
      li.append(tx);
      if (/plata|basa|btc|invert|d[oó]lar|pagar|cobrar/i.test(x.texto)) li.append(el('span', 'tag2', 'PLATA'));
      const ok = el('button', 'in-ok', '');
      ok.type = 'button';
      ok.setAttribute('aria-label', 'Marcar hecho: ' + x.texto);
      ok.onclick = () => cerrarNota(x);
      li.append(ok);
      ul.append(li);
    });
    c.append(ul);
    const ver = el('button', 'in-link', lista.length > 4 ? 'Ver los ' + lista.length + ' →' : 'Ver todo →');
    ver.type = 'button';
    ver.onclick = () => ir('hoy');
    c.append(ver);
    return c;
  };

  // ---- CUERPO ----
  const tarjetaCuerpo = () => {
    const d = (salud && salud.dia) || {};
    const a = anillos || {};
    const c = card('cuerpo', 'CUERPO', d.actualizado_at ? 'Apple Watch · ' + new Intl.DateTimeFormat('es-PY', {timeZone: ZONA, hour: '2-digit', minute: '2-digit'}).format(new Date(d.actualizado_at)) : 'Apple Watch', true);
    const fila = el('div', 'in-cuerpo');
    const ring = anillosSvg(180);
    ring.onclick = () => { const s = document.getElementById('sa-card'); if (s) s.click(); };
    const vals = el('div', 'in-vals');
    const val = (n, v, uni, col) => { const w = el('div'); w.style.setProperty('--c', col); const b = el('b', null, v); b.append(el('small', null, uni)); w.append(el('span', null, n), b); return w; };
    const sue = num(a.sueno_min), mov = num(a.kcal_activas), ej = num(a.ejercicio_min) || 0;
    vals.append(val('SUEÑO', sue ? hm(sue) : '—', '/ 8h', C.sueno), val('MOVIMIENTO', mov !== null ? miles(mov) : '—', '/ 500 kcal', C.mover), val('EJERCICIO', miles(ej), '/ 30 min', C.ejercicio));
    const datos = el('div', 'in-datos');
    const dato = (n, v, uni, extra, col) => { const w = el('div', 'in-dato'); if (col) w.style.setProperty('--c', col); const b = el('b', null, v); if (uni) b.append(el('small', null, uni)); w.append(el('span', null, n), b); if (extra) w.append(extra); return w; };
    const ps = salud && salud.peso && num(salud.peso.kg) !== null ? salud.peso : null;
    let pesoExtra = null;
    if (ps) {
      const dif = num(ps.anterior) !== null ? num(ps.kg) - num(ps.anterior) : null;
      pesoExtra = el('i', dif !== null && dif < 0 ? 'in-verde' : null, (dif !== null && Math.abs(dif) >= 0.05 ? (dif < 0 ? '▼ ' : '▲ ') + dec1(Math.abs(dif)) + ' · ' : '') + diaMes(ps.fecha));
    }
    const com = num(a.kcal_comidas) || 0, obj = num(a.kcal_obj);
    datos.append(
      dato('PESO', ps ? dec1(num(ps.kg)) : '—', 'kg', pesoExtra, '#ffb547'),
      dato('COMIDAS', miles(com), obj ? '/ ' + miles(obj) + ' kcal' : 'kcal', el('i', null, obj ? (com <= obj ? 'quedan ' + miles(obj - com) : miles(com - obj) + ' de más') : ''), null),
      dato('PULSO REPOSO', num(d.fc_reposo) !== null ? String(Math.round(d.fc_reposo)) : '—', 'lpm', null, '#ff4fd8'),
      dato('VFC', num(d.vfc) !== null ? String(Math.round(d.vfc)) : '—', 'ms', null, '#ff4fd8'));
    fila.append(ring, vals, datos);
    c.append(fila);
    const fases = [['Profundo', num(d.profundo), '#5a3dff'], ['REM', num(d.rem), '#ff4fd8'], ['Núcleo', num(d.core), '#9d8bff'], ['Despierto', num(d.despierto), '#ffb547']].filter((x) => x[1]);
    if (fases.length) {
      const tot = fases.reduce((s, x) => s + x[1], 0);
      const bar = el('div', 'in-fases');
      const ley = el('div', 'in-ley');
      fases.forEach(([n, v, col]) => { const b = el('b'); b.style.width = (100 * v / tot) + '%'; b.style.background = col; bar.append(b); ley.append(el('span', null, n + ' ' + hmLargo(v))); });
      c.append(bar, ley);
    }
    const set = hechos();
    const habs = ((hoy && hoy.habitos) || []).filter((h) => h.toca !== 'no' && ES_CUERPO.test(h.nombre || ''));
    if (habs.length) {
      const chips = el('div', 'in-chips');
      habs.forEach((h) => {
        const si = set.has('hab:' + h.id);
        const b = el('button', 'in-chip' + (si ? ' si' : ''), (si ? '✓ ' : '○ ') + String(h.nombre).replace(/[\p{Extended_Pictographic}\u{FE0F}]/gu, '').trim());
        b.type = 'button';
        b.setAttribute('aria-pressed', si);
        b.onclick = () => marcar('hab:' + h.id, !si, b);
        chips.append(b);
      });
      c.append(chips);
    }
    return c;
  };

  // ---- MENTE ----
  const tarjetaMente = () => {
    const set = hechos();
    const habs = ((hoy && hoy.habitos) || []).filter((h) => h.toca !== 'no' && !ES_CUERPO.test(h.nombre || ''));
    const hechosN = habs.filter((h) => set.has('hab:' + h.id)).length;
    const c = card('mente', 'MENTE', hechosN + ' de ' + habs.length + ' hoy');
    const ul = el('div', 'in-lista');
    habs.forEach((h) => {
      const si = set.has('hab:' + h.id);
      const fila = el('div', 'in-hab' + (si ? ' si' : ''));
      fila.append(el('span', 'n', String(h.nombre).replace(/[\p{Extended_Pictographic}\u{FE0F}]/gu, '').trim()));
      if (h.toca === 'opcional') fila.append(el('small', null, 'opcional'));
      const ok = el('button', 'in-ok' + (si ? ' si' : ''), si ? '✓' : '');
      ok.type = 'button';
      ok.setAttribute('aria-pressed', si);
      ok.setAttribute('aria-label', (si ? 'Desmarcar ' : 'Hecho: ') + h.nombre);
      ok.onclick = () => marcar('hab:' + h.id, !si, ok);
      fila.append(ok);
      ul.append(fila);
    });
    if (!habs.length) ul.append(el('p', 'in-et', 'SIN HÁBITOS HOY'));
    c.append(ul);
    const ver = el('button', 'in-link', 'Ver hábitos →');
    ver.type = 'button';
    ver.onclick = () => ir('mente');
    c.append(ver);
    return c;
  };

  // ---- PLATA ----
  const saldoPlata = () => {
    if (!plata || !plata.saldo) return null;
    const desde = fechaPY(plata.saldo.al);
    const movs = (Array.isArray(plata.movimientos) ? plata.movimientos : []).filter((m) => m.medio === 'cuenta' && m.estado === 'hecho' && m.fecha > desde);
    return Number(plata.saldo.monto) + movs.reduce((s, m) => s + (m.tipo === 'ingreso' ? 1 : -1) * Number(m.monto), 0);
  };
  const tarjetaPlata = () => {
    const c = card('plata', 'PLATA', 'cuentas + BTC');
    const visible = ses('midia-plata-visible');
    if (visible && plata) {
      const s = saldoPlata();
      const w = el('div');
      w.append(el('span', 'in-et', 'SALDO EN CUENTA'), el('div', 'in-grande', s === null ? '—' : 'Gs. ' + miles(s)));
      w.querySelector('.in-grande').style.fontSize = '28px';
      c.append(w);
    } else {
      const o = el('button', 'in-oculto');
      o.type = 'button';
      o.style.width = '100%'; o.style.font = 'inherit'; o.style.cursor = 'pointer'; o.style.background = 'none';
      o.append(el('span', null, 'Saldo oculto · tocá para verlo con Face ID'), el('span', null, '🔒'));
      o.onclick = async () => {
        if (window.miDiaFaceId && !(await window.miDiaFaceId.pedir())) return;
        if (window.miDiaPlata) window.miDiaPlata.mostrar(); else fijarSes('midia-plata-visible', true);
        vibrar([20, 40, 20]);
        cargarPlata();
      };
      c.append(o);
    }
    const t = cripto && cripto.datos ? cripto.datos : null;
    if (t) {
      const tot = t.total || {}, b = t.btc || {};
      const box = el('div', 'in-btc');
      const f1 = el('div', 'fila');
      f1.append(el('span', null, '₿ Bitcoin'), el('span', 'in-et', b.precio_hoy ? 'US$ ' + miles(b.precio_hoy) : ''));
      const res = num(tot.resultado);
      const g = el('div', 'in-grande' + (res !== null && res < 0 ? ' in-rojo' : ' in-verde'), res === null ? '—' : (res < 0 ? '−' : '+') + 'US$ ' + miles(Math.abs(res)));
      g.style.fontSize = '22px'; g.style.textShadow = 'none';
      if (num(tot.pct) !== null) g.append(el('small', null, (tot.pct >= 0 ? '+' : '−') + dec1(Math.abs(tot.pct)) + '%'));
      const compro = (t.compras_hoy || []).some((x) => x.moneda === 'BTC') && cripto.fecha === hoyPY();
      box.append(f1, g, el('span', 'in-et ' + (compro ? 'in-verde' : ''), compro ? '✓ HOY YA COMPRASTE' : 'HOY TODAVÍA NO COMPRASTE'));
      box.onclick = () => { const x = document.querySelector('.cr-badge'); if (x) x.click(); };
      c.append(box);
    }
    if (visible) {
      const ver = el('button', 'in-link', 'Ver Plata →');
      ver.type = 'button';
      ver.onclick = () => ir('plata');
      c.append(ver);
    }
    return c;
  };

  // ---- BES y JUEGO ----
  const tarjetaBes = () => {
    const sw = document.getElementById('ver-bes');
    const on = !sw || sw.checked;
    const set = hechos();
    const n = (hoy && hoy.notas) || {};
    const f = fecha();
    const deDom = (sel) => { const e = document.querySelector('#p-tablero .der ' + sel); const m = e && e.textContent.match(/\d+/); return m ? Number(m[0]) : 0; };
    const filas = [
      ['Facturas para anular', ((hoy && hoy.facturas) || []).filter((x) => !set.has('fac:' + (x.factura || '') + ':' + (x.reparto || ''))).length],
      ['Deudas con error', ((hoy && hoy.deudas_errores) || []).filter((x) => !set.has('deu:' + x.clave)).length],
      ['Cambios de datos por aprobar', deDom('.sc-num')],
      ['Facturas sin vendedor', deDom('.sv-num')],
      ['Faltantes vs RH', deDom('.rh-num')],
      ['Pendientes y recordatorios', [...(n.pendientes || []), ...(n.recordatorios || []).filter((r) => !r.dias && (!r.fecha || r.fecha <= f))].filter((x) => x.ambito === 'bes' && !x.cerrada).length],
    ];
    const total = filas.reduce((a, x) => a + x[1], 0);
    const c = card('bes', 'BES', on ? 'modo BES prendido' : 'modo BES apagado');
    const g = el('div', 'in-grande', on ? (total ? String(total) : '✓') : '—');
    g.append(el('small', null, on ? (total ? (total === 1 ? 'cosa por resolver' : 'cosas por resolver') : 'todo al día') : 'prendé BES para verlo'));
    c.append(g);
    if (on) {
      const ul = el('div', 'in-lista');
      filas.filter((x) => x[1]).forEach(([t, v]) => {
        const fila = el('div', 'in-hab');
        fila.append(el('span', 'n', t), el('b', null, String(v)));
        fila.querySelector('b').style.cssText = 'font-family:var(--mono);color:var(--c);font-size:16px';
        ul.append(fila);
      });
      c.append(ul);
    }
    const ver = el('button', 'in-link', 'Ver todo lo de BES →');
    ver.type = 'button';
    ver.onclick = () => ir('bes');
    c.append(ver);
    return c;
  };
  const tarjetaJuego = () => {
    const c = el('section', 'in-card juego');
    c.style.setProperty('--c', C.juego);
    const visible = ses('midia-privado-visible');
    const cab = el('div', 'in-cab');
    cab.append(el('h2', null, 'JUEGO'), el('span', null, visible ? '🔓' : '🔒'));
    c.append(cab, el('span', 'in-et', visible ? 'TOCÁ PARA ABRIR' : 'OCULTO · MANTENÉ APRETADO "MI DÍA" ARRIBA'));
    if (visible) {
      c.style.cursor = 'pointer';
      c.onclick = () => { ir('hoy'); setTimeout(() => { const b = document.getElementById('jg-vista'); if (b) b.click(); }, 80); };
    }
    return c;
  };

  const pintar = () => {
    const nav = document.getElementById('familias');
    if (!nav) return;
    estilo();
    let box = document.getElementById('fa-inicio');
    if (!box) { box = el('div'); box.id = 'fa-inicio'; nav.after(box); }
    const col = el('div', 'in-col');
    col.append(tarjetaBes(), tarjetaJuego());
    box.replaceChildren(tarjetaHoy(), tarjetaCuerpo(), tarjetaMente(), tarjetaPlata(), col);
  };

  const cargarPlata = async () => {
    if (!ses('midia-plata-visible')) { plata = null; return pintar(); }
    const f = fecha();
    const {data} = await sb.rpc('mi_dia_plata_de', {p_mes: f});
    plata = data || null;
    pintar();
  };
  const cargar = async () => {
    const f = (pedida = fecha());
    const [h, s, a, c, o] = await Promise.all([
      sb.rpc('mi_dia_hoy', {p_fecha: f}), sb.rpc('mi_dia_salud_de', {p_fecha: f}), sb.rpc('mi_dia_anillos_de', {p_fecha: f}),
      sb.rpc('mi_dia_cripto_ultimo'), sb.rpc('mi_dia_orden_leer')]);
    if (f !== pedida) return;
    if (h.error) return;
    hoy = h.data || {};
    salud = s.data || null;
    anillos = a.data || null;
    cripto = c.data || null;
    orden = (o.data && typeof o.data === 'object') ? o.data : {};
    if (ses('midia-plata-visible')) {
      const p = await sb.rpc('mi_dia_plata_de', {p_mes: f});
      plata = p.data || null;
    } else plata = null;
    pintar();
  };
  window.miDiaInicio = {cargar, pintar};

  const arrancar = async () => {
    const {data} = await sb.auth.getSession();
    if (data && data.session) cargar();
  };
  sb.auth.onAuthStateChange((ev, s) => { if (s) cargar(); });
  document.addEventListener('mi-dia-fecha', cargar);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) cargar(); });
  document.addEventListener('click', (ev) => { if (ev.target.closest && ev.target.closest('#recargar') && ev.isTrusted) setTimeout(cargar, 400); });
  setInterval(() => { if (!document.hidden) cargar(); }, 5 * 60 * 1000);
  // Las tarjetas de BES (cambios de datos, sin vendedor, faltantes RH) llegan solas a la columna derecha: repintar el número
  let tBes = null;
  new MutationObserver(() => { if (!hoy) return; clearTimeout(tBes); tBes = setTimeout(pintar, 300); })
    .observe(document.querySelector('#p-tablero .der') || document.body, {childList: true});
  arrancar();
})();
