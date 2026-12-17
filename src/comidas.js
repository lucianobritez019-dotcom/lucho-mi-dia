// Mi día: comidas del día (las anota Claude desde el chat en mi_dia_comidas). Tarjeta en la columna derecha.
(function () {
  const sb = window.supabase.createClient('https://xdwfnfsxnuvwwoxzwqne.supabase.co',
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inhkd2ZuZnN4bnV2d3dveHp3cW5lIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTg1NDQwMTUsImV4cCI6MjA3NDEyMDAxNX0.fBhtfAEEhd5FbfmE4aziLH-1zoHDmVPJWWZ5Lr-d4Mk',
    {auth: {persistSession: true, autoRefreshToken: false, detectSessionInUrl: false}});
  const ZONA = 'America/Asuncion';
  const hoyPY = () => new Intl.DateTimeFormat('en-CA', {timeZone: ZONA}).format(new Date());
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const n0 = (v) => Math.round(Number(v) || 0);
  const LETRA = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];
  const letraDia = (f) => LETRA[new Date(f + 'T12:00:00Z').getUTCDay()];

  let datos = null;
  let abierta = false;
  let ultimoTotal = 0;

  // Ejercicio del día para la meta: lo que quemó según el reloj (kcal activas) o lo anotado como deporte,
  // el mayor de los dos (el reloj ya incluye los entrenamientos, así no se cuenta dos veces).
  const ejercicio = (d) => {
    const reg = (Array.isArray(d.ejercicio) ? d.ejercicio : []).reduce((a, x) => a + n0(x.kcal), 0);
    const act = d.reloj && d.reloj.kcal_activas != null ? n0(d.reloj.kcal_activas) : 0;
    return act >= reg ? {k: act, fuente: act ? 'reloj' : null, act, reg} : {k: reg, fuente: 'anotado', act, reg};
  };
  // Quemadas totales del día según el reloj (en reposo + activas); null si falta la energía en reposo
  const quemadas = (d) => (d.reloj && d.reloj.kcal_reposo != null ? n0(d.reloj.kcal_reposo) + n0(d.reloj.kcal_activas) : null);

  const estilo = () => {
    if (document.getElementById('cm-estilo')) return;
    const s = document.createElement('style');
    s.id = 'cm-estilo';
    s.textContent =
      '.cm-card{--cm:#2de2c4;--cm2:#ffb547;position:relative;display:flex;flex-direction:column;gap:8px;padding:14px 16px 14px 18px;border:1px solid rgba(45,226,196,.45);background:linear-gradient(160deg,rgba(45,226,196,.10),rgba(124,92,255,.05));color:var(--fg,#e9e6ff);clip-path:polygon(0 0,calc(100% - 12px) 0,100% 12px,100% 100%,12px 100%,0 calc(100% - 12px));touch-action:manipulation;-webkit-tap-highlight-color:transparent}' +
      '.cm-card::before{content:"";position:absolute;left:0;top:0;width:3px;height:100%;background:var(--cm);box-shadow:0 0 12px var(--cm)}' +
      '.cm-cab{display:flex;justify-content:space-between;gap:10px;font-family:var(--mono,monospace);font-size:11px;letter-spacing:.18em;color:var(--cm);font-weight:700;cursor:pointer}' +
      '.cm-cab span:last-child::after{content:" ▾"}.cm-card.abierta .cm-cab span:last-child::after{content:" ▴"}' +
      '.cm-top{display:flex;align-items:flex-end;justify-content:space-between;gap:10px;cursor:pointer}' +
      '.cm-num{font-family:var(--mono,monospace);font-size:32px;font-weight:700;color:var(--cm);text-shadow:0 0 16px var(--cm);line-height:1.05}' +
      '.cm-num small{font-size:13px;color:var(--fg,#e9e6ff);text-shadow:none;font-weight:400;margin-left:6px}' +
      '.cm-num.sube{animation:cm-pulso .9s ease-out}@keyframes cm-pulso{0%{transform:scale(1.18);filter:brightness(1.6)}100%{transform:none;filter:none}}' +
      '.cm-semana{display:flex;align-items:flex-end;gap:4px;height:38px}' +
      '.cm-semana i{display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:2px;width:12px;height:100%;font-style:normal;font-family:var(--mono,monospace);font-size:9px;color:var(--mut,#8f8aa8)}' +
      '.cm-semana i b{display:block;width:100%;min-height:2px;border-radius:2px 2px 0 0;background:rgba(45,226,196,.35)}' +
      '.cm-semana i.hoy b{background:var(--cm);box-shadow:0 0 8px var(--cm)}.cm-semana i.hoy{color:var(--cm)}' +
      '.cm-macros{display:flex;flex-direction:column;gap:5px}' +
      '.cm-m{display:grid;grid-template-columns:62px 1fr 62px;align-items:center;gap:8px;font-family:var(--mono,monospace);font-size:11.5px}' +
      '.cm-m span:first-child{color:var(--mut,#8f8aa8)}.cm-m span:last-child{text-align:right}' +
      '.cm-bar{height:6px;border-radius:3px;background:rgba(255,255,255,.07);overflow:hidden}' +
      '.cm-bar b{display:block;height:100%;width:0;border-radius:3px;transition:width 1s cubic-bezier(.2,.9,.3,1)}' +
      '.cm-m.p b{background:var(--cm);box-shadow:0 0 8px var(--cm)}.cm-m.c b{background:#7c5cff}.cm-m.g b{background:var(--cm2)}' +
      '.cm-lista{display:none;flex-direction:column;gap:8px;margin-top:4px}.cm-card.abierta .cm-lista{display:flex}' +
      '.cm-comida{display:flex;flex-direction:column;gap:3px;padding-top:8px;border-top:1px dashed var(--line2,rgba(255,255,255,.12))}' +
      '.cm-comida-cab{display:flex;justify-content:space-between;gap:8px;font-size:13.5px}.cm-comida-cab b{font-weight:600}' +
      '.cm-comida-cab span{font-family:var(--mono,monospace);color:var(--cm);white-space:nowrap}' +
      '.cm-hora{font-family:var(--mono,monospace);font-size:10.5px;color:var(--mut,#8f8aa8);letter-spacing:.1em}' +
      '.cm-item{display:flex;justify-content:space-between;gap:8px;font-size:12px;color:var(--mut,#8f8aa8)}.cm-item span:last-child{font-family:var(--mono,monospace)}' +
      '.cm-vacio{margin:0;font-size:12.5px;color:var(--mut,#8f8aa8)}' +
      '.cm-pie{font-family:var(--mono,monospace);font-size:10px;color:var(--mut,#8f8aa8);letter-spacing:.08em}' +
      '.cm-obj{display:flex;flex-direction:column;gap:6px;cursor:pointer}' +
      '.cm-obj-bar{position:relative;height:10px;border-radius:5px;background:rgba(255,255,255,.07);overflow:hidden}' +
      '.cm-obj-bar b{position:absolute;left:0;top:0;height:100%;width:0;border-radius:5px;background:linear-gradient(90deg,var(--cm),#7c5cff);box-shadow:0 0 12px var(--cm);transition:width 1.1s cubic-bezier(.2,.9,.3,1)}' +
      '.cm-obj-bar s{position:absolute;top:0;height:100%;width:0;background:repeating-linear-gradient(45deg,rgba(255,181,71,.55) 0 4px,rgba(255,181,71,.25) 4px 8px);text-decoration:none;transition:width 1.1s cubic-bezier(.2,.9,.3,1)}' +
      '.cm-obj.pasado .cm-obj-bar b{background:var(--cm2);box-shadow:0 0 12px var(--cm2)}' +
      '.cm-obj-txt{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;font-family:var(--mono,monospace);font-size:11px;color:var(--mut,#8f8aa8)}' +
      '.cm-obj-txt b{color:var(--cm);font-weight:700}.cm-obj.pasado .cm-obj-txt b{color:var(--cm2)}' +
      '.cm-dep{display:flex;flex-wrap:wrap;gap:6px}' +
      '.cm-dep span{font-family:var(--mono,monospace);font-size:10.5px;padding:2px 7px;border:1px solid rgba(255,181,71,.5);color:var(--cm2);border-radius:3px;box-shadow:0 0 8px rgba(255,181,71,.18) inset}' +
      '.cm-bal{display:flex;flex-wrap:wrap;justify-content:space-between;gap:4px 10px;font-family:var(--mono,monospace);font-size:11px;color:var(--mut,#8f8aa8)}.cm-bal b.def{color:var(--cm)}.cm-bal b.sup{color:var(--cm2)}' +
      '.cm-card{cursor:pointer;transition:transform .12s}.cm-card:active{transform:scale(.985)}.cm-entrar{color:var(--cm);opacity:.8}' +
      '@media (prefers-reduced-motion:reduce){.cm-num.sube{animation:none}.cm-bar b{transition:none}}';
    document.head.append(s);
  };

  const contar = (nodo, hasta) => {
    const desde = ultimoTotal;
    ultimoTotal = hasta;
    if (desde === hasta || window.matchMedia('(prefers-reduced-motion: reduce)').matches) { nodo.firstChild.nodeValue = String(hasta); return; }
    const t0 = performance.now();
    const paso = (t) => {
      const k = Math.min(1, (t - t0) / 900);
      const e = 1 - Math.pow(1 - k, 3);
      nodo.firstChild.nodeValue = String(Math.round(desde + (hasta - desde) * e));
      if (k < 1) requestAnimationFrame(paso);
    };
    requestAnimationFrame(paso);
    if (hasta > desde) { nodo.classList.remove('sube'); void nodo.offsetWidth; nodo.classList.add('sube'); }
  };

  const pintar = () => {
    const der = document.querySelector('#p-tablero .der');
    if (!der || !datos) return;
    estilo();
    const comidas = Array.isArray(datos.comidas) ? datos.comidas : [];
    const tot = comidas.reduce((a, c) => ({kcal: a.kcal + n0(c.kcal), p: a.p + Number(c.proteina || 0), c: a.c + Number(c.carbos || 0), g: a.g + Number(c.grasa || 0)}), {kcal: 0, p: 0, c: 0, g: 0});

    const card = el('section', 'cm-card' + (abierta ? ' abierta' : ''));
    card.id = 'cm-card';
    const cab = el('div', 'cm-cab');
    cab.append(el('span', null, !datos.fecha || datos.fecha === hoyPY() ? 'COMIDAS DE HOY' : 'COMIDAS DEL ' + Number(String(datos.fecha).slice(8, 10)) + '/' + Number(String(datos.fecha).slice(5, 7))), el('span', null, comidas.length ? comidas.length + (comidas.length === 1 ? ' COMIDA' : ' COMIDAS') : ''));
    const alternar = () => abrir();

    const top = el('div', 'cm-top');
    const obj = datos.objetivo && n0(datos.objetivo.base) ? datos.objetivo : null;
    const dep = Array.isArray(datos.ejercicio) ? datos.ejercicio : [];
    const ej = ejercicio(datos);
    const kDep = ej.k;
    const meta = obj ? n0(obj.base) + kDep : 0;
    const miles = (v) => n0(v).toLocaleString('es-PY');
    const num = el('div', 'cm-num', '0');
    num.append(el('small', null, meta ? '/ ' + miles(meta) + ' kcal' : 'kcal'));
    const semana = el('div', 'cm-semana');
    const sem = Array.isArray(datos.semana) ? datos.semana : [];
    const max = Math.max(1, ...sem.map((d) => n0(d.kcal)));
    sem.forEach((d, i) => {
      const it = el('i', i === sem.length - 1 ? 'hoy' : null);
      const b = el('b');
      b.style.height = Math.max(2, Math.round(26 * n0(d.kcal) / max)) + 'px';
      it.title = d.fecha + ': ' + n0(d.kcal) + ' kcal · ' + n0(d.proteina) + ' g proteína';
      it.append(b, document.createTextNode(letraDia(d.fecha)));
      semana.append(it);
    });
    top.append(num, semana);
    card.append(cab, top);

    const anim = [];
    if (meta) {
      const falta = meta - tot.kcal;
      const caja = el('div', 'cm-obj' + (falta < 0 ? ' pasado' : ''));
      const bar = el('div', 'cm-obj-bar');
      const b = el('b');
      bar.append(b);
      anim.push([b, Math.min(100, Math.round(100 * tot.kcal / meta))]);
      if (kDep) {
        const s = el('s');
        s.style.left = Math.round(100 * n0(obj.base) / meta) + '%';
        bar.append(s);
        anim.push([s, 100 - Math.round(100 * n0(obj.base) / meta)]);
        s.title = 'Ganado con deporte';
      }
      const txt = el('div', 'cm-obj-txt');
      txt.append(el('span', null, 'Base ' + miles(obj.base) + (kDep ? (ej.fuente === 'reloj' ? ' + ejercicio ⌚ ' : ' + deporte ') + miles(kDep) : '')));
      const q = el('span');
      if (falta >= 0) { q.append('Te quedan '); q.append(el('b', null, miles(falta))); q.append(' kcal'); }
      else { q.append('Te pasaste '); q.append(el('b', null, miles(-falta))); q.append(' kcal'); }
      txt.append(q);
      caja.append(bar, txt);
      if (dep.length || ej.fuente === 'reloj') {
        const chips = el('div', 'cm-dep');
        if (ej.fuente === 'reloj') chips.append(el('span', null, '⌚ Reloj +' + miles(ej.act) + ' activas'));
        dep.forEach((d) => chips.append(el('span', null, '⚡ ' + d.actividad + ' ' + miles(d.kcal))));
        caja.append(chips);
      }
      card.append(caja);
      const qm = quemadas(datos);
      if (qm) {
        const bal = tot.kcal - qm;
        const b = el('div', 'cm-bal');
        b.append(el('span', null, '🔥 Quemadas ' + miles(qm)), el('span', null, '🍽 Comidas ' + miles(tot.kcal)));
        const r = el('b', bal <= 0 ? 'def' : 'sup', (bal <= 0 ? 'Déficit ' : 'Superávit ') + miles(Math.abs(bal)));
        b.append(r);
        card.append(b);
      }
    }

    if (!comidas.length) {
      card.append(el('p', 'cm-vacio', 'Contale a Claude qué comiste (o mandale la foto) y aparece acá.'));
    } else {
      const macros = el('div', 'cm-macros');
      const kTot = Math.max(1, tot.p * 4 + tot.c * 4 + tot.g * 9);
      const barras = [];
      [['p', 'Proteína', tot.p, 4], ['c', 'Carbos', tot.c, 4], ['g', 'Grasa', tot.g, 9]].forEach(([k, nombre, gr, f]) => {
        const fila = el('div', 'cm-m ' + k);
        const bar = el('div', 'cm-bar');
        const b = el('b');
        bar.append(b);
        barras.push([b, Math.round(100 * gr * f / kTot)]);
        fila.append(el('span', null, nombre), bar, el('span', null, n0(gr) + (k === 'p' && obj && n0(obj.proteina) ? '/' + n0(obj.proteina) : '') + ' g'));
        macros.append(fila);
      });
      card.append(macros);
      requestAnimationFrame(() => requestAnimationFrame(() => barras.forEach(([b, w]) => { b.style.width = w + '%'; })));

      const lista = el('div', 'cm-lista');
      comidas.forEach((c) => {
        const caja = el('div', 'cm-comida');
        if (c.hora || c.momento) caja.append(el('span', 'cm-hora', [c.hora, c.momento].filter(Boolean).join(' · ').toUpperCase()));
        const cc = el('div', 'cm-comida-cab');
        cc.append(el('b', null, c.titulo), el('span', null, n0(c.kcal) + ' kcal'));
        caja.append(cc);
        (Array.isArray(c.items) ? c.items : []).forEach((x) => {
          const f = el('div', 'cm-item');
          f.append(el('span', null, x.n + (x.cant ? ' · ' + x.cant : '')), el('span', null, n0(x.kcal)));
          caja.append(f);
        });
        lista.append(caja);
      });
      lista.append(el('span', 'cm-pie', 'Calorías estimadas por Claude · ' + n0(tot.p) + (datos.fecha && datos.fecha !== hoyPY() ? ' g de proteína ese día' : ' g de proteína hoy')));
      card.append(lista);
    }

    requestAnimationFrame(() => requestAnimationFrame(() => anim.forEach(([b, w]) => { b.style.width = w + '%'; })));

    const entrar = el('span', 'cm-pie cm-entrar', 'TOCÁ PARA VER PROMEDIOS Y GRÁFICOS →');
    card.append(entrar);
    card.onclick = alternar;
    card.setAttribute('role', 'button');
    card.tabIndex = 0;
    card.onkeydown = (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); alternar(); } };

    const vieja = document.getElementById('cm-card');
    if (vieja) vieja.replaceWith(card);
    else {
      const hab = document.getElementById('hab-panel');
      if (hab) hab.after(card); else der.prepend(card);
    }
    contar(num, tot.kcal);
  };

  // ---- pantalla completa ----
  const fechaTxt = (f) => Number(String(f).slice(8, 10)) + '/' + Number(String(f).slice(5, 7));
  const miles = (v) => n0(v).toLocaleString('es-PY');
  const dato = (etq, valor, unidad, color, extra) => {
    const d = el('div', 'pa-dato');
    if (color) d.style.setProperty('--c', color);
    const b = el('b', null, valor);
    if (unidad) b.append(el('small', null, unidad));
    d.append(el('span', null, etq), b);
    if (extra) d.append(el('i', null, extra));
    return d;
  };
  let periodo = 7;
  function abrir() {
    if (!datos || !window.miDiaPantalla) return;
    const G = window.miDiaGraf;
    const fecha = datos.fecha || hoyPY();
    const esHoy = fecha === hoyPY();
    const p = window.miDiaPantalla({titulo: 'COMIDAS', sub: esHoy ? 'Hoy' : 'Día ' + fechaTxt(fecha), color: '#2de2c4'});
    const comidas = Array.isArray(datos.comidas) ? datos.comidas : [];
    const tot = comidas.reduce((a, c) => ({kcal: a.kcal + n0(c.kcal), p: a.p + Number(c.proteina || 0), c: a.c + Number(c.carbos || 0), g: a.g + Number(c.grasa || 0)}), {kcal: 0, p: 0, c: 0, g: 0});
    const obj = datos.objetivo && n0(datos.objetivo.base) ? datos.objetivo : null;
    const dep = Array.isArray(datos.ejercicio) ? datos.ejercicio : [];
    const ej = ejercicio(datos);
    const kDep = ej.k;
    const meta = obj ? n0(obj.base) + kDep : 0;

    // Del día
    const b1 = el('section', 'pa-bloque');
    b1.append(el('span', 'pa-lbl', esHoy ? 'HOY' : 'ESE DÍA'));
    const g = el('div', 'pa-grande', miles(tot.kcal));
    g.append(el('small', null, meta ? '/ ' + miles(meta) + ' kcal' : 'kcal'));
    b1.append(g);
    if (meta) {
      const falta = meta - tot.kcal;
      b1.append(el('p', 'pa-nota', falta >= 0 ? 'Te quedan ' + miles(falta) + ' kcal' + (kDep ? ' (base ' + miles(obj.base) + (ej.fuente === 'reloj' ? ' + ejercicio del reloj ' : ' + deporte ') + miles(kDep) + ')' : '') : 'Te pasaste ' + miles(-falta) + ' kcal'));
    }
    const pObj = obj && n0(obj.proteina) ? n0(obj.proteina) : 0;
    const gr = el('div', 'pa-grilla');
    gr.append(
      dato('PROTEÍNA', String(n0(tot.p)), pObj ? '/ ' + pObj + ' g' : 'g', '#2de2c4', pObj ? (tot.p >= pObj ? 'objetivo cumplido' : 'faltan ' + n0(pObj - tot.p) + ' g') : null),
      dato('CARBOS', String(n0(tot.c)), 'g', '#7c5cff'),
      dato('GRASA', String(n0(tot.g)), 'g', '#ffb547'));
    b1.append(gr);
    const qm = quemadas(datos);
    if (qm) {
      const bal = tot.kcal - qm;
      const g2 = el('div', 'pa-grilla');
      g2.append(
        dato('QUEMADAS', miles(qm), 'kcal', '#ffb547', 'reposo ' + miles(datos.reloj.kcal_reposo) + ' + activas ' + miles(datos.reloj.kcal_activas)),
        dato('CONSUMIDAS', miles(tot.kcal), 'kcal', '#2de2c4'),
        dato(bal <= 0 ? 'DÉFICIT' : 'SUPERÁVIT', miles(Math.abs(bal)), 'kcal', bal <= 0 ? '#2de2c4' : '#ffb547', esHoy ? 'hasta ahora: el reloj sigue sumando' : null));
      b1.append(el('span', 'pa-lbl', 'QUEMADAS VS CONSUMIDAS'), g2);
    } else if (datos.reloj && datos.reloj.kcal_activas != null) {
      b1.append(el('p', 'pa-nota', 'El reloj marca ' + miles(datos.reloj.kcal_activas) + ' kcal activas. Para ver quemadas vs consumidas falta mandar la energía en reposo desde el Atajo.'));
    }
    p.cuerpo.append(b1);

    // Lista de comidas
    const b2 = el('section', 'pa-bloque');
    b2.append(el('span', 'pa-lbl', comidas.length ? comidas.length + (comidas.length === 1 ? ' COMIDA' : ' COMIDAS') : 'COMIDAS'));
    if (!comidas.length) b2.append(el('p', 'pa-nota', 'Contale a Claude qué comiste (o mandale la foto) y aparece acá.'));
    comidas.forEach((c) => {
      const caja = el('div', 'cm-comida');
      if (c.hora || c.momento) caja.append(el('span', 'cm-hora', [c.hora, c.momento].filter(Boolean).join(' · ').toUpperCase()));
      const cc = el('div', 'cm-comida-cab');
      cc.append(el('b', null, c.titulo), el('span', null, n0(c.kcal) + ' kcal'));
      caja.append(cc);
      (Array.isArray(c.items) ? c.items : []).forEach((x) => {
        const f = el('div', 'cm-item');
        f.append(el('span', null, x.n + (x.cant ? ' · ' + x.cant : '')), el('span', null, n0(x.kcal) + ' kcal · ' + n0(x.p) + ' g P'));
        caja.append(f);
      });
      if (c.nota) caja.append(el('span', 'cm-hora', c.nota));
      b2.append(caja);
    });
    p.cuerpo.append(b2);

    // Período
    const cab = el('section', 'pa-bloque');
    const top = el('div', 'pa-top');
    top.append(el('span', 'pa-lbl', 'PROMEDIOS'), G.periodos(periodo, (n) => { periodo = n; cargarHist(); }));
    const prom = el('div', 'pa-grilla');
    const notaProm = el('p', 'pa-nota', 'Cargando…');
    cab.append(top, prom, notaProm);
    const zona = el('div');
    zona.style.cssText = 'display:flex;flex-direction:column;gap:14px';
    p.cuerpo.append(cab, zona);
    const bloqueGraf = (titulo, nodo) => { const b = el('section', 'pa-bloque'); b.append(el('span', 'pa-lbl', titulo), nodo); return b; };

    async function cargarHist() {
      const {data, error} = await sb.rpc('mi_dia_comidas_hist', {p_fecha: fecha, p_dias: periodo});
      if (error || !data || !Array.isArray(data.dias)) { notaProm.textContent = 'No se pudo cargar el historial.'; return; }
      const dias = data.dias;
      const metaDe = (x) => n0(x.base) + Math.max(n0(x.deporte), n0(x.kcal_activas));
      const quemDe = (x) => (x.kcal_reposo != null ? n0(x.kcal_reposo) + n0(x.kcal_activas) : null);
      // hoy no cuenta (el día no terminó); días sin comidas anotadas tampoco
      const cerrados = (esHoy ? dias.slice(0, -1) : dias).filter((x) => n0(x.comidas) > 0);
      const k = G.promedio(cerrados, (x) => Number(x.kcal));
      const pr = G.promedio(cerrados, (x) => Number(x.proteina));
      const ca = G.promedio(cerrados, (x) => Number(x.carbos));
      const gs = G.promedio(cerrados, (x) => Number(x.grasa));
      const enMeta = cerrados.filter((x) => metaDe(x) && n0(x.kcal) <= metaDe(x)).length;
      const conProt = cerrados.filter((x) => n0(x.proteina_obj) && Number(x.proteina) >= n0(x.proteina_obj)).length;
      const pObjP = cerrados.length ? n0(cerrados[cerrados.length - 1].proteina_obj) : 0;
      prom.replaceChildren(
        dato('KCAL POR DÍA', k ? miles(k.prom) : '—', null, '#2de2c4', k ? 'más ' + miles(k.max) + ' · menos ' + miles(k.min) : null),
        dato('PROTEÍNA', pr ? String(n0(pr.prom)) : '—', 'g', '#2de2c4', pObjP ? 'objetivo ' + pObjP + ' g' : null),
        dato('CARBOS / GRASA', ca ? n0(ca.prom) + ' / ' + (gs ? n0(gs.prom) : '—') : '—', 'g', '#7c5cff'),
        dato('DENTRO DE LAS KCAL', cerrados.length ? enMeta + ' de ' + cerrados.length : '—', 'días', '#2de2c4'),
        dato('LLEGASTE A PROTEÍNA', cerrados.length ? conProt + ' de ' + cerrados.length : '—', 'días', '#ff4fd8'));
      const conBal = cerrados.filter((x) => quemDe(x) !== null);
      if (conBal.length) {
        const bp = conBal.reduce((a, x) => a + (n0(x.kcal) - quemDe(x)), 0) / conBal.length;
        prom.append(dato(bp <= 0 ? 'DÉFICIT PROMEDIO' : 'SUPERÁVIT PROMEDIO', miles(Math.abs(bp)), 'kcal/día', bp <= 0 ? '#2de2c4' : '#ffb547', 'en ' + conBal.length + (conBal.length === 1 ? ' día' : ' días') + ' con datos del reloj'));
      }
      notaProm.textContent = cerrados.length
        ? 'Promedio de ' + cerrados.length + (cerrados.length === 1 ? ' día' : ' días') + ' con comidas anotadas' + (esHoy ? ', sin contar hoy porque el día no terminó.' : '.')
        : 'Todavía no hay días completos para promediar.';

      const ult = dias[dias.length - 1] || {};
      zona.replaceChildren(
        bloqueGraf('KCAL POR DÍA', G.barras(dias, (x) => (n0(x.comidas) ? Number(x.kcal) : null), {color: '#2de2c4', fmt: (z) => miles(z) + ' kcal', sinUltimo: esHoy, meta: metaDe(ult) ? {valor: metaDe(ult), txt: 'meta ' + miles(metaDe(ult)), color: '#ffb547'} : null, pasado: (x, v) => metaDe(x) && v > metaDe(x)})),
        bloqueGraf('PROTEÍNA POR DÍA', G.barras(dias, (x) => (n0(x.comidas) ? Number(x.proteina) : null), {color: '#ff4fd8', fmt: (z) => n0(z) + ' g', sinUltimo: esHoy, meta: n0(ult.proteina_obj) ? {valor: n0(ult.proteina_obj), txt: 'objetivo ' + n0(ult.proteina_obj) + ' g', color: '#2de2c4'} : null})));
    }
    cargarHist();
  }

  let pedida = null;
  const cargar = async () => {
    const {data, error} = await sb.rpc('mi_dia_comidas_de', {p_fecha: (pedida = window.miDiaFecha || hoyPY())});
    if (error || !data || (data.fecha && data.fecha !== pedida)) return;
    datos = data;
    pintar();
  };

  document.addEventListener('mi-dia-fecha', () => cargar());
  sb.auth.onAuthStateChange((ev, s) => { if (s) setTimeout(cargar, 400); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) cargar(); });
  document.addEventListener('click', (ev) => { if (ev.target && ev.target.id === 'recargar') setTimeout(cargar, 300); });
  setInterval(() => { if (!document.hidden) cargar(); }, 5 * 60 * 1000);
  sb.auth.getSession().then(({data}) => { if (data && data.session) cargar(); });
})();
