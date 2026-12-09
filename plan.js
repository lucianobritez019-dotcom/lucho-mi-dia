// Mi día: "Compra sugerida" del plan de BTC. Se recalcula solo con las compras que registra Cripto.
(function () {
  const sb = window.supabase.createClient('https://xdwfnfsxnuvwwoxzwqne.supabase.co',
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inhkd2ZuZnN4bnV2d3dveHp3cW5lIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTg1NDQwMTUsImV4cCI6MjA3NDEyMDAxNX0.fBhtfAEEhd5FbfmE4aziLH-1zoHDmVPJWWZ5Lr-d4Mk',
    {auth: {persistSession: true, autoRefreshToken: false, detectSessionInUrl: false}});
  const nf0 = new Intl.NumberFormat('de-DE', {maximumFractionDigits: 0});
  const usd = (v) => 'US$ ' + nf0.format(Math.round(v || 0));
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  const diaNombre = (f) => {
    const d = new Date(f + 'T12:00:00Z');
    return DIAS[d.getUTCDay()] + ' ' + d.getUTCDate();
  };
  let estado = null;
  let yaFestejado = false;

  // Qué mostrar según el estado del plan
  const modo = (e) => {
    if (!e) return null;
    if (e.hoy > e.fin || e.restante <= 0) return 'cumplido';
    if (e.habil_hoy && e.falta_hoy > 0) return e.extra_hoy > 0 ? 'extra' : 'toca';
    if (e.habil_hoy) return 'hecho';
    return 'libre';
  };

  const contar = (nodo, hasta, ms) => {
    const t0 = performance.now();
    const paso = (t) => {
      const k = Math.min(1, (t - t0) / (ms || 800));
      nodo.textContent = usd(hasta * (1 - Math.pow(1 - k, 3)));
      if (k < 1) requestAnimationFrame(paso);
    };
    requestAnimationFrame(paso);
  };

  const chispas = (nodo) => {
    const r = nodo.getBoundingClientRect();
    for (let i = 0; i < 22; i++) {
      const p = el('i', 'chispa');
      const ang = Math.random() * Math.PI * 2, d = 80 * (0.5 + Math.random());
      p.style.left = r.left + r.width / 2 + 'px'; p.style.top = r.top + r.height / 2 + 'px';
      p.style.background = ['#ffb547', '#2de2c4', '#7c5cff'][i % 3];
      p.style.setProperty('--dx', Math.cos(ang) * d + 'px');
      p.style.setProperty('--dy', Math.sin(ang) * d - 40 + 'px');
      p.style.setProperty('--r', Math.round(Math.random() * 540) + 'deg');
      document.body.append(p);
      setTimeout(() => p.remove(), 900);
    }
  };

  // Tarjeta: se usa en el tablero y dentro del panel Cripto.
  // Cerrada muestra solo la compra sugerida; al tocarla se despliega el detalle.
  const abiertas = {tablero: false, panel: false};
  const tarjeta = (e, grande) => {
    const m = modo(e);
    const donde = grande ? 'panel' : 'tablero';
    const c = el('section', 'pl-card pl-' + m + (grande ? ' pl-grande' : '') + (abiertas[donde] ? ' abierta' : ''));
    c.tabIndex = 0;
    c.setAttribute('role', 'button');
    c.setAttribute('aria-expanded', abiertas[donde] ? 'true' : 'false');
    c.title = 'Tocá para ver el detalle';
    const cuando = m === 'toca' || m === 'extra' ? 'HOY' : m === 'hecho' ? '✓ HECHO HOY' : m === 'libre' ? (e.proximo_dia ? diaNombre(e.proximo_dia).toUpperCase() : '') : 'CUMPLIDO';
    const cab = el('div', 'pl-cab');
    cab.append(el('span', 'pl-lbl', 'COMPRA SUGERIDA'), el('span', 'pl-nom', cuando));
    const monto = el('b', 'pl-monto', usd(0));
    const sub = el('p', 'pl-sub');
    let valor = 0;
    if (m === 'toca') {
      valor = e.falta_hoy;
      sub.textContent = e.comprado_hoy > 0
        ? 'Para seguir el plan hoy. Ya compraste ' + usd(e.comprado_hoy) + ' de ' + usd(e.sugerido_hoy) + '.'
        : 'Para seguir el plan hoy.';
    } else if (m === 'extra') {
      valor = e.falta_hoy;
      sub.textContent = 'BTC tocó tu precio de compra extra: hoy van ' + usd(e.base_por_dia) + ' del día + ' + usd(e.extra_hoy) + ' de la reserva.';
    } else if (m === 'hecho') {
      valor = e.comprado_hoy;
      sub.textContent = '✓ Hoy ya cumpliste el plan. Próxima compra: ' + usd(e.base_por_dia) + ' (aprox.)';
    } else if (m === 'libre') {
      valor = e.base_por_dia;
      sub.textContent = e.proximo_dia ? 'Hoy no te toca. El ' + diaNombre(e.proximo_dia) + ' van unos ' + usd(e.base_por_dia) + '.' : 'Hoy no te toca.';
    } else {
      valor = e.comprado;
      sub.textContent = '🏆 Plan cumplido: compraste ' + usd(e.comprado) + ' de ' + usd(e.tope) + '.';
    }

    const avance = Math.min(100, (e.comprado / e.tope) * 100);
    const barra = el('div', 'pl-barra');
    const i = el('i');
    barra.append(i);
    const pie = el('div', 'pl-pie');
    pie.append(el('span', null, e.nombre + ': ' + usd(e.comprado) + ' de ' + usd(e.tope)), el('span', null, e.dias_restantes + ' días hábiles · quedan ' + usd(e.restante)));
    const det = el('div', 'pl-det');
    det.append(sub, barra, pie);

    if (Array.isArray(e.tramos) && e.tramos.length) {
      const lista = el('div', 'pl-tramos');
      e.tramos.forEach((t) => {
        const fila = el('div', 'pl-tramo' + (t.liberado_el ? ' ok' : ''));
        const dist = e.precio_hoy ? (e.precio_hoy / t.precio - 1) * 100 : null;
        fila.append(
          el('span', null, 'Extra si BTC ≤ ' + usd(t.precio).replace('US$ ', '')),
          el('b', null, usd(t.usd)),
          el('small', null, t.liberado_el ? 'liberado el ' + t.liberado_el.slice(8, 10) + '/' + t.liberado_el.slice(5, 7) : dist != null ? 'falta que baje ' + nf0.format(Math.max(0, dist)) + '%' : ''));
        lista.append(fila);
      });
      det.append(lista);
    }

    c.append(cab, monto, det);
    const pintarBarra = () => { i.style.width = c.classList.contains('abierta') ? avance + '%' : '0'; };
    const alternar = () => {
      const a = c.classList.toggle('abierta');
      abiertas[donde] = a;
      c.setAttribute('aria-expanded', a ? 'true' : 'false');
      setTimeout(pintarBarra, 60);
      try { if (navigator.vibrate) navigator.vibrate(8); } catch (err) { /* sin vibración */ }
    };
    c.onclick = alternar;
    c.onkeydown = (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); alternar(); } };

    requestAnimationFrame(() => {
      contar(monto, valor, grande ? 900 : 700);
      setTimeout(pintarBarra, 120);
    });
    return c;
  };

  const pintarTablero = () => {
    const der = document.querySelector('#p-tablero .der');
    if (!der) return;
    const vieja = der.querySelector('.pl-card');
    if (!estado) { if (vieja) vieja.remove(); return; }
    const nueva = tarjeta(estado, false);
    if (vieja) vieja.replaceWith(nueva); else der.prepend(nueva);
    if (modo(estado) === 'hecho' && !yaFestejado) {
      yaFestejado = true;
      try {
        const k = 'mi-dia-plan-festejo';
        if (localStorage.getItem(k) !== estado.hoy) { localStorage.setItem(k, estado.hoy); setTimeout(() => chispas(nueva), 600); }
      } catch (err) { /* sin almacenamiento */ }
    }
  };

  // Cuando se abre el panel Cripto, se suma la tarjeta grande arriba
  const enPanel = () => {
    const izq = document.querySelector('.cr-capa .cr-izq');
    if (!izq || !estado || izq.querySelector('.pl-card')) return;
    const heroe = izq.querySelector('.cr-heroe');
    const t = tarjeta(estado, true);
    if (heroe) heroe.after(t); else izq.prepend(t);
  };
  // Panel Cripto: "Pusiste" y "Hoy vale" siguen al botón US$ / Gs
  let cripto = null;
  const nf1 = new Intl.NumberFormat('de-DE', {minimumFractionDigits: 1, maximumFractionDigits: 1});
  const enGsAhora = () => { try { return localStorage.getItem('mi-dia-cripto-gs') === '1'; } catch (err) { return false; } };
  const pintarComp = () => {
    const comp = document.querySelector('.cr-capa .cr-comp');
    if (!comp || !cripto) return;
    const t = cripto.total || {}, dol = cripto.dolar_hoy || 0;
    const bs = comp.querySelectorAll('b');
    if (bs.length < 2 || t.puesto == null || t.valor == null) return;
    const gs = enGsAhora();
    const valorGs = t.valor_gs != null ? t.valor_gs : t.valor * dol;
    bs[0].textContent = gs ? nf1.format(t.puesto * dol / 1e6) + ' M Gs' : usd(t.puesto);
    bs[1].textContent = gs ? nf1.format(valorGs / 1e6) + ' M Gs' : usd(t.valor);
  };
  document.addEventListener('click', (ev) => {
    if (ev.target.closest && ev.target.closest('.cr-capa .cr-seg, .cr-capa .cr-grande')) setTimeout(pintarComp, 0);
  });

  new MutationObserver(() => { enPanel(); pintarComp(); }).observe(document.body, {childList: true});

  const cargar = async () => {
    const [plan, cr] = await Promise.all([sb.rpc('mi_dia_plan_btc_estado'), sb.rpc('mi_dia_cripto_ultimo')]);
    if (!cr.error && cr.data && cr.data.datos) cripto = cr.data.datos;
    if (plan.error) return;
    estado = plan.data || null;
    pintarTablero();
  };
  const arrancar = async () => {
    const {data} = await sb.auth.getSession();
    if (data && data.session) cargar();
  };
  sb.auth.onAuthStateChange((ev, s) => { if (s) cargar(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) cargar(); });
  setInterval(() => { if (!document.hidden) cargar(); }, 5 * 60 * 1000);
  arrancar();
})();
