// Mi día: salud del día (sueño, pasos, kcal activas, pulso en reposo, VFC).
// Los datos los manda el Atajo "Salud a mi dia" del iPhone (Apple Watch) a la función mi-dia-salud,
// que los guarda en mi_dia_salud. Acá se leen con mi_dia_salud_de. Tarjeta en la columna derecha, debajo de comidas.
(function () {
  const sb = window.supabase.createClient('https://xdwfnfsxnuvwwoxzwqne.supabase.co',
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inhkd2ZuZnN4bnV2d3dveHp3cW5lIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTg1NDQwMTUsImV4cCI6MjA3NDEyMDAxNX0.fBhtfAEEhd5FbfmE4aziLH-1zoHDmVPJWWZ5Lr-d4Mk',
    {auth: {persistSession: true, autoRefreshToken: false, detectSessionInUrl: false}});
  const ZONA = 'America/Asuncion';
  const hoyPY = () => new Intl.DateTimeFormat('en-CA', {timeZone: ZONA}).format(new Date());
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const num = (v) => (v === null || v === undefined || v === '' || !isFinite(Number(v)) ? null : Number(v));
  const miles = (v) => Math.round(v).toLocaleString('es-PY');
  const LETRA = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];
  const letraDia = (f) => LETRA[new Date(f + 'T12:00:00Z').getUTCDay()];
  const hm = (m) => { m = Math.round(m); const h = Math.floor(m / 60); return h ? h + ' h ' + String(m % 60).padStart(2, '0') : (m % 60) + ' min'; };
  const horaPY = (f) => { try { return new Intl.DateTimeFormat('es-PY', {timeZone: ZONA, hour: '2-digit', minute: '2-digit', hour12: false}).format(new Date(f)); } catch (e) { return ''; } };

  // "00:45 → 08:30" con las horas de dormirse y despertarse (si el Atajo las manda)
  const horario = (d) => d && d.sueno_inicio && d.sueno_fin ? horaPY(d.sueno_inicio) + ' → ' + horaPY(d.sueno_fin) : '';
  const fechaTxt = (f) => Number(String(f).slice(8, 10)) + '/' + Number(String(f).slice(5, 7));
  const kg = (v) => Number(v).toLocaleString('es-PY', {minimumFractionDigits: 1, maximumFractionDigits: 1});
  // Objetivo de peso que dijo Lucho (dic 2026): 79–80 kg
  const OBJ_PESO = [79, 80];

  let datos = null;

  const estilo = () => {
    if (document.getElementById('sa-estilo')) return;
    const s = document.createElement('style');
    s.id = 'sa-estilo';
    s.textContent =
      '.sa-card{--sa:#7c5cff;--sa2:#ff4fd8;--sa3:#2de2c4;position:relative;display:flex;flex-direction:column;gap:10px;padding:14px 16px 14px 18px;border:1px solid rgba(124,92,255,.5);background:linear-gradient(160deg,rgba(124,92,255,.13),rgba(255,79,216,.05));color:var(--fg,#e9e6ff);clip-path:polygon(0 0,calc(100% - 12px) 0,100% 12px,100% 100%,12px 100%,0 calc(100% - 12px))}' +
      '.sa-card::before{content:"";position:absolute;left:0;top:0;width:3px;height:100%;background:var(--sa);box-shadow:0 0 12px var(--sa)}' +
      '.sa-cab{display:flex;justify-content:space-between;gap:10px;font-family:var(--mono,monospace);font-size:11px;letter-spacing:.18em;color:var(--sa);font-weight:700}' +
      '.sa-cab span:last-child{color:var(--mut,#8f8aa8);font-weight:400;letter-spacing:.08em}' +
      '.sa-top{display:flex;align-items:flex-end;justify-content:space-between;gap:10px}' +
      '.sa-et{display:block;font-family:var(--mono,monospace);font-size:10px;letter-spacing:.16em;color:var(--mut,#8f8aa8)}' +
      '.sa-hora{display:block;margin-top:3px;font-family:var(--mono,monospace);font-size:12px;letter-spacing:.06em;color:var(--fg,#e9e6ff);opacity:.85}' +
      '.sa-sueno{font-family:var(--mono,monospace);font-size:30px;font-weight:700;color:var(--sa);text-shadow:0 0 16px var(--sa);line-height:1.05}' +
      '.sa-semana{display:flex;align-items:flex-end;gap:4px;height:38px}' +
      '.sa-semana i{display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:2px;width:12px;height:100%;font-style:normal;font-family:var(--mono,monospace);font-size:9px;color:var(--mut,#8f8aa8)}' +
      '.sa-semana i b{display:block;width:100%;min-height:2px;border-radius:2px 2px 0 0;background:rgba(124,92,255,.4)}' +
      '.sa-semana i.hoy b{background:var(--sa);box-shadow:0 0 8px var(--sa)}.sa-semana i.hoy{color:var(--sa)}.sa-semana i.nada b{background:rgba(255,255,255,.08)}' +
      '.sa-fases{display:flex;height:10px;border-radius:5px;overflow:hidden;background:rgba(255,255,255,.07)}' +
      '.sa-fases b{display:block;height:100%;width:0;transition:width 1.1s cubic-bezier(.2,.9,.3,1)}' +
      '.sa-f-deep{background:#5a3dff;box-shadow:0 0 8px #5a3dff}.sa-f-rem{background:#ff4fd8}.sa-f-core{background:#9d8bff}.sa-f-awake{background:#ffb547}' +
      '.sa-ley{display:flex;flex-wrap:wrap;gap:4px 12px;font-family:var(--mono,monospace);font-size:11px;color:var(--mut,#8f8aa8)}' +
      '.sa-ley span::before{content:"";display:inline-block;width:8px;height:8px;border-radius:2px;margin-right:5px;vertical-align:-1px;background:var(--c)}' +
      '.sa-ley b{color:var(--fg,#e9e6ff);font-weight:600;margin-left:4px}' +
      '.sa-act{display:grid;grid-template-columns:1fr 1fr;gap:10px;padding-top:8px;border-top:1px dashed var(--line2,rgba(255,255,255,.12))}' +
      '.sa-grande{font-family:var(--mono,monospace);font-size:22px;font-weight:700;color:var(--sa3);text-shadow:0 0 12px var(--sa3);line-height:1.1}' +
      '.sa-cor{display:flex;gap:16px;font-family:var(--mono,monospace);font-size:12.5px}' +
      '.sa-cor b{color:var(--sa2);font-weight:700}.sa-cor small{color:var(--mut,#8f8aa8);margin-left:3px}' +
      '.sa-vacio{margin:0;font-size:12.5px;color:var(--mut,#8f8aa8)}' +
      '.sa-pie{font-family:var(--mono,monospace);font-size:10px;color:var(--mut,#8f8aa8);letter-spacing:.08em}' +
      '.sa-card{cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent;transition:transform .12s}.sa-card:active{transform:scale(.985)}' +
      '.sa-entrar{color:var(--sa);opacity:.8}' +
      '.sa-dias{display:flex;flex-direction:column}' +
      '.sa-dia{display:grid;grid-template-columns:54px 1fr auto;gap:8px;align-items:center;padding:7px 0;border-top:1px dashed var(--line2,rgba(255,255,255,.12));font-family:var(--mono,monospace);font-size:12px}' +
      '.sa-dia span:first-child{color:var(--mut,#8f8aa8)}.sa-dia span:last-child{color:var(--mut,#8f8aa8);text-align:right}' +
      '.sa-dia .sa-fases{height:8px}' +
      '.sa-peso{justify-content:space-between;align-items:baseline}.sa-peso b{color:#ffb547}.sa-peso-d{font-size:11px;color:var(--mut,#8f8aa8)}' +
      '.sa-lin{width:100%;height:150px;display:block;overflow:visible}' +
      '.sa-lin text{font-family:var(--mono,monospace);font-size:10px;fill:var(--mut,#8f8aa8)}' +
      '.sa-lin .l{fill:none;stroke:#ffb547;stroke-width:2.2;stroke-linejoin:round;filter:drop-shadow(0 0 4px rgba(255,181,71,.6))}' +
      '.sa-lin .p{fill:#ffb547}.sa-lin .u{fill:#fff;stroke:#ffb547;stroke-width:2}.sa-lin .o{fill:rgba(45,226,196,.12)}.sa-lin .ot{fill:#2de2c4}' +
      '.sa-pesos{display:flex;flex-direction:column}.sa-pesos div{display:grid;grid-template-columns:48px 62px 1fr;gap:8px;padding:7px 0;border-top:1px dashed var(--line2,rgba(255,255,255,.12));font-size:12px}' +
      '.sa-pesos span:first-child{font-family:var(--mono,monospace);color:var(--mut,#8f8aa8)}.sa-pesos b{font-family:var(--mono,monospace);color:#ffb547}.sa-pesos small{color:var(--mut,#8f8aa8)}' +
      '@media (prefers-reduced-motion:reduce){.sa-fases b{transition:none}}';
    document.head.append(s);
  };

  const pintar = () => {
    const der = document.querySelector('#p-tablero .der');
    if (!der || !datos) return;
    estilo();
    const d = datos.dia || {};
    const esHoy = !datos.fecha || datos.fecha === hoyPY();

    const card = el('section', 'sa-card');
    card.id = 'sa-card';
    const cab = el('div', 'sa-cab');
    cab.append(el('span', null, esHoy ? 'SALUD DE HOY' : 'SALUD DEL ' + Number(String(datos.fecha).slice(8, 10)) + '/' + Number(String(datos.fecha).slice(5, 7))), el('span', null, '⌚ APPLE WATCH'));
    card.append(cab);

    const sueno = num(d.sueno_min);
    const top = el('div', 'sa-top');
    const izq = el('div');
    izq.append(el('span', 'sa-et', 'SUEÑO'), el('div', 'sa-sueno', sueno ? hm(sueno) : '—'));
    if (horario(d)) izq.append(el('span', 'sa-hora', '🌙 ' + horario(d) + ' ☀'));
    const semana = el('div', 'sa-semana');
    const sem = Array.isArray(datos.semana) ? datos.semana : [];
    const max = Math.max(60, ...sem.map((x) => num(x.sueno_min) || 0));
    sem.forEach((x, i) => {
      const v = num(x.sueno_min);
      const it = el('i', [i === sem.length - 1 ? 'hoy' : '', v ? '' : 'nada'].filter(Boolean).join(' ') || null);
      const b = el('b');
      b.style.height = Math.max(2, Math.round(26 * (v || 0) / max)) + 'px';
      it.title = x.fecha + ': ' + (v ? hm(v) + ' de sueño' : 'sin datos') + (num(x.pasos) !== null ? ' · ' + miles(x.pasos) + ' pasos' : '');
      it.append(b, document.createTextNode(letraDia(x.fecha)));
      semana.append(it);
    });
    top.append(izq, semana);
    card.append(top);

    const fases = [['deep', 'Profundo', d.profundo, '#5a3dff'], ['rem', 'REM', d.rem, '#ff4fd8'], ['core', 'Núcleo', d.core, '#9d8bff'], ['awake', 'Despierto', d.despierto, '#ffb547']]
      .map(([k, n, v, c]) => [k, n, num(v), c]).filter((f) => f[2]);
    if (fases.length) {
      const tot = fases.reduce((a, f) => a + f[2], 0);
      const bar = el('div', 'sa-fases');
      const anim = [];
      fases.forEach(([k, n, v]) => { const b = el('b', 'sa-f-' + k); b.title = n + ': ' + hm(v); bar.append(b); anim.push([b, 100 * v / tot]); });
      const ley = el('div', 'sa-ley');
      fases.forEach(([, n, v, c]) => { const s = el('span', null, n); s.style.setProperty('--c', c); s.append(el('b', null, hm(v))); ley.append(s); });
      card.append(bar, ley);
      requestAnimationFrame(() => requestAnimationFrame(() => anim.forEach(([b, w]) => { b.style.width = w + '%'; })));
    }

    const pasos = num(d.pasos), kcal = num(d.kcal_activas), fc = num(d.fc_reposo), vfc = num(d.vfc);
    if (!datos.dia) {
      card.append(el('p', 'sa-vacio', esHoy ? 'Todavía no llegaron datos del reloj hoy. El Atajo "Salud a mi dia" los manda a las 9:00 y a las 23:30.' : 'Ese día no llegaron datos del reloj.'));
    } else {
      const act = el('div', 'sa-act');
      const p = el('div'); p.append(el('span', 'sa-et', 'PASOS'), el('div', 'sa-grande', pasos !== null ? miles(pasos) : '—'));
      const k = el('div'); k.append(el('span', 'sa-et', 'KCAL ACTIVAS'), el('div', 'sa-grande', kcal !== null ? miles(kcal) : '—'));
      act.append(p, k);
      const cor = el('div', 'sa-cor');
      const a = el('span', null, '♥ Reposo '); a.append(el('b', null, fc !== null ? String(Math.round(fc)) : '—'), el('small', null, 'lpm'));
      const b = el('span', null, 'VFC '); b.append(el('b', null, vfc !== null ? String(Math.round(vfc)) : '—'), el('small', null, 'ms'));
      cor.append(a, b);
      card.append(act, cor);
      if (d.actualizado_at) card.append(el('span', 'sa-pie', 'ACTUALIZADO ' + (esHoy ? 'A LAS ' : '') + horaPY(d.actualizado_at)));
    }

    const ps = datos.peso && num(datos.peso.kg) !== null ? datos.peso : null;
    if (ps) {
      const fila = el('div', 'sa-cor sa-peso');
      const a = el('span', null, '⚖ Peso '); a.append(el('b', null, kg(ps.kg)), el('small', null, 'kg'));
      fila.append(a);
      const dif = num(ps.anterior) !== null ? num(ps.kg) - num(ps.anterior) : null;
      fila.append(el('span', 'sa-peso-d', (dif !== null && Math.abs(dif) >= 0.05 ? (dif < 0 ? '▼ ' : '▲ ') + kg(Math.abs(dif)) + ' · ' : '') + fechaTxt(ps.fecha)));
      card.append(fila);
    }
    card.append(el('span', 'sa-pie sa-entrar', 'TOCÁ PARA VER PROMEDIOS Y GRÁFICOS →'));
    card.setAttribute('role', 'button');
    card.tabIndex = 0;
    card.onclick = abrir;
    card.onkeydown = (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); abrir(); } };

    const vieja = document.getElementById('sa-card');
    if (vieja) vieja.replaceWith(card);
    else {
      const ref = document.getElementById('cm-card') || document.getElementById('hab-panel');
      if (ref) ref.after(card); else der.prepend(card);
    }
  };

  // ---- pantalla completa ----
  const FASES = [['deep', 'Profundo', 'profundo', '#5a3dff'], ['rem', 'REM', 'rem', '#ff4fd8'], ['core', 'Núcleo', 'core', '#9d8bff'], ['awake', 'Despierto', 'despierto', '#ffb547']];
  const barraFases = (d, conLeyenda) => {
    const f = FASES.map(([k, n, campo, c]) => [k, n, num(d[campo]), c]).filter((x) => x[2]);
    if (!f.length) return null;
    const tot = f.reduce((a, x) => a + x[2], 0);
    const caja = el('div');
    const bar = el('div', 'sa-fases');
    f.forEach(([k, n, v]) => { const b = el('b', 'sa-f-' + k); b.title = n + ': ' + hm(v); b.dataset.w = (100 * v / tot).toFixed(1); bar.append(b); });
    caja.append(bar);
    if (conLeyenda) {
      const ley = el('div', 'sa-ley');
      ley.style.marginTop = '8px';
      f.forEach(([, n, v, c]) => { const s = el('span', null, n); s.style.setProperty('--c', c); s.append(el('b', null, hm(v) + ' · ' + Math.round(100 * v / tot) + '%')); ley.append(s); });
      caja.append(ley);
    }
    requestAnimationFrame(() => requestAnimationFrame(() => bar.querySelectorAll('b').forEach((b) => { b.style.width = b.dataset.w + '%'; })));
    return caja;
  };
  const dato = (etq, valor, unidad, color, extra) => {
    const d = el('div', 'pa-dato');
    if (color) d.style.setProperty('--c', color);
    const b = el('b', null, valor);
    if (unidad) b.append(el('small', null, unidad));
    d.append(el('span', null, etq), b);
    if (extra) d.append(el('i', null, extra));
    return d;
  };

  // gráfico de línea del peso (las barras desde cero no muestran diferencias de 1 kg)
  const NS = 'http://www.w3.org/2000/svg';
  const svgEl = (t, a) => { const e = document.createElementNS(NS, t); Object.entries(a || {}).forEach(([k, v]) => e.setAttribute(k, v)); return e; };
  const lineaPeso = (pesos) => {
    const W = 320, H = 150, L = 34, R = 8, T = 10, B = 20;
    const ts = pesos.map((x) => new Date(x.fecha + 'T12:00:00Z').getTime());
    const vs = pesos.map((x) => Number(x.kg));
    const lo = Math.floor(Math.min(...vs, OBJ_PESO[0]) - 0.5), hi = Math.ceil(Math.max(...vs, OBJ_PESO[1]) + 0.5);
    const t0 = Math.min(...ts), t1 = Math.max(...ts, t0 + 864e5);
    const X = (t) => L + (W - L - R) * (t - t0) / (t1 - t0);
    const Y = (v) => T + (H - T - B) * (hi - v) / (hi - lo);
    const s = svgEl('svg', {viewBox: `0 0 ${W} ${H}`, class: 'sa-lin', role: 'img', 'aria-label': 'Peso en el tiempo'});
    s.append(svgEl('rect', {class: 'o', x: L, y: Y(OBJ_PESO[1]), width: W - L - R, height: Y(OBJ_PESO[0]) - Y(OBJ_PESO[1])}));
    const ot = svgEl('text', {class: 'ot', x: L + 4, y: Y(OBJ_PESO[0]) - 4, 'text-anchor': 'start'}); ot.textContent = 'objetivo ' + OBJ_PESO[0] + '–' + OBJ_PESO[1];
    s.append(ot);
    for (let v = lo; v <= hi; v++) {
      if ((hi - lo) > 6 && v % 2) continue;
      const tx = svgEl('text', {x: L - 6, y: Y(v) + 3, 'text-anchor': 'end'}); tx.textContent = v; s.append(tx);
    }
    s.append(svgEl('polyline', {class: 'l', points: pesos.map((x, i) => X(ts[i]).toFixed(1) + ',' + Y(vs[i]).toFixed(1)).join(' ')}));
    pesos.forEach((x, i) => {
      const c = svgEl('circle', {class: i === pesos.length - 1 ? 'u' : 'p', cx: X(ts[i]), cy: Y(vs[i]), r: i === pesos.length - 1 ? 4.5 : 3});
      const tt = svgEl('title'); tt.textContent = fechaTxt(x.fecha) + ': ' + kg(x.kg) + ' kg'; c.append(tt);
      s.append(c);
    });
    [0, pesos.length - 1].filter((v, i, a) => a.indexOf(v) === i).forEach((i) => {
      const tx = svgEl('text', {x: X(ts[i]), y: H - 4, 'text-anchor': i ? 'end' : 'start'}); tx.textContent = fechaTxt(pesos[i].fecha); s.append(tx);
    });
    return s;
  };
  async function pintarPesos(bp, fecha) {
    const {data, error} = await sb.rpc('mi_dia_pesos', {p_fecha: fecha, p_dias: 90});
    const lbl = bp.firstChild;
    bp.replaceChildren(lbl);
    if (error || !data) { bp.append(el('p', 'pa-nota', 'No se pudo cargar el peso.')); return; }
    const pesos = (data.pesos || []).filter((x) => num(x.kg) !== null);
    if (!pesos.length) { bp.append(el('p', 'pa-nota', 'Todavía no hay pesos anotados. Decile a Claude "hoy pesé 80 kg" y aparece acá.')); return; }
    const u = pesos[pesos.length - 1], pri = pesos[0];
    const g = el('div', 'pa-grande', kg(u.kg));
    g.append(el('small', null, 'kg · ' + fechaTxt(u.fecha)));
    bp.append(g);
    const falta = num(u.kg) - OBJ_PESO[1];
    const dif = pesos.length > 1 ? num(u.kg) - num(pri.kg) : null;
    const gr = el('div', 'pa-grilla');
    gr.append(
      dato('DESDE ' + fechaTxt(pri.fecha), dif === null ? '—' : (dif > 0 ? '+' : dif < 0 ? '−' : '') + kg(Math.abs(dif)), 'kg', dif !== null && dif <= 0 ? '#2de2c4' : '#ffb547'),
      dato('OBJETIVO', OBJ_PESO[0] + '–' + OBJ_PESO[1], 'kg', '#2de2c4', falta > 0 ? 'faltan ' + kg(falta) + ' kg' : 'estás dentro'));
    bp.append(gr);
    if (pesos.length > 1) bp.append(lineaPeso(pesos));
    const lista = el('div', 'sa-pesos');
    pesos.slice().reverse().forEach((x) => {
      const f = el('div');
      f.append(el('span', null, fechaTxt(x.fecha)), el('b', null, kg(x.kg) + ' kg'), el('small', null, String(x.detalle || '').split(' · ')[0].replace(/^[0-9.,]+\s*kg\s*/i, '')));
      lista.append(f);
    });
    bp.append(lista);
  }

  let periodo = 7;
  function abrir() {
    if (!datos || !window.miDiaPantalla) return;
    const G = window.miDiaGraf;
    const fecha = datos.fecha || hoyPY();
    const esHoy = fecha === hoyPY();
    const p = window.miDiaPantalla({titulo: 'SALUD', sub: (esHoy ? 'Hoy' : 'Día ' + fechaTxt(fecha)) + ' · Apple Watch', color: '#7c5cff'});
    const d = datos.dia || {};

    // Hoy: sueño
    const b1 = el('section', 'pa-bloque');
    b1.append(el('span', 'pa-lbl', 'SUEÑO ' + (esHoy ? 'DE ANOCHE' : 'DE ESA NOCHE')));
    b1.append(el('div', 'pa-grande', num(d.sueno_min) ? hm(num(d.sueno_min)) : '—'));
    if (horario(d)) b1.append(el('span', 'sa-hora', '🌙 Te dormiste ' + horaPY(d.sueno_inicio) + ' · ☀ te despertaste ' + horaPY(d.sueno_fin)));
    const fb = barraFases(d, true);
    if (fb) b1.append(fb); else b1.append(el('p', 'pa-nota', 'Sin fases de sueño para este día.'));
    // Hoy: actividad y corazón
    const g = el('div', 'pa-grilla');
    g.append(
      dato('PASOS', num(d.pasos) !== null ? miles(d.pasos) : '—', null, '#2de2c4'),
      dato('KCAL ACTIVAS', num(d.kcal_activas) !== null ? miles(d.kcal_activas) : '—', null, '#2de2c4'),
      dato('PULSO REPOSO', num(d.fc_reposo) !== null ? String(Math.round(d.fc_reposo)) : '—', 'lpm', '#ff4fd8'),
      dato('VFC', num(d.vfc) !== null ? String(Math.round(d.vfc)) : '—', 'ms', '#ff4fd8'));
    b1.append(g);
    if (d.actualizado_at) b1.append(el('span', 'sa-pie', 'ACTUALIZADO ' + horaPY(d.actualizado_at)));
    p.cuerpo.append(b1);

    // Peso (siempre últimos 90 días: se pesa cada tanto, no todos los días)
    const bp = el('section', 'pa-bloque');
    bp.style.setProperty('--pa', '#ffb547');
    bp.append(el('span', 'pa-lbl', 'PESO'), el('p', 'pa-nota', 'Cargando…'));
    p.cuerpo.append(bp);
    pintarPesos(bp, fecha);

    // Período
    const zona = el('div');
    zona.style.cssText = 'display:flex;flex-direction:column;gap:14px';
    const cab = el('section', 'pa-bloque');
    const top = el('div', 'pa-top');
    top.append(el('span', 'pa-lbl', 'PROMEDIOS'), G.periodos(periodo, (n) => { periodo = n; cargarHist(); }));
    const prom = el('div', 'pa-grilla');
    const notaProm = el('p', 'pa-nota', 'Cargando…');
    cab.append(top, prom, notaProm);
    p.cuerpo.append(cab, zona);

    const bloqueGraf = (titulo, nodo) => { const b = el('section', 'pa-bloque'); b.append(el('span', 'pa-lbl', titulo), nodo); return b; };

    async function cargarHist() {
      const {data, error} = await sb.rpc('mi_dia_salud_hist', {p_fecha: fecha, p_dias: periodo});
      if (error || !data || !Array.isArray(data.dias)) { notaProm.textContent = 'No se pudo cargar el historial.'; return; }
      const dias = data.dias;
      const conDatos = dias.filter((x) => num(x.sueno_min) !== null || num(x.pasos) !== null).length;
      // pasos y kcal de hoy todavía no están completos: no cuentan para el promedio
      const cerrados = esHoy ? dias.slice(0, -1) : dias;
      const s = G.promedio(dias, (x) => num(x.sueno_min));
      const pz = G.promedio(cerrados, (x) => num(x.pasos));
      const k = G.promedio(cerrados, (x) => num(x.kcal_activas));
      const f = G.promedio(dias, (x) => num(x.fc_reposo));
      const v = G.promedio(dias, (x) => num(x.vfc));
      const dp = G.promedio(dias, (x) => num(x.profundo));
      const rm = G.promedio(dias, (x) => num(x.rem));
      prom.replaceChildren(
        dato('SUEÑO', s ? hm(s.prom) : '—', null, '#7c5cff', s ? 'mejor ' + hm(s.max) + ' · peor ' + hm(s.min) : null),
        dato('PROFUNDO / REM', dp || rm ? (dp ? hm(dp.prom) : '—') + ' / ' + (rm ? hm(rm.prom) : '—') : '—', null, '#ff4fd8'),
        dato('PASOS', pz ? miles(pz.prom) : '—', null, '#2de2c4', pz ? 'mejor ' + miles(pz.max) : null),
        dato('KCAL ACTIVAS', k ? miles(k.prom) : '—', null, '#2de2c4'),
        dato('PULSO REPOSO', f ? String(Math.round(f.prom)) : '—', 'lpm', '#ff4fd8', f ? Math.round(f.min) + '–' + Math.round(f.max) + ' lpm' : null),
        dato('VFC', v ? String(Math.round(v.prom)) : '—', 'ms', '#ff4fd8', v ? Math.round(v.min) + '–' + Math.round(v.max) + ' ms' : null));
      notaProm.textContent = conDatos < periodo
        ? 'Hay datos de ' + conDatos + ' de ' + periodo + ' días. Los promedios se van afinando a medida que el reloj manda más días.' + (esHoy ? ' Pasos y kcal no cuentan hoy porque el día no terminó.' : '')
        : 'Promedio de los últimos ' + periodo + ' días.' + (esHoy ? ' Pasos y kcal no cuentan hoy porque el día no terminó.' : '');

      const lista = el('div', 'sa-dias');
      dias.slice().reverse().filter((x) => num(x.sueno_min)).slice(0, 14).forEach((x) => {
        const fila = el('div', 'sa-dia');
        fila.append(el('span', null, fechaTxt(x.fecha)), barraFases(x, false) || el('span'), el('span', null, hm(num(x.sueno_min)) + (horario(x) ? ' · ' + horario(x) : '')));
        lista.append(fila);
      });

      zona.replaceChildren(
        bloqueGraf('SUEÑO POR NOCHE', G.barras(dias, (x) => num(x.sueno_min), {color: '#7c5cff', fmt: hm, meta: {valor: 480, txt: '8 h', color: '#2de2c4'}})),
        bloqueGraf('FASES POR NOCHE', lista.childNodes.length ? lista : el('p', 'pa-nota', 'Todavía no hay noches con fases.')),
        bloqueGraf('PASOS', G.barras(dias, (x) => num(x.pasos), {color: '#2de2c4', fmt: miles, sinUltimo: esHoy})),
        bloqueGraf('KCAL ACTIVAS', G.barras(dias, (x) => num(x.kcal_activas), {color: '#2de2c4', fmt: (z) => miles(z) + ' kcal', sinUltimo: esHoy})),
        bloqueGraf('PULSO EN REPOSO', G.barras(dias, (x) => num(x.fc_reposo), {color: '#ff4fd8', fmt: (z) => Math.round(z) + ' lpm'})),
        bloqueGraf('VFC', G.barras(dias, (x) => num(x.vfc), {color: '#ff4fd8', fmt: (z) => Math.round(z) + ' ms'})));
    }
    cargarHist();
  }

  let pedida = null;
  const cargar = async () => {
    const {data, error} = await sb.rpc('mi_dia_salud_de', {p_fecha: (pedida = window.miDiaFecha || hoyPY())});
    if (error || !data || (data.fecha && data.fecha !== pedida)) return;
    datos = data;
    pintar();
  };

  document.addEventListener('mi-dia-fecha', () => cargar());
  sb.auth.onAuthStateChange((ev, s) => { if (s) setTimeout(cargar, 500); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) cargar(); });
  document.addEventListener('click', (ev) => { if (ev.target && ev.target.id === 'recargar') setTimeout(cargar, 300); });
  setInterval(() => { if (!document.hidden) cargar(); }, 5 * 60 * 1000);
  sb.auth.getSession().then(({data}) => { if (data && data.session) cargar(); });
})();
