// Mi día: pantalla completa para "entrar" a una tarjeta (Salud, Comidas), igual que la de BTC.
// Usa los estilos .cr-capa / .cr-panel / .cr-cab / .cr-volver / .cr-cuerpo de cripto.css.
// window.miDiaPantalla({titulo, sub, color}) -> {cuerpo, sub(texto), cerrar()}
// window.miDiaGraf.barras(...) -> gráfico de barras por día con línea de promedio.
(function () {
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };

  const estilo = () => {
    if (document.getElementById('pa-estilo')) return;
    const s = document.createElement('style');
    s.id = 'pa-estilo';
    s.textContent =
      // en compu, cripto.css arma .cr-cuerpo en dos columnas con alto fijo; acá va una sola columna que se scrollea
      '.cr-panel .cr-cuerpo.pa-cuerpo{display:flex;flex-direction:column;gap:14px;overflow-y:auto;max-width:none;margin:0;padding:18px max(18px,calc((100% - 760px) / 2)) calc(28px + env(safe-area-inset-bottom))}' +
      '.pa-cuerpo>*{flex:none}' +
      '.cr-panel .bp-chip{cursor:pointer;touch-action:manipulation}.cr-panel .bp-chip:active{transform:scale(.97)}' +
      '.pa-bloque{display:flex;flex-direction:column;gap:10px;padding:16px;border:1px solid var(--line,rgba(255,255,255,.1));border-left:3px solid var(--pa,#7c5cff);background:rgba(255,255,255,.03);animation:cr-sube .35s cubic-bezier(.2,1,.4,1) backwards}' +
      '.pa-bloque:nth-child(2){animation-delay:.04s}.pa-bloque:nth-child(3){animation-delay:.08s}.pa-bloque:nth-child(4){animation-delay:.12s}.pa-bloque:nth-child(n+5){animation-delay:.16s}' +
      '.pa-lbl{font-family:var(--mono,monospace);font-size:11px;letter-spacing:.18em;color:var(--pa,#7c5cff);font-weight:700}' +
      '.pa-lbl small{color:var(--mut,#8f8aa8);font-weight:400;letter-spacing:.08em;margin-left:6px}' +
      '.pa-top{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap}' +
      '.pa-grande{font-family:var(--mono,monospace);font-size:44px;font-weight:700;line-height:1;color:var(--pa,#7c5cff);text-shadow:0 0 22px var(--pa,#7c5cff)}' +
      '.pa-grande small{font-size:15px;color:var(--fg,#e9e6ff);text-shadow:none;font-weight:400;margin-left:8px}' +
      '.pa-nota{margin:0;font-size:12.5px;color:var(--mut,#8f8aa8)}' +
      '.pa-grilla{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px}' +
      '.pa-dato{display:flex;flex-direction:column;gap:3px;padding:10px 12px;border:1px solid var(--line2,rgba(255,255,255,.12));background:rgba(255,255,255,.02)}' +
      '.pa-dato span{font-family:var(--mono,monospace);font-size:10px;letter-spacing:.14em;color:var(--mut,#8f8aa8)}' +
      '.pa-dato b{font-family:var(--mono,monospace);font-size:22px;color:var(--c,var(--fg,#e9e6ff));line-height:1.15}' +
      '.pa-dato b small{font-size:11px;color:var(--mut,#8f8aa8);font-weight:400;margin-left:3px}' +
      '.pa-dato i{font-style:normal;font-family:var(--mono,monospace);font-size:10.5px;color:var(--mut,#8f8aa8)}' +
      '.pa-graf{position:relative;display:flex;align-items:flex-end;gap:3px;height:120px;padding-top:6px}' +
      '.pa-graf i{position:relative;flex:1;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;height:100%;font-style:normal}' +
      '.pa-graf i b{display:block;width:100%;max-width:26px;min-height:2px;border-radius:2px 2px 0 0;background:var(--c,#7c5cff);opacity:.55;transform-origin:bottom;animation:pa-crece .7s cubic-bezier(.2,.9,.3,1) backwards}' +
      '.pa-graf i.ult b{opacity:1;box-shadow:0 0 10px var(--c,#7c5cff)}.pa-graf i.nada b{background:rgba(255,255,255,.08);opacity:1}' +
      '.pa-graf i.pasado b{background:#ffb547}' +
      '@keyframes pa-crece{from{transform:scaleY(0)}}' +
      '.pa-linea{position:absolute;left:0;right:0;border-top:1px dashed var(--lc,rgba(255,255,255,.55));pointer-events:none}' +
      '.pa-linea span{position:absolute;right:0;top:-15px;font-family:var(--mono,monospace);font-size:9.5px;color:var(--lc,rgba(255,255,255,.7));background:#0b0a16;padding:0 3px}' +
      '.pa-ejes{display:flex;gap:3px;font-family:var(--mono,monospace);font-size:9px;color:var(--mut,#8f8aa8)}' +
      '.pa-ejes span{flex:1;min-width:0;text-align:center;overflow:visible;white-space:nowrap;display:flex;justify-content:center}' +
      '.pa-toque{margin:0;font-family:var(--mono,monospace);font-size:11.5px;color:var(--fg,#e9e6ff);min-height:16px}' +
      '.pa-lista{display:flex;flex-direction:column;gap:8px}' +
      '@media (prefers-reduced-motion:reduce){.pa-bloque,.pa-graf i b{animation:none}}';
    document.head.append(s);
  };

  window.miDiaPantalla = ({titulo, sub, color}) => {
    estilo();
    if (navigator.vibrate) try { navigator.vibrate(10); } catch (e) { /* nada */ }
    const capa = el('div', 'cr-capa');
    const caja = el('section', 'cr-panel');
    caja.style.setProperty('--pa', color || '#7c5cff');
    caja.style.setProperty('--acento', color || '#7c5cff');
    caja.setAttribute('role', 'dialog');
    caja.setAttribute('aria-modal', 'true');
    caja.setAttribute('aria-label', titulo);
    const cab = el('div', 'cr-cab');
    const tx = el('div', 'cr-cab-tx');
    const subEl = el('span', 'cr-fecha', sub || '');
    tx.append(el('span', 'cr-tit', titulo), subEl);
    const volver = el('button', 'cr-volver');
    volver.type = 'button';
    volver.setAttribute('aria-label', 'Volver');
    volver.innerHTML = '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M15 4l-8 8 8 8" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    cab.append(volver, tx);
    const cuerpo = el('div', 'cr-cuerpo pa-cuerpo');
    caja.append(cab, cuerpo);
    capa.append(caja);
    document.body.append(capa);
    document.body.classList.add('cr-abierto');

    let cerrado = false;
    const esc = (ev) => { if (ev.key === 'Escape') cerrar(); };
    const alVolver = () => cerrar(true);
    function cerrar(desdeHistorial) {
      if (cerrado) return;
      cerrado = true;
      window.removeEventListener('popstate', alVolver);
      if (desdeHistorial !== true && history.state && history.state.paPanel) history.back();
      document.removeEventListener('keydown', esc);
      caja.classList.add('saliendo');
      capa.classList.add('saliendo');
      setTimeout(() => { capa.remove(); if (!document.querySelector('.cr-capa')) document.body.classList.remove('cr-abierto'); }, 220);
    }
    try { history.pushState({paPanel: true}, ''); } catch (e) { /* sin historial */ }
    window.addEventListener('popstate', alVolver);
    volver.onclick = () => cerrar();
    document.addEventListener('keydown', esc);
    // El chip "BTC AHORA" (btcprecio.js lo pone en la cabecera de toda pantalla) lleva a la pantalla de BTC
    cab.addEventListener('click', (ev) => {
      if (!ev.target.closest || !ev.target.closest('.bp-chip')) return;
      const badge = document.querySelector('.cr-badge');
      if (!badge) return;
      cerrar();
      setTimeout(() => badge.click(), 260);
    });
    return {cuerpo, cab, cerrar, sub: (t) => { subEl.textContent = t; }};
  };

  const LETRA = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];
  const etiqueta = (f, n) => {
    const d = new Date(f + 'T12:00:00Z');
    if (n <= 10) return LETRA[d.getUTCDay()];
    return String(d.getUTCDate());
  };

  // dias: [{fecha, ...}], val(d) -> número o null. opc: {color, fmt, meta:{valor, txt, color}, prom:true, pasado(d)->bool, cada}
  window.miDiaGraf = {
    barras(dias, val, opc) {
      opc = opc || {};
      const fmt = opc.fmt || ((v) => String(Math.round(v)));
      const caja = el('div');
      const graf = el('div', 'pa-graf');
      graf.style.setProperty('--c', opc.color || '#7c5cff');
      const vals = dias.map((d) => { const v = val(d); return v === null || v === undefined || !isFinite(v) ? null : Number(v); });
      const con = vals.filter((v) => v !== null);
      const meta = opc.meta && opc.meta.valor ? opc.meta.valor : 0;
      const max = Math.max(1, meta * 1.08, ...con) * 1.05;
      const toque = el('p', 'pa-toque', '');
      const n = dias.length;
      dias.forEach((d, i) => {
        const v = vals[i];
        const it = el('i', [i === n - 1 ? 'ult' : '', v === null ? 'nada' : '', v !== null && opc.pasado && opc.pasado(d, v) ? 'pasado' : ''].filter(Boolean).join(' ') || null);
        const b = el('b');
        b.style.height = (v === null ? 2 : Math.max(2, Math.round(100 * v / max))) + '%';
        b.style.animationDelay = Math.min(i * 18, 500) + 'ms';
        it.append(b);
        const txt = d.fecha.slice(8, 10) + '/' + d.fecha.slice(5, 7) + ': ' + (v === null ? 'sin datos' : fmt(v));
        it.title = txt;
        it.onclick = () => { toque.textContent = txt; };
        graf.append(it);
      });
      const paraProm = (opc.sinUltimo ? vals.slice(0, -1) : vals).filter((v) => v !== null);
      if (opc.prom !== false && paraProm.length > 1) {
        const p = paraProm.reduce((a, c) => a + c, 0) / paraProm.length;
        const l = el('div', 'pa-linea');
        l.style.bottom = (100 * p / max) + '%';
        l.append(el('span', null, 'prom ' + fmt(p)));
        graf.append(l);
      }
      if (meta) {
        const l = el('div', 'pa-linea');
        l.style.bottom = (100 * meta / max) + '%';
        l.style.setProperty('--lc', opc.meta.color || '#2de2c4');
        l.append(el('span', null, opc.meta.txt || 'meta'));
        l.querySelector('span').style.right = 'auto';
        l.querySelector('span').style.left = '0';
        graf.append(l);
      }
      const ejes = el('div', 'pa-ejes');
      const cada = n <= 10 ? 1 : n <= 31 ? 5 : 15;
      dias.forEach((d, i) => ejes.append(el('span', null, (n - 1 - i) % cada === 0 ? etiqueta(d.fecha, n) : '')));
      caja.append(graf, ejes, toque);
      return caja;
    },
    promedio(dias, val) {
      const v = dias.map(val).filter((x) => x !== null && x !== undefined && isFinite(x)).map(Number);
      return v.length ? {prom: v.reduce((a, c) => a + c, 0) / v.length, n: v.length, max: Math.max(...v), min: Math.min(...v)} : null;
    },
    // selector de período (7 / 30 / 90 días)
    periodos(actual, alCambiar) {
      const seg = el('div', 'cr-seg');
      [7, 30, 90].forEach((n) => {
        const b = el('button', n === actual ? 'on' : null, n + 'D');
        b.type = 'button';
        b.onclick = () => { seg.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b)); alCambiar(n); };
        seg.append(b);
      });
      return seg;
    },
    el,
  };
})();
