// Mi día: imagen animada de cada nota y de cada hábito (Claude la guarda en la columna "imagen"),
// el resumen del día como dibujo (sin texto) y los paneles vacíos con un dibujito.
// Va después de privado.js y antes de app.js: lee la misma respuesta de mi_dia_hoy, sin pedir nada extra.
// Lo privado ya viene filtrado por privado.js, así que su imagen tampoco aparece.
(function () {
  const mapa = new Map();
  let agenda = null; // null = todavía no se cargó la agenda de Google
  const guardar = (nombre, svg) => {
    if (typeof nombre === 'string' && typeof svg === 'string' && svg.trim().startsWith('<svg')) {
      mapa.set(nombre.trim(), 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg));
    }
  };
  const juntar = (d) => {
    const n = (d && d.notas) || {};
    ['recordatorios', 'proximos', 'repetidos', 'pendientes', 'ideas'].forEach((k) => (n[k] || []).forEach((x) => x && guardar(x.texto, x.imagen)));
    ((d && d.habitos) || []).forEach((h) => h && guardar(h.nombre, h.imagen));
    const g = d && d.google && d.google.datos;
    agenda = g && Array.isArray(g.agenda) ? g.agenda : null;
  };

  // ---- El día sin palabras: línea de tiempo de 6 a 23 h con lo que hay en la agenda ----
  const ZONA = 'America/Asuncion';
  const ahoraMin = () => { const [h, m] = new Intl.DateTimeFormat('en-GB', {timeZone: ZONA, hour: '2-digit', minute: '2-digit', hour12: false}).format(new Date()).split(':').map(Number); return h * 60 + m; };
  const aMin = (hhmm) => { const m = /^(\d{1,2}):(\d{2})/.exec(hhmm || ''); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };
  const DEFS = '<defs><linearGradient id="dvN" x1="0" x2="1"><stop offset="0" stop-color="#8b6bff"/><stop offset=".55" stop-color="#4fb8ff"/><stop offset="1" stop-color="#2de2c4"/></linearGradient><filter id="dvG" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>';
  const lineaDia = (ancho) => {
    const W = Math.max(260, Math.round(ancho)), H = 64, x0 = 64, x1 = W - 14, y = 34;
    const ini = 6 * 60, fin = 23 * 60;
    const xDe = (m) => x0 + (Math.min(fin, Math.max(ini, m)) - ini) / (fin - ini) * (x1 - x0);
    const ev = (agenda || []).map((e) => aMin(e && e.hora));
    const conHora = ev.filter((m) => m != null), todoDia = ev.length - conHora.length;
    const libre = !ev.length;
    const xn = xDe(ahoraMin());
    let p = '<svg class="dv-svg" viewBox="0 0 ' + W + ' ' + H + '" width="100%" height="' + H + '" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + DEFS;
    // calendario
    p += '<g filter="url(#dvG)" stroke="url(#dvN)" stroke-width="2.5"><rect x="12" y="14" width="36" height="34" rx="6"/><path d="M12 25h36M22 9v9M38 9v9"/></g>';
    if (libre) p += '<path class="dv-draw" pathLength="100" d="M22 36l6 6 11-11" stroke="#2de2c4" stroke-width="3" filter="url(#dvG)"/>';
    else p += '<g fill="#ffb547" filter="url(#dvG)">' + ev.slice(0, 6).map((_, i) => '<circle cx="' + (20 + (i % 3) * 10) + '" cy="' + (33 + Math.floor(i / 3) * 8) + '" r="2.6"/>').join('') + '</g>';
    // línea del día y marcas de hora
    p += '<line x1="' + x0 + '" y1="' + y + '" x2="' + x1 + '" y2="' + y + '" stroke="#7c5cff" stroke-opacity=".35" stroke-width="2" stroke-dasharray="2 5"/>';
    [6, 12, 18, 23].forEach((h) => { const x = xDe(h * 60); p += '<line x1="' + x + '" y1="' + (y - 4) + '" x2="' + x + '" y2="' + (y + 4) + '" stroke="#a39cc4" stroke-opacity=".5" stroke-width="1.5"/><text x="' + x + '" y="' + (y + 20) + '" fill="#a39cc4" fill-opacity=".6" font-size="10" font-family="ui-monospace,Menlo,monospace" text-anchor="middle">' + h + '</text>'; });
    p += '<linearGradient id="dvL" gradientUnits="userSpaceOnUse" x1="' + x0 + '" y1="0" x2="' + x1 + '" y2="0"><stop offset="0" stop-color="#8b6bff"/><stop offset=".55" stop-color="#4fb8ff"/><stop offset="1" stop-color="#2de2c4"/></linearGradient>';
    p += '<line x1="' + x0 + '" y1="' + y + '" x2="' + xn + '" y2="' + y + '" stroke="url(#dvL)" stroke-width="9" stroke-opacity=".22"/><line x1="' + x0 + '" y1="' + y + '" x2="' + xn + '" y2="' + y + '" stroke="url(#dvL)" stroke-width="3"/>';
    if (todoDia) p += '<rect class="dv-pulso" x="' + x0 + '" y="' + (y - 16) + '" width="' + (x1 - x0) + '" height="4" rx="2" fill="#ffb547" fill-opacity=".7"/>';
    conHora.forEach((m, i) => { const x = xDe(m); p += '<path class="dv-pulso" style="animation-delay:' + (i * 0.3) + 's" d="M' + x + ' ' + (y - 8) + 'l8 8-8 8-8-8Z" fill="' + (m < ahoraMin() ? '#a39cc4' : '#ffb547') + '" filter="url(#dvG)"/>'; });
    if (libre) [0.3, 0.55, 0.8].forEach((f, i) => { const x = x0 + (x1 - x0) * f; p += '<g transform="translate(' + x + ' ' + (y - 14) + ')"><path class="dv-tw" style="animation-delay:' + (i * 0.7) + 's" d="M0-5Q1-1 5 0Q1 1 0 5Q-1 1-5 0Q-1-1 0-5Z" fill="#2de2c4"/></g>'; });
    p += '<circle cx="' + xn + '" cy="' + y + '" r="9" stroke="#2de2c4" stroke-width="2" class="dv-onda"/><circle cx="' + xn + '" cy="' + y + '" r="5" fill="#2de2c4" filter="url(#dvG)"/>';
    return p + '</svg>';
  };
  const pintarDia = () => {
    const r = document.getElementById('resumen');
    if (!r) return;
    let v = document.getElementById('dia-visual');
    if (!v) { v = document.createElement('div'); v.id = 'dia-visual'; v.setAttribute('role', 'img'); r.after(v); }
    if (agenda === null) { v.hidden = true; return; }
    v.hidden = false;
    v.setAttribute('aria-label', agenda.length ? 'Agenda de hoy: ' + agenda.length + (agenda.length === 1 ? ' evento' : ' eventos') : 'Agenda libre hoy');
    const ancho = v.clientWidth || 320;
    const clave = agenda.length + ':' + Math.round(ancho / 20) + ':' + Math.floor(ahoraMin() / 5) + ':' + agenda.map((e) => e && e.hora).join(',');
    if (v.dataset.clave !== clave) { v.dataset.clave = clave; v.innerHTML = lineaDia(ancho); }
  };

  // ---- Paneles vacíos: un dibujito tranquilo en vez del texto ----
  const VACIOS = {
    agenda: '<rect x="12" y="12" width="36" height="34" rx="6"/><path d="M12 23h36M22 7v9M38 7v9"/><path class="dv-draw" pathLength="100" d="M22 34l6 6 11-11" stroke="#2de2c4" stroke-width="3"/>',
    proximos: '<path d="M8 30h34"/><path class="dv-flecha" d="M34 22l8 8-8 8"/><circle cx="52" cy="30" r="3" fill="#2de2c4" class="dv-pulso"/>',
    'ideas-mini': '<path d="M22 40q-8-6-8-15a16 16 0 0 1 32 0q0 9-8 15v5H22Z"/><path d="M24 51h12"/><circle class="dv-pulso" cx="30" cy="25" r="5" fill="#ffb547" stroke="none"/>',
  };
  const pintarVacios = () => {
    document.querySelectorAll('.der .vacio:not(.dv-listo)').forEach((p) => {
      const caja = p.parentElement;
      const dib = caja && VACIOS[caja.id];
      if (!dib) return;
      p.classList.add('dv-listo');
      const s = document.createElement('span');
      s.className = 'dv-vacio';
      s.setAttribute('aria-hidden', 'true');
      s.innerHTML = '<svg viewBox="0 0 60 56" width="60" height="56" fill="none" stroke="url(#dvN)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">' + DEFS + '<g filter="url(#dvG)">' + dib + '</g></svg>';
      p.prepend(s);
    });
  };

  // [contenedor, título, elemento antes del cual va la imagen (null = primera, a la izquierda de todo)]
  const LUGARES = [['.item', '.item-t', null], ['.hb-card', '.hb-tx > b', '.hb-tx']];
  let pendiente = false;
  const pintar = () => {
    pendiente = false;
    pintarDia();
    pintarVacios();
    if (!mapa.size) return;
    LUGARES.forEach(([caja, tit, antes]) => document.querySelectorAll(caja).forEach((it) => {
      const t = it.querySelector(tit);
      const c = antes ? it.querySelector(':scope > ' + antes) : it.firstChild;
      if (!t || (antes && !c)) return;
      const src = mapa.get(t.textContent.trim());
      const actual = it.querySelector(':scope > .nota-img');
      if (!src) { if (actual) actual.remove(); return; }
      if (actual) { if (actual.getAttribute('src') !== src) actual.src = src; return; }
      const img = document.createElement('img');
      img.className = 'nota-img';
      img.alt = '';
      img.decoding = 'async';
      img.src = src;
      it.insertBefore(img, c);
    }));
  };
  const programar = () => { if (!pendiente) { pendiente = true; requestAnimationFrame(pintar); } };

  const fetchPrevio = window.fetch.bind(window);
  window.fetch = async function (input, init) {
    const res = await fetchPrevio(input, init);
    try {
      const url = typeof input === 'string' ? input : (input && input.url) || '';
      if (res.ok && /\/rest\/v1\/rpc\/mi_dia_hoy/.test(url)) {
        res.clone().json().then((d) => { mapa.clear(); juntar(d); programar(); }).catch(() => {});
      }
    } catch (e) { /* sigue sin imágenes */ }
    return res;
  };

  const observar = () => new MutationObserver(programar).observe(document.body, {childList: true, subtree: true});
  if (document.body) observar(); else document.addEventListener('DOMContentLoaded', observar);
  setInterval(programar, 60 * 1000);
  window.addEventListener('resize', programar);
})();
