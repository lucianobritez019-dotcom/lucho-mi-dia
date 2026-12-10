// Mi día: en la pantalla de Hábitos, muestra los minutos que hice hoy (registro de Claude)
// y celebra cuando superé el mínimo del hábito (ej: leí 25 min y el mínimo es 10).
(function () {
  const sb = window.supabase.createClient('https://xdwfnfsxnuvwwoxzwqne.supabase.co',
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inhkd2ZuZnN4bnV2d3dveHp3cW5lIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTg1NDQwMTUsImV4cCI6MjA3NDEyMDAxNX0.fBhtfAEEhd5FbfmE4aziLH-1zoHDmVPJWWZ5Lr-d4Mk',
    {auth: {persistSession: true, autoRefreshToken: false, detectSessionInUrl: false}});
  const hoyPY = () => new Intl.DateTimeFormat('en-CA', {timeZone: 'America/Asuncion'}).format(new Date());
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const dia = () => !window.miDiaFecha || window.miDiaFecha === hoyPY();
  const veces = (x) => (Math.round(x * 10) / 10).toString().replace('.', ',');

  const frase = (r) => {
    if (r >= 4) return 'Bestia. Esto ya no es hábito, es identidad 🚀';
    if (r >= 3) return 'Triplicaste el mínimo. Nivel élite 💎';
    if (r >= 2) return 'El doble de lo pactado. Así se gana 🔥';
    if (r >= 1.5) return 'Fuiste más allá del mínimo 💪';
    return 'Pasaste el mínimo ⚡';
  };

  const estilo = () => {
    if (document.getElementById('sp-estilo')) return;
    const s = document.createElement('style');
    s.id = 'sp-estilo';
    s.textContent =
      '.sp-min{display:inline-flex;align-items:center;gap:6px;margin-top:6px;padding:3px 9px;font-family:var(--mono,monospace);font-size:11.5px;letter-spacing:.06em;color:#2de2c4;border:1px solid rgba(45,226,196,.45);background:rgba(45,226,196,.08);border-radius:4px;width:fit-content}' +
      '.sp-plus{display:flex;flex-direction:column;gap:2px;margin-top:6px;padding:7px 10px;border:1px solid rgba(255,181,71,.65);background:linear-gradient(135deg,rgba(255,181,71,.18),rgba(255,95,126,.08));border-radius:6px;width:fit-content;animation:sp-brillo 2.4s ease-in-out infinite}' +
      '.sp-plus b{font-family:var(--mono,monospace);font-size:13px;color:#ffcf5c;text-shadow:0 0 10px rgba(255,181,71,.7);letter-spacing:.04em}' +
      '.sp-plus small{font-size:12px;color:var(--fg,#e9e6ff);opacity:.9}' +
      '.hb-card.sp-supero{box-shadow:0 0 0 1px rgba(255,181,71,.55),0 0 22px rgba(255,181,71,.18)}' +
      '.sp-resumen{margin-top:14px;padding:12px 14px;border:1px solid rgba(255,181,71,.5);background:linear-gradient(160deg,rgba(255,181,71,.12),rgba(124,92,255,.05));clip-path:polygon(0 0,calc(100% - 12px) 0,100% 12px,100% 100%,12px 100%,0 calc(100% - 12px))}' +
      '.sp-resumen span{display:block;font-family:var(--mono,monospace);font-size:11px;letter-spacing:.18em;color:#ffb547;margin-bottom:6px}' +
      '.sp-resumen p{margin:2px 0;font-size:13.5px}' +
      '@keyframes sp-brillo{50%{box-shadow:0 0 16px rgba(255,181,71,.35)}}@media (prefers-reduced-motion:reduce){.sp-plus{animation:none}}';
    document.head.append(s);
  };

  let datos = null, pedido = null;
  const cargar = () => {
    if (!pedido) pedido = sb.rpc('mi_dia_minutos_de', {p_fecha: window.miDiaFecha || hoyPY()}).then(({data}) => { datos = Array.isArray(data) ? data : []; pedido = null; return datos; });
    return pedido;
  };

  const pintar = (capa) => {
    if (!datos) return;
    estilo();
    const porNombre = {};
    datos.forEach((d) => { porNombre[d.nombre] = d; });
    const logros = [];
    capa.querySelectorAll('.hb-card').forEach((card) => {
      if (card.dataset.sp) return;
      card.dataset.sp = '1';
      const nombre = (card.querySelector('.hb-tx b') || {}).textContent;
      const d = porNombre[nombre];
      if (!d || !d.minutos) return;
      const tx = card.querySelector('.hb-tx');
      if (d.minimo && d.minutos > d.minimo) {
        const r = d.minutos / d.minimo;
        const box = el('span', 'sp-plus');
        box.append(el('b', null, '⏱ ' + d.minutos + (dia() ? ' min hoy · ' : ' min ese día · ') + veces(r) + '× tu mínimo'), el('small', null, frase(r)));
        tx.append(box);
        card.classList.add('sp-supero');
        logros.push(d.nombre + ': ' + d.minutos + ' min (mínimo ' + d.minimo + ')');
      } else {
        tx.append(el('span', 'sp-min', '⏱ ' + d.minutos + (dia() ? ' min hoy' : ' min ese día')));
      }
    });
    const izq = capa.querySelector('.cr-izq');
    if (logros.length && izq && !izq.querySelector('.sp-resumen')) {
      const res = el('div', 'sp-resumen');
      res.append(el('span', null, dia() ? '🚀 HOY FUISTE MÁS ALLÁ' : '🚀 ESE DÍA FUISTE MÁS ALLÁ'));
      logros.forEach((l) => res.append(el('p', null, l)));
      const nota = izq.querySelector('.hb-nota');
      if (nota) nota.before(res); else izq.append(res);
    }
  };

  let capaActual = null;
  new MutationObserver(() => {
    const capa = document.querySelector('.cr-capa.hb');
    if (!capa || !capa.querySelector('.hb-card')) return;
    if (capa !== capaActual) {
      capaActual = capa;
      datos = null;
      cargar().then(() => pintar(capa));
    } else if (datos && capa.querySelector('.hb-card:not([data-sp])')) pintar(capa);
  }).observe(document.body, {childList: true, subtree: true});
})();
