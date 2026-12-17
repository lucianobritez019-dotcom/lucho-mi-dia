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
      '.sa-sueno{font-family:var(--mono,monospace);font-size:30px;font-weight:700;color:var(--sa);text-shadow:0 0 16px var(--sa);line-height:1.05}' +
      '.sa-semana{display:flex;align-items:flex-end;gap:4px;height:38px}' +
      '.sa-semana i{display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:2px;width:12px;height:100%;font-style:normal;font-family:var(--mono,monospace);font-size:9px;color:var(--mut,#8f8aa8)}' +
      '.sa-semana i b{display:block;width:100%;min-height:2px;border-radius:2px 2px 0 0;background:rgba(124,92,255,.4)}' +
      '.sa-semana i.hoy b{background:var(--sa);box-shadow:0 0 8px var(--sa)}.sa-semana i.hoy{color:var(--sa)}.sa-semana i.nada b{background:rgba(255,255,255,.08)}' +
      '.sa-fases{display:flex;height:10px;border-radius:5px;overflow:hidden;background:rgba(255,255,255,.07)}' +
      '.sa-fases b{display:block;height:100%;width:0;transition:width 1.1s cubic-bezier(.2,.9,.3,1)}' +
      '.sa-f-deep{background:#5a3dff;box-shadow:0 0 8px #5a3dff}.sa-f-rem{background:var(--sa2)}.sa-f-core{background:#9d8bff}.sa-f-awake{background:#ffb547}' +
      '.sa-ley{display:flex;flex-wrap:wrap;gap:4px 12px;font-family:var(--mono,monospace);font-size:11px;color:var(--mut,#8f8aa8)}' +
      '.sa-ley span::before{content:"";display:inline-block;width:8px;height:8px;border-radius:2px;margin-right:5px;vertical-align:-1px;background:var(--c)}' +
      '.sa-ley b{color:var(--fg,#e9e6ff);font-weight:600;margin-left:4px}' +
      '.sa-act{display:grid;grid-template-columns:1fr 1fr;gap:10px;padding-top:8px;border-top:1px dashed var(--line2,rgba(255,255,255,.12))}' +
      '.sa-grande{font-family:var(--mono,monospace);font-size:22px;font-weight:700;color:var(--sa3);text-shadow:0 0 12px var(--sa3);line-height:1.1}' +
      '.sa-cor{display:flex;gap:16px;font-family:var(--mono,monospace);font-size:12.5px}' +
      '.sa-cor b{color:var(--sa2);font-weight:700}.sa-cor small{color:var(--mut,#8f8aa8);margin-left:3px}' +
      '.sa-vacio{margin:0;font-size:12.5px;color:var(--mut,#8f8aa8)}' +
      '.sa-pie{font-family:var(--mono,monospace);font-size:10px;color:var(--mut,#8f8aa8);letter-spacing:.08em}' +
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

    const vieja = document.getElementById('sa-card');
    if (vieja) vieja.replaceWith(card);
    else {
      const ref = document.getElementById('cm-card') || document.getElementById('hab-panel');
      if (ref) ref.after(card); else der.prepend(card);
    }
  };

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
