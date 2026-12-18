// Mi día: familias y anillos.
// - Chip con 3 anillos (sueño, mover, ejercicio) en la cabecera: abre la pantalla de Salud.
// - Barra de familias debajo de la cabecera: Inicio · Hoy · Cuerpo · Mente · Plata · BES.
//   Cada familia muestra solo lo suyo usando las tarjetas que ya existen (no las reemplaza).
// - En Cuerpo aparece un bloque grande con los anillos, sueño, mover, ejercicio y lo comido.
// Datos: función mi_dia_anillos_de (sueño y kcal activas del reloj, minutos de deporte, kcal comidas).
(function () {
  const sb = window.supabase.createClient('https://xdwfnfsxnuvwwoxzwqne.supabase.co',
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inhkd2ZuZnN4bnV2d3dveHp3cW5lIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTg1NDQwMTUsImV4cCI6MjA3NDEyMDAxNX0.fBhtfAEEhd5FbfmE4aziLH-1zoHDmVPJWWZ5Lr-d4Mk',
    {auth: {persistSession: true, autoRefreshToken: false, detectSessionInUrl: false}});
  const ZONA = 'America/Asuncion';
  const hoyPY = () => new Intl.DateTimeFormat('en-CA', {timeZone: ZONA}).format(new Date());
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const num = (v) => (v === null || v === undefined || v === '' || !isFinite(Number(v)) ? null : Number(v));
  const miles = (v) => Math.round(v).toLocaleString('es-PY');
  const hm = (m) => { m = Math.round(m); return Math.floor(m / 60) + 'h' + String(m % 60).padStart(2, '0'); };
  const vibrar = (p) => { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) { /* sin vibración */ } };

  // Metas de los anillos (igual que en el widget del iPhone)
  const META = {sueno: 480, mover: 500, ejercicio: 30};
  const COLOR = {sueno: '#7c5cff', mover: '#ff4fd8', ejercicio: '#2de2c4'};

  const FAMILIAS = [
    ['inicio', 'INICIO', '#f1eefc'],
    ['hoy', 'HOY', '#ffb547'],
    ['cuerpo', 'CUERPO', '#a48cff'],
    ['mente', 'MENTE', '#2de2c4'],
    ['plata', 'PLATA', '#f7c948'],
    ['bes', 'BES', '#b9d157'],
  ];
  const leer = (k, d) => { try { return localStorage.getItem(k) || d; } catch (e) { return d; } };
  const guardar = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* sin almacenamiento */ } };
  let familia = leer('mi-dia-familia', 'inicio');
  if (!FAMILIAS.some(([k]) => k === familia) || familia === 'plata') familia = 'inicio';
  let datos = null;

  const estilo = () => {
    if (document.getElementById('fa-estilo')) return;
    const s = document.createElement('style');
    s.id = 'fa-estilo';
    s.textContent =
      // chip de anillos en la cabecera
      '.fa-chip{display:inline-flex;align-items:center;gap:10px;padding:0 12px;border:1px solid var(--line2);background:rgba(124,92,255,.08);color:var(--fg);font:inherit;cursor:pointer;touch-action:manipulation}' +
      '.fa-chip:hover{background:rgba(124,92,255,.16)}.fa-chip:active{transform:scale(.97)}' +
      '.fa-chip svg{flex:none}' +
      '.fa-chip .fa-v{display:flex;gap:10px;font-family:var(--mono);font-size:13px;font-weight:700;white-space:nowrap}' +
      '.fa-chip .fa-v b{font-weight:700}' +
      '.fa-anillo{transition:stroke-dasharray 1s cubic-bezier(.2,.9,.3,1)}' +
      // barra de familias
      '.fa-nav{display:flex;gap:4px;margin:2px 0 16px;border-bottom:1px solid var(--line);overflow-x:auto;scrollbar-width:none}' +
      '.fa-nav::-webkit-scrollbar{display:none}' +
      '.fa-nav button{flex:none;min-height:44px;padding:0 18px;background:none;border:0;border-bottom:3px solid transparent;color:var(--mut);font-family:var(--mono);font-size:13px;letter-spacing:.2em;cursor:pointer}' +
      '.fa-nav button:hover{color:var(--c)}' +
      '.fa-nav button.on{color:var(--c);border-bottom-color:var(--c);text-shadow:0 0 12px var(--c)}' +
      // bloque grande de Cuerpo
      '#fa-cuerpo{display:none}' +
      '.fa-big{display:flex;gap:24px;align-items:center;flex-wrap:wrap}' +
      '.fa-filas{flex:1 1 220px;display:flex;flex-direction:column;gap:6px}' +
      '.fa-fila{display:flex;align-items:baseline;gap:10px;padding:8px 0;border-bottom:1px dashed var(--line)}' +
      '.fa-fila i{width:10px;height:10px;border-radius:50%;background:var(--c);flex:none;align-self:center;box-shadow:0 0 8px var(--c)}' +
      '.fa-fila span{flex:1;font-family:var(--mono);font-size:12px;letter-spacing:.14em;color:var(--mut)}' +
      '.fa-fila b{font-family:var(--mono);font-size:24px;color:var(--c)}.fa-fila b small{font-size:12px;color:var(--mut);font-weight:400;margin-left:4px}' +
      '.fa-nota{margin:6px 0 0;font-size:12px;color:var(--mut)}' +
      // Cuerpo y Plata: la columna derecha pasa a ser el centro, a lo ancho
      'body.fam-cuerpo .tablero,body.fam-plata .tablero{grid-template-columns:minmax(0,1fr)}' +
      'body.fam-cuerpo .lado,body.fam-cuerpo .centro,body.fam-plata .lado,body.fam-plata .centro{display:none}' +
      'body.fam-cuerpo .der,body.fam-plata .der{grid-column:1;position:static;max-height:none;overflow:visible;display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:16px;align-items:start}' +
      'body.fam-cuerpo .der>*:not(#fa-cuerpo):not(#sa-card):not(#cm-card):not(#hab-panel){display:none}' +
      'body.fam-cuerpo #fa-cuerpo{display:flex;grid-column:1/-1}' +
      'body.fam-plata .der>*:not(#pt-card){display:none}' +
      // Mente: sin las tarjetas de cuerpo y plata en la columna derecha
      'body.fam-mente #sa-card,body.fam-mente #cm-card,body.fam-mente #pt-card,body.fam-bes #sa-card,body.fam-bes #cm-card,body.fam-bes #pt-card,body.fam-bes #hab-panel,body.fam-bes .pl-card{display:none}' +
      // Modo BES: las tarjetas de BES arriba de todo en la columna derecha, y el grupo BES de la lista en verde BES
      'body.modo-bes .der .sc-card,body.modo-bes .der .sv-card,body.modo-bes .der .rh-card{order:-2}' +
      '.grupo.g-bes{color:#b9d157;--acento:#b9d157;border-color:rgba(185,209,87,.5)}' +
      '@media (max-width:600px){.fa-chip .fa-v{font-size:12px;gap:8px}.fa-nav button{padding:0 12px;letter-spacing:.14em}}' +
      '@media (prefers-reduced-motion:reduce){.fa-anillo{transition:none}}';
    document.head.append(s);
  };

  // SVG de 3 anillos concéntricos
  const anillos = (size, d) => {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('width', size); svg.setAttribute('height', size); svg.setAttribute('viewBox', '0 0 100 100');
    svg.setAttribute('role', 'img');
    const v = valores(d);
    svg.setAttribute('aria-label', 'Sueño ' + v.suenoTx + ', mover ' + v.moverTx + ' kcal, ejercicio ' + v.ejTx + ' min');
    const lw = 12, gap = 2;
    [['sueno', v.sueno], ['mover', v.mover], ['ejercicio', v.ej]].forEach(([k, val], i) => {
      const r = 50 - lw / 2 - i * (lw + gap);
      const c = 2 * Math.PI * r;
      const p = val == null ? 0 : Math.max(0, Math.min(1, val / META[k]));
      const fondo = document.createElementNS(ns, 'circle');
      fondo.setAttribute('cx', 50); fondo.setAttribute('cy', 50); fondo.setAttribute('r', r);
      fondo.setAttribute('fill', 'none'); fondo.setAttribute('stroke', COLOR[k]); fondo.setAttribute('stroke-opacity', '.2'); fondo.setAttribute('stroke-width', lw);
      const arco = document.createElementNS(ns, 'circle');
      arco.setAttribute('class', 'fa-anillo');
      arco.setAttribute('cx', 50); arco.setAttribute('cy', 50); arco.setAttribute('r', r);
      arco.setAttribute('fill', 'none'); arco.setAttribute('stroke', COLOR[k]); arco.setAttribute('stroke-width', lw);
      arco.setAttribute('stroke-linecap', 'round');
      arco.setAttribute('transform', 'rotate(-90 50 50)');
      arco.setAttribute('stroke-dasharray', (p > 0 ? Math.max(0.01, p * c) : 0) + ' ' + c);
      if (p <= 0) arco.setAttribute('stroke-opacity', '0');
      svg.append(fondo, arco);
    });
    return svg;
  };
  const valores = (d) => {
    d = d || {};
    const sueno = num(d.sueno_min), mover = num(d.kcal_activas), ej = num(d.ejercicio_min) || 0;
    return {sueno, mover, ej, suenoTx: sueno ? hm(sueno) : '—', moverTx: mover !== null ? miles(mover) : '—', ejTx: miles(ej),
      comidas: num(d.kcal_comidas) || 0, obj: num(d.kcal_obj)};
  };

  const abrirSalud = () => { const c = document.getElementById('sa-card'); if (c) c.click(); };

  // ---- chip de la cabecera ----
  const chip = el('button', 'fa-chip');
  chip.type = 'button';
  chip.title = 'Sueño · Mover · Ejercicio';
  chip.onclick = () => { vibrar(10); abrirSalud(); };
  const pintarChip = () => {
    const ctl = document.querySelector('#p-tablero .controles');
    if (!ctl) return;
    const v = valores(datos);
    const tx = el('span', 'fa-v');
    const a = el('b', null, v.suenoTx); a.style.color = '#a48cff';
    const b = el('b', null, v.moverTx + ' kcal'); b.style.color = '#ff6fe0';
    const c = el('b', null, v.ejTx + ' min'); c.style.color = COLOR.ejercicio;
    tx.append(a, b, c);
    chip.replaceChildren(anillos(30, datos), tx);
    chip.setAttribute('aria-label', 'Sueño ' + v.suenoTx + ', mover ' + v.moverTx + ' kcal, ejercicio ' + v.ejTx + ' minutos. Abrir salud');
    if (!chip.isConnected) ctl.prepend(chip);
  };

  // ---- bloque grande de Cuerpo ----
  const pintarCuerpo = () => {
    const der = document.querySelector('#p-tablero .der');
    if (!der) return;
    const v = valores(datos);
    const card = el('section', 'panel');
    card.id = 'fa-cuerpo';
    card.style.flexDirection = 'column';
    card.style.gap = '10px';
    card.append(el('h3', null, 'Anillos del día'));
    const big = el('div', 'fa-big');
    const ring = anillos(170, datos);
    ring.style.cursor = 'pointer';
    ring.addEventListener('click', abrirSalud);
    const filas = el('div', 'fa-filas');
    const fila = (n, val, uni, c) => {
      const f = el('div', 'fa-fila');
      f.style.setProperty('--c', c);
      const b = el('b', null, val);
      if (uni) b.append(el('small', null, uni));
      f.append(el('i'), el('span', null, n), b);
      return f;
    };
    filas.append(
      fila('SUEÑO', v.suenoTx, 'de ' + hm(META.sueno), COLOR.sueno),
      fila('MOVER', v.moverTx, 'de ' + META.mover + ' kcal', COLOR.mover),
      fila('EJERCICIO', v.ejTx, 'de ' + META.ejercicio + ' min', COLOR.ejercicio),
      fila('COMÍ', miles(v.comidas), v.obj ? 'de ' + miles(v.obj) + ' kcal' : 'kcal', '#ffb547'));
    big.append(ring, filas);
    card.append(big, el('p', 'fa-nota', 'El sueño llega con el Atajo de las 9:00. El ejercicio suma lo que le contás a Claude de deporte (o lo del reloj, si es más).'));
    const vieja = document.getElementById('fa-cuerpo');
    if (vieja) vieja.replaceWith(card); else der.prepend(card);
  };

  // ---- barra de familias ----
  const clickVista = (nombre) => {
    const b = [...document.querySelectorAll('#vistas .vista')].find((x) => (x.querySelector('.v-n') || {}).textContent === nombre);
    if (b && !b.classList.contains('activa')) b.click();
  };
  const nav = el('nav', 'fa-nav');
  nav.id = 'familias';
  nav.setAttribute('aria-label', 'Familias');
  const aplicar = (k, desdeToque) => {
    // Plata: si la parte privada está oculta, abre la pantalla de BTC y no cambia de familia
    if (k === 'plata' && !document.getElementById('pt-card')) {
      if (!desdeToque || !window.miDiaPlata) { const badge = document.querySelector('.cr-badge'); if (badge) badge.click(); return; }
      (async () => {
        if (window.miDiaFaceId && !(await window.miDiaFaceId.pedir())) return;
        window.miDiaPlata.mostrar();
        let n = 0;
        const esperar = setInterval(() => { if (document.getElementById('pt-card') || ++n > 40) { clearInterval(esperar); if (document.getElementById('pt-card')) aplicar('plata', false); } }, 150);
      })();
      return;
    }
    // BES: prende el modo BES y va a Facturas
    // BES: prende el modo BES y muestra solo lo de BES (todo, no solo facturas)
    const amb = (a) => { const b = document.querySelector('#seg-amb [data-amb="' + a + '"]'); if (b && !b.classList.contains('on') && b.getAttribute('aria-pressed') !== 'true') b.click(); };
    if (k === 'bes') {
      const sw = document.getElementById('ver-bes');
      if (sw && !sw.checked) { sw.checked = true; sw.dispatchEvent(new Event('change')); }
      if (desdeToque) setTimeout(() => { amb('bes'); clickVista('Para hacer hoy'); }, 30);
    } else if (familia === 'bes' && desdeToque) amb('todo');
    familia = k;
    guardar('mi-dia-familia', k);
    FAMILIAS.forEach(([f]) => document.body.classList.toggle('fam-' + f, f === k));
    if (k === 'inicio' && window.miDiaInicio) window.miDiaInicio.pintar();
    nav.querySelectorAll('button').forEach((b) => { const on = b.dataset.fam === k; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    if (desdeToque) {
      if (k === 'hoy') clickVista('Para hacer hoy');
      if (k === 'mente') clickVista('Hábitos');
      vibrar(8);
      window.scrollTo({top: 0, behavior: 'smooth'});
    }
  };
  window.miDiaFamilia = (k) => aplicar(k, true);
  const montarNav = () => {
    const hud = document.querySelector('#p-tablero .hud');
    if (!hud || nav.isConnected) return;
    nav.replaceChildren(...FAMILIAS.map(([k, n, c]) => {
      const b = el('button', null, n);
      b.type = 'button';
      b.dataset.fam = k;
      b.style.setProperty('--c', c);
      b.onclick = () => aplicar(k, true);
      return b;
    }));
    hud.after(nav);
    aplicar(familia, false);
  };


  let pedida = null;
  const cargar = async () => {
    const fecha = (pedida = window.miDiaFecha || hoyPY());
    const {data, error} = await sb.rpc('mi_dia_anillos_de', {p_fecha: fecha});
    if (error || !data || fecha !== pedida) return;
    datos = data;
    estilo();
    pintarChip();
    pintarCuerpo();
  };
  const arrancar = async () => {
    estilo();
    montarNav();
    const {data} = await sb.auth.getSession();
    if (data && data.session) cargar();
  };
  sb.auth.onAuthStateChange((ev, s) => { if (s) { montarNav(); cargar(); } });
  document.addEventListener('mi-dia-fecha', cargar);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) cargar(); });
  document.addEventListener('click', (ev) => { if (ev.target.closest && ev.target.closest('#recargar')) setTimeout(cargar, 400); });
  setInterval(() => { if (!document.hidden) cargar(); }, 5 * 60 * 1000);
  // Las tarjetas de la derecha se redibujan solas: si el bloque de Cuerpo se pierde, volver a ponerlo
  // y si se oculta Plata estando en la familia Plata, volver a Inicio
  new MutationObserver(() => {
    const der = document.querySelector('#p-tablero .der');
    if (der && datos && !document.getElementById('fa-cuerpo')) pintarCuerpo();
    if (familia === 'plata' && !document.getElementById('pt-card')) aplicar('inicio', false);
  })
    .observe(document.getElementById('p-tablero') || document.body, {childList: true, subtree: true});
  arrancar();
})();
