// Mi día: Plata. Aparte del modo privado de Juego: se muestra manteniendo apretado el reloj (la hora grande)
// y se oculta con el botón de la tarjeta o al cerrar la app.
// Movimientos del mes en mi_dia_plata (los carga Claude del extracto de Itaú y de lo que Lucho cuenta)
// y el último saldo conocido en mi_dia_plata_saldo. Se lee con mi_dia_plata_de.
(function () {
  const sb = window.supabase.createClient('https://xdwfnfsxnuvwwoxzwqne.supabase.co',
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inhkd2ZuZnN4bnV2d3dveHp3cW5lIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTg1NDQwMTUsImV4cCI6MjA3NDEyMDAxNX0.fBhtfAEEhd5FbfmE4aziLH-1zoHDmVPJWWZ5Lr-d4Mk',
    {auth: {persistSession: true, autoRefreshToken: false, detectSessionInUrl: false}});
  const ZONA = 'America/Asuncion';
  const hoyPY = () => new Intl.DateTimeFormat('en-CA', {timeZone: ZONA}).format(new Date());
  const fechaPY = (t) => new Intl.DateTimeFormat('en-CA', {timeZone: ZONA}).format(new Date(t));
  const CLAVE = 'midia-plata-visible';
  const visible = () => { try { return sessionStorage.getItem(CLAVE) === '1'; } catch (e) { return false; } };
  const fijar = (v) => { try { if (v) sessionStorage.setItem(CLAVE, '1'); else sessionStorage.removeItem(CLAVE); } catch (e) { /* sin storage */ } };
  const cambiar = (v) => {
    fijar(v);
    try { if (navigator.vibrate) navigator.vibrate(v ? [20, 40, 20] : 15); } catch (e) { /* sin vibración */ }
    cargar();
  };
  // Para Inicio y la familia Plata: mostrar Plata (después de pedir Face ID)
  window.miDiaPlata = {mostrar: () => cambiar(true), visible: () => visible()};
  // Mantener apretado el reloj (~0,7 s) muestra u oculta Plata
  const montarGesto = () => {
    const reloj = document.querySelector('#p-tablero .anillo');
    if (!reloj || reloj.dataset.plataListo) return;
    reloj.dataset.plataListo = '1';
    reloj.style.userSelect = 'none';
    reloj.style.webkitUserSelect = 'none';
    reloj.style.webkitTouchCallout = 'none';
    let t = null, listo = false;
    const cortar = () => { if (t) { clearTimeout(t); t = null; } listo = false; };
    reloj.addEventListener('pointerdown', () => { cortar(); t = setTimeout(() => { t = null; listo = true; try { if (navigator.vibrate) navigator.vibrate(12); } catch (e) { /* nada */ } }, 700); });
    // Se dispara al soltar (un toque real): así el iPhone deja pedir Face ID
    reloj.addEventListener('pointerup', async () => {
      const ok = listo; cortar();
      if (!ok) return;
      if (!visible() && window.miDiaFaceId && !(await window.miDiaFaceId.pedir())) return;
      cambiar(!visible());
    });
    ['pointerleave', 'pointercancel'].forEach((ev) => reloj.addEventListener(ev, cortar));
    reloj.addEventListener('contextmenu', (ev) => ev.preventDefault());
  };
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const gs = (v) => Math.round(Number(v) || 0).toLocaleString('es-PY');
  const fechaTxt = (f) => Number(String(f).slice(8, 10)) + '/' + Number(String(f).slice(5, 7));
  const MESES = ['ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO', 'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'];
  // Lo que cobra todos los meses (fechas que dijo Lucho). Sin monto: se muestra como recordatorio.
  const COBROS = [{dia: 24, que: 'Alquiler Santorini', cat: 'alquiler'}, {dia: 30, que: 'Sueldo', cat: 'sueldo'}];
  // Cambio aproximado para mostrar los dólares en guaraníes (el de la última compra de BTC, dic 2026)
  const CAMBIO_FIJO = 6410;
  const cambio = () => (datos && datos.cripto && Number(datos.cripto.dolar)) || CAMBIO_FIJO;
  const usd = (v) => Number(v).toLocaleString('es-PY', {minimumFractionDigits: 2, maximumFractionDigits: 2});
  const ESTADO = {pendiente: 'Por pagar', estimado: 'Estimado', pensando: 'Pensando'};

  let datos = null;

  const estilo = () => {
    if (document.getElementById('pt-estilo')) return;
    const s = document.createElement('style');
    s.id = 'pt-estilo';
    s.textContent =
      '.pt-card{--pl:#d9ee9a;position:relative;display:flex;flex-direction:column;gap:8px;padding:14px 16px 14px 18px;border:1px solid rgba(217,238,154,.5);background:linear-gradient(160deg,rgba(217,238,154,.12),rgba(124,92,255,.05));color:var(--fg,#e9e6ff);cursor:pointer;clip-path:polygon(0 0,calc(100% - 12px) 0,100% 12px,100% 100%,12px 100%,0 calc(100% - 12px));touch-action:manipulation;-webkit-tap-highlight-color:transparent;transition:transform .12s}' +
      '.pt-card:active{transform:scale(.985)}' +
      '.pt-card::before{content:"";position:absolute;left:0;top:0;width:3px;height:100%;background:var(--pl);box-shadow:0 0 12px var(--pl)}' +
      '.pt-cab{display:flex;justify-content:space-between;gap:10px;font-family:var(--mono,monospace);font-size:11px;letter-spacing:.18em;color:var(--pl);font-weight:700}' +
      '.pt-ocultar{background:none;border:1px solid rgba(255,255,255,.2);border-radius:999px;color:var(--mut,#8f8aa8);font-family:var(--mono,monospace);font-size:10px;letter-spacing:.08em;padding:3px 9px;cursor:pointer;touch-action:manipulation}' +
      '.pt-et{display:block;font-family:var(--mono,monospace);font-size:10px;letter-spacing:.16em;color:var(--mut,#8f8aa8)}' +
      '.pt-num{font-family:var(--mono,monospace);font-size:26px;font-weight:700;color:var(--pl);text-shadow:0 0 14px var(--pl);line-height:1.1}' +
      '.pt-num small{font-size:12px;color:var(--mut,#8f8aa8);text-shadow:none;font-weight:400;margin-left:4px}' +
      '.pt-filas{display:flex;flex-direction:column;gap:3px;font-family:var(--mono,monospace);font-size:12px}' +
      '.pt-filas div{display:flex;justify-content:space-between;gap:10px}.pt-filas span:first-child{color:var(--mut,#8f8aa8)}' +
      '.pt-filas b.mas{color:#2de2c4}.pt-filas b.menos{color:#ffb547}' +
      '.pt-pie{font-family:var(--mono,monospace);font-size:10px;color:var(--pl);opacity:.8;letter-spacing:.08em}' +
      '.pt-mov{display:grid;grid-template-columns:42px 1fr auto;gap:8px;align-items:baseline;padding:8px 0;border-top:1px dashed var(--line2,rgba(255,255,255,.12));font-size:13px}' +
      '.pt-mov>span:first-child{font-family:var(--mono,monospace);font-size:11px;color:var(--mut,#8f8aa8)}' +
      '.pt-mov small{display:block;font-size:11px;color:var(--mut,#8f8aa8)}' +
      '.pt-mov b{font-family:var(--mono,monospace);white-space:nowrap}.pt-mov b.ingreso{color:#2de2c4}.pt-mov b.gasto{color:var(--fg,#e9e6ff)}' +
      '.pt-tag{display:inline-block;margin-left:6px;font-family:var(--mono,monospace);font-size:9.5px;padding:1px 6px;border:1px solid rgba(255,181,71,.5);color:#ffb547;border-radius:3px;vertical-align:1px}' +
      '.pt-cat{display:grid;grid-template-columns:92px 1fr 96px;gap:8px;align-items:center;font-family:var(--mono,monospace);font-size:11.5px}' +
      '.pt-cat span:first-child{color:var(--mut,#8f8aa8);text-transform:capitalize}.pt-cat span:last-child{text-align:right}' +
      '.pt-chico .pa-dato b{font-size:17px}' +
      '.pt-total{font-family:var(--mono,monospace);color:#ffb547;font-size:15px}' +
      '.pt-inv{display:flex;flex-direction:column;gap:4px;padding:8px 0;border-top:1px dashed var(--line2,rgba(255,255,255,.12))}' +
      '.pt-inv-cab{display:flex;justify-content:space-between;gap:8px;font-size:13.5px}.pt-inv-cab b{font-family:var(--mono,monospace);font-weight:600}' +
      '.pt-inv small{font-family:var(--mono,monospace);font-size:10.5px;color:var(--mut,#8f8aa8)}' +
      '.pt-plegable summary{display:flex;justify-content:space-between;align-items:center;gap:10px;cursor:pointer;list-style:none}.pt-plegable summary::-webkit-details-marker{display:none}' +
      '.pt-total-grande{font-family:var(--mono,monospace);font-size:26px;font-weight:700;color:#d9ee9a;line-height:1.15}.pt-total-grande small{font-size:12px;color:var(--mut,#8f8aa8);font-weight:400;margin-left:6px}' +
      '.pt-flecha{font-family:var(--mono,monospace);font-size:10.5px;letter-spacing:.1em;color:var(--mut,#8f8aa8);white-space:nowrap}.pt-plegable[open] .pt-flecha{visibility:hidden}' +
      '.pt-plegado{display:flex;flex-direction:column;gap:10px;margin-top:10px}' +
      '.pt-link{cursor:pointer;touch-action:manipulation}.pt-link:active{opacity:.7}' +
      '.pt-chip{margin-left:auto;display:flex;flex-direction:column;align-items:flex-end;gap:2px;padding:8px 14px;border:1px solid rgba(217,238,154,.55);background:linear-gradient(160deg,rgba(217,238,154,.14),rgba(255,255,255,.03));color:inherit;cursor:pointer;touch-action:manipulation;clip-path:polygon(0 0,calc(100% - 10px) 0,100% 10px,100% 100%,10px 100%,0 calc(100% - 10px))}' +
      '.pt-chip small{font-family:var(--mono,monospace);font-size:10.5px;letter-spacing:.18em;color:#d9ee9a}' +
      '.pt-chip b{font-family:var(--mono,monospace);font-size:20px;font-weight:700;color:#eef8c9;line-height:1.1;white-space:nowrap}' +
      '.pt-chip em{font-style:normal;font-family:var(--mono,monospace);font-size:10.5px;color:var(--mut,#8f8aa8)}' +
      '.cr-cab .pt-chip + .bp-chip{margin-left:10px}' +
      '@media (max-width:640px){.cr-cab:has(.pt-chip){flex-wrap:wrap;row-gap:10px}.cr-cab:has(.pt-chip) .cr-cab-tx{flex:1}.pt-chip,.cr-cab:has(.pt-chip) .bp-chip{flex:1 1 40%;margin-left:0!important;align-items:flex-start;padding:6px 10px}.pt-chip b,.cr-cab:has(.pt-chip) .bp-chip b{font-size:15px}.pt-chip em,.cr-cab:has(.pt-chip) .bp-chip em{display:none}.pt-chip small,.cr-cab:has(.pt-chip) .bp-chip small{font-size:9px;letter-spacing:.12em}}' +
      '.pt-zona-mes{display:flex;flex-direction:column;gap:14px;transition:opacity .2s}' +
      '.pt-nav{display:flex;align-items:center;justify-content:space-between;gap:10px}.pt-nav button{width:40px;height:36px;background:rgba(217,238,154,.08);border:1px solid rgba(217,238,154,.45);color:#d9ee9a;font-size:20px;cursor:pointer;touch-action:manipulation}.pt-nav button:disabled{opacity:.25;cursor:default}' +
      '.pt-bar b{background:#d9ee9a}' +
      '.pt-bar{height:7px;border-radius:4px;background:rgba(255,255,255,.07);overflow:hidden}.pt-bar b{display:block;height:100%;width:0;background:#d9ee9a;border-radius:4px;transition:width 1s cubic-bezier(.2,.9,.3,1)}';
    document.head.append(s);
  };

  // Cálculos del mes
  const calcular = () => {
    const movs = Array.isArray(datos.movimientos) ? datos.movimientos : [];
    const cuenta = movs.filter((m) => m.medio === 'cuenta');
    const hechos = cuenta.filter((m) => m.estado === 'hecho');
    const signo = (m) => (m.tipo === 'ingreso' ? 1 : -1) * Number(m.monto);
    const s = datos.saldo;
    let saldo = null, desde = null;
    if (s) {
      desde = fechaPY(s.al);
      // lo que pasó por la cuenta después del día del saldo
      saldo = Number(s.monto) + hechos.filter((m) => m.fecha > desde).reduce((a, m) => a + signo(m), 0);
    }
    const pend = cuenta.filter((m) => m.tipo === 'gasto' && m.estado !== 'hecho');
    const falta = pend.filter((m) => m.estado !== 'pensando').reduce((a, m) => a + Number(m.monto), 0);
    const pensando = pend.filter((m) => m.estado === 'pensando').reduce((a, m) => a + Number(m.monto), 0);
    const entro = hechos.filter((m) => m.tipo === 'ingreso').reduce((a, m) => a + Number(m.monto), 0);
    const salio = hechos.filter((m) => m.tipo === 'gasto').reduce((a, m) => a + Number(m.monto), 0);
    const fuera = movs.filter((m) => m.medio !== 'cuenta' && m.tipo === 'gasto' && m.estado === 'hecho').reduce((a, m) => a + Number(m.monto), 0);
    // cobros del mes que todavía no aparecen
    const hoy = hoyPY();
    const mes = String(datos.mes).slice(0, 7);
    const porCobrar = COBROS.filter((c) => !movs.some((m) => m.tipo === 'ingreso' && m.categoria === c.cat && m.estado === 'hecho' && String(m.fecha).slice(0, 7) === mes))
      .map((c) => ({...c, fecha: mes + '-' + String(c.dia).padStart(2, '0')})).filter((c) => c.fecha >= hoy.slice(0, 7) + '-01');
    const prox = (Array.isArray(datos.proximos) ? datos.proximos : []).filter((m) => m.tipo === 'gasto' && m.estado !== 'pensando');
    const kProx = prox.reduce((a, m) => a + Number(m.monto), 0);
    const faltaTot = falta + kProx;
    return {movs, prox, kProx, saldo, desde, pend, falta: faltaTot, faltaMes: falta, pensando, libre: saldo === null ? null : saldo - faltaTot, entro, salio, fuera, porCobrar};
  };

  // Patrimonio: disponible (caja + dólares − deuda de la tarjeta) e inversiones (CDA + cripto)
  const patrimonio = (c) => {
    const caja = c.saldo;
    const usdGs = datos.saldo_usd ? Number(datos.saldo_usd.monto) * cambio() : null;
    const deuda = datos.tarjeta ? Number(datos.tarjeta.monto) : null;
    const cda = datos.cda ? Number(datos.cda.monto) : null;
    const cripto = datos.cripto && datos.cripto.valor_gs != null ? Number(datos.cripto.valor_gs) : null;
    const disponible = (caja || 0) + (usdGs || 0) - (deuda || 0);
    const inversiones = (cda || 0) + (cripto || 0);
    return {caja, usdGs, deuda, cda, cripto, disponible, inversiones, total: disponible + inversiones};
  };

  const pintar = () => {
    const der = document.querySelector('#p-tablero .der');
    const vieja = document.getElementById('pt-card');
    if (!visible() || !der || !datos) { if (vieja) vieja.remove(); return; }
    estilo();
    const c = calcular();
    const card = el('section', 'pt-card');
    card.id = 'pt-card';
    card.setAttribute('role', 'button');
    card.tabIndex = 0;
    const mesN = Number(String(datos.mes).slice(5, 7)) - 1;
    const cab = el('div', 'pt-cab');
    const ocultar = el('button', 'pt-ocultar', '🔒 OCULTAR');
    ocultar.type = 'button';
    ocultar.onclick = (ev) => { ev.stopPropagation(); cambiar(false); };
    cab.append(el('span', null, 'PLATA · ' + MESES[mesN]), ocultar);
    card.append(cab);
    const top = el('div');
    top.append(el('span', 'pt-et', 'TE QUEDA LIBRE'));
    const n = el('div', 'pt-num', c.libre === null ? '—' : gs(c.libre));
    n.append(el('small', null, 'Gs'));
    top.append(n);
    card.append(top);
    const filas = el('div', 'pt-filas');
    const fila = (a, b, cls) => { const f = el('div'); f.append(el('span', null, a), el('b', cls || null, b)); filas.append(f); };
    if (c.saldo !== null) fila('Saldo estimado hoy', gs(c.saldo));
    if (c.falta) fila('Falta pagar', '−' + gs(c.falta), 'menos');
    c.prox.forEach((m) => fila('· incluye ' + (m.categoria === 'tarjeta' ? 'tarjeta' : m.concepto.toLowerCase()) + ' ' + fechaTxt(m.fecha), gs(m.monto)));
    if (c.pensando) fila('En duda', gs(c.pensando));
    const pt = patrimonio(c);
    fila('Disponible (− tarjeta)', '≈ ' + gs(pt.disponible));
    fila('Inversiones', '≈ ' + gs(pt.inversiones), 'mas');
    fila('Total', '≈ ' + gs(pt.total));
    c.porCobrar.forEach((x) => fila('Por cobrar ' + fechaTxt(x.fecha), x.que, 'mas'));
    card.append(filas);
    card.append(el('span', 'pt-pie', 'TOCÁ PARA VER LOS MOVIMIENTOS →'));
    card.onclick = abrir;
    card.onkeydown = (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); abrir(); } };
    if (vieja) vieja.replaceWith(card); else der.prepend(card);
  };

  const dato = (etq, valor, color, extra) => {
    const d = el('div', 'pa-dato');
    if (color) d.style.setProperty('--c', color);
    const b = el('b', null, valor);
    b.append(el('small', null, 'Gs'));
    d.append(el('span', null, etq), b);
    if (extra) d.append(el('i', null, extra));
    return d;
  };
  const movFila = (m) => {
    const f = el('div', 'pt-mov');
    const tx = el('span', null, m.concepto);
    if (m.estado !== 'hecho') tx.append(el('span', 'pt-tag', m.categoria === 'tarjeta' ? 'Vence ' + fechaTxt(m.fecha) : (ESTADO[m.estado] || m.estado)));
    if (m.medio === 'otro' || m.medio === 'tarjeta') tx.append(el('span', 'pt-tag', m.medio === 'tarjeta' ? 'Tarjeta' : 'Fuera de la cuenta'));
    if (m.nota) tx.append(el('small', null, m.nota));
    f.append(el('span', null, fechaTxt(m.fecha)), tx, el('b', m.tipo, (m.tipo === 'ingreso' ? '+' : '−') + gs(m.monto)));
    return f;
  };

  // Un mes: lo que entró y salió, separado por cuenta, tarjeta y fuera de la cuenta
  function pintarMes(zona, zonaMovs, dm, mover) {
    const movs = (Array.isArray(dm.movimientos) ? dm.movimientos : []).filter((m) => m.estado === 'hecho');
    const suma = (f) => movs.filter(f).reduce((a, m) => a + Number(m.monto), 0);
    const entro = suma((m) => m.medio === 'cuenta' && m.tipo === 'ingreso');
    const pagoTarjeta = suma((m) => m.medio === 'cuenta' && m.tipo === 'gasto' && m.categoria === 'tarjeta');
    const gastoCuenta = suma((m) => m.medio === 'cuenta' && m.tipo === 'gasto' && m.categoria !== 'tarjeta');
    const gastoTarjeta = suma((m) => m.medio === 'tarjeta' && m.tipo === 'gasto');
    const gastoOtro = suma((m) => m.medio !== 'cuenta' && m.medio !== 'tarjeta' && m.tipo === 'gasto');
    const gastado = gastoCuenta + gastoTarjeta + gastoOtro;
    const mesN = Number(String(dm.mes).slice(5, 7)) - 1;
    const anio = String(dm.mes).slice(0, 4);
    const esActual = String(dm.mes).slice(0, 7) === hoyPY().slice(0, 7);

    const b = el('section', 'pa-bloque');
    const nav = el('div', 'pt-nav');
    const ant = el('button', null, '‹'); ant.type = 'button'; ant.setAttribute('aria-label', 'Mes anterior'); ant.onclick = () => mover(-1);
    const sig = el('button', null, '›'); sig.type = 'button'; sig.setAttribute('aria-label', 'Mes siguiente'); sig.onclick = () => mover(1); sig.disabled = esActual;
    nav.append(ant, el('span', 'pa-lbl', MESES[mesN] + ' ' + anio), sig);
    b.append(nav);

    const g1 = el('div', 'pa-grilla pt-chico');
    g1.append(dato('GASTASTE EN TOTAL', gs(gastado), '#e9e6ff', 'cuenta + tarjeta + fuera de la cuenta'), dato('ENTRÓ', gs(entro), '#d9ee9a', 'a la caja de ahorro'));
    b.append(g1);
    b.append(el('span', 'pa-lbl', 'DE DÓNDE SALIÓ'));
    const g2 = el('div', 'pa-grilla pt-chico');
    g2.append(dato('CUENTA', gs(gastoCuenta), '#e9e6ff', 'débitos y transferencias'), dato('TARJETA', gs(gastoTarjeta), '#e9e6ff', gastoTarjeta ? 'consumos del mes' : 'sin cargar todavía'));
    if (gastoOtro) g2.append(dato('FUERA DE LA CUENTA', gs(gastoOtro), '#e9e6ff', 'no sale en el extracto'));
    if (pagoTarjeta) g2.append(dato('PAGO DE LA TARJETA', gs(pagoTarjeta), '#8f8aa8', 'consumos de meses anteriores; no se suma al total'));
    b.append(g2);

    const cats = {};
    movs.filter((m) => m.tipo === 'gasto' && m.categoria !== 'tarjeta').forEach((m) => { const k = m.categoria || 'otros'; cats[k] = (cats[k] || 0) + Number(m.monto); });
    const lista = Object.entries(cats).sort((x, y) => y[1] - x[1]);
    if (lista.length) {
      b.append(el('span', 'pa-lbl', 'EN QUÉ SE FUE'));
      const max = lista[0][1];
      const anim = [];
      lista.forEach(([k, v]) => {
        const f = el('div', 'pt-cat');
        const bar = el('div', 'pt-bar'); const bb = el('b'); bar.append(bb); anim.push([bb, 100 * v / max]);
        f.append(el('span', null, k), bar, el('span', null, gs(v)));
        b.append(f);
      });
      requestAnimationFrame(() => requestAnimationFrame(() => anim.forEach(([x, w]) => { x.style.width = w + '%'; })));
    }
    if (!gastoTarjeta && esActual) b.append(el('p', 'pa-nota', 'Los consumos de la tarjeta de este mes se cargan cuando le pases el resumen a Claude.'));

    const bm = el('section', 'pa-bloque');
    const top = el('div', 'pa-top');
    let filtro = 'todo';
    const listaMov = el('div');
    const pintarLista = () => {
      const ver = movs.filter((m) => filtro === 'todo' || (filtro === 'otro' ? m.medio !== 'cuenta' && m.medio !== 'tarjeta' : m.medio === filtro)).slice().reverse();
      listaMov.replaceChildren(...(ver.length ? ver.map(movFila) : [el('p', 'pa-nota', 'No hay movimientos.')]));
    };
    const seg = el('div', 'cr-seg');
    [['todo', 'TODO'], ['cuenta', 'CUENTA'], ['tarjeta', 'TARJETA']].forEach(([k, t]) => {
      const x = el('button', k === filtro ? 'on' : null, t); x.type = 'button';
      x.onclick = () => { filtro = k; seg.querySelectorAll('button').forEach((y) => y.classList.toggle('on', y === x)); pintarLista(); };
      seg.append(x);
    });
    top.append(el('span', 'pa-lbl', 'MOVIMIENTOS'), seg);
    bm.append(top, listaMov);
    pintarLista();
    bm.append(el('p', 'pa-nota', 'Para sumar algo, contale a Claude ("pagué 300 mil de kickboxing") o pasale el extracto.'));
    zona.replaceChildren(b);
    zonaMovs.replaceChildren(bm);
  }

  function abrir() {
    if (!datos || !window.miDiaPantalla) return;
    const c = calcular();
    const mesN = Number(String(datos.mes).slice(5, 7)) - 1;
    const p = window.miDiaPantalla({titulo: 'PLATA', sub: 'Al ' + fechaTxt(hoyPY()), color: '#d9ee9a'});
    {
      const pt0 = patrimonio(c);
      const chip = el('button', 'pt-chip');
      chip.type = 'button';
      const t = el('small', null, 'TOTAL');
      chip.append(t, el('b', null, 'Gs ' + gs(pt0.total)), el('em', null, 'invertido ' + (pt0.total ? Math.round(100 * pt0.inversiones / pt0.total) : 0) + '% · tocá para ver'));
      chip.onclick = () => { const d = p.cuerpo.querySelector('.pt-plegable'); if (d) { d.open = true; d.scrollIntoView({behavior: 'smooth', block: 'start'}); } };
      p.cab.style.display = 'flex'; p.cab.style.alignItems = 'center';
      p.cab.append(chip);
    }

    // ---- Por mes: se puede ir para atrás y adelante ----
    const zonaMes = el('div', 'pt-zona-mes');
    p.cuerpo.append(zonaMes);
    const zonaMovs = el('div', 'pt-zona-mes');
    let mesVista = String(datos.mes).slice(0, 10);
    const moverMes = async (delta) => {
      const d = new Date(mesVista + 'T12:00:00Z');
      d.setUTCMonth(d.getUTCMonth() + delta, 1);
      const nuevo = d.toISOString().slice(0, 10);
      if (nuevo.slice(0, 7) > hoyPY().slice(0, 7)) return;
      zonaMes.style.opacity = '.5';
      const {data, error} = await sb.rpc('mi_dia_plata_de', {p_mes: nuevo});
      zonaMes.style.opacity = '';
      if (error || !data) return;
      mesVista = nuevo;
      pintarMes(zonaMes, zonaMovs, data, moverMes);
    };
    pintarMes(zonaMes, zonaMovs, datos, moverMes);

    const b1 = el('section', 'pa-bloque');
    b1.append(el('span', 'pa-lbl', 'TE QUEDA LIBRE'));
    const g = el('div', 'pa-grande', c.libre === null ? '—' : gs(c.libre));
    g.append(el('small', null, 'Gs'));
    b1.append(g);
    const notas = [];
    if (c.saldo !== null) notas.push('Saldo estimado hoy ' + gs(c.saldo) + ' (partiendo de lo que tenías el ' + fechaTxt(c.desde) + ' más lo que entró y salió después)');
    if (c.falta) notas.push('menos ' + gs(c.falta) + ' que falta pagar' + (c.kProx ? ' (incluye la tarjeta)' : ''));
    b1.append(el('p', 'pa-nota', notas.join(', ') + '.'));
    if (c.pensando) b1.append(el('p', 'pa-nota', 'Si hacés lo que está en duda (' + c.pend.filter((m) => m.estado === 'pensando').map((m) => m.concepto).join(', ') + '), son ' + gs(c.pensando) + ' menos.'));
    if (c.porCobrar.length) b1.append(el('p', 'pa-nota', 'Todavía por cobrar: ' + c.porCobrar.map((x) => x.que + ' (' + fechaTxt(x.fecha) + ')').join(', ') + '.'));
    p.cuerpo.append(b1);

    const aPagar = c.pend.filter((m) => m.estado !== 'pensando').concat(c.prox);
    const enDuda = c.pend.filter((m) => m.estado === 'pensando');
    if (aPagar.length || enDuda.length) {
      const b3 = el('section', 'pa-bloque');
      const top = el('div', 'pa-top');
      top.append(el('span', 'pa-lbl', 'FALTA PAGAR'), el('b', 'pt-total', '−' + gs(c.falta)));
      b3.append(top);
      aPagar.forEach((m) => b3.append(movFila(m)));
      if (enDuda.length) {
        b3.append(el('span', 'pa-lbl', 'EN DUDA · ' + gs(c.pensando)));
        enDuda.forEach((m) => b3.append(movFila(m)));
      }
      p.cuerpo.append(b3);
    }


    const pt = patrimonio(c);
    const caja = el('details', 'pa-bloque pt-plegable');
    const sm = el('summary');
    const smTx = el('div');
    smTx.append(el('span', 'pa-lbl', 'TODO LO QUE TENÉS'));
    const g2 = el('div', 'pt-total-grande', gs(pt.total));
    g2.append(el('small', null, 'Gs aprox.'));
    smTx.append(g2);
    sm.append(smTx, el('span', 'pt-flecha', 'VER ▾'));
    caja.append(sm);
    const bt = el('div', 'pt-plegado');
    caja.append(bt);
    const gd = el('div', 'pa-grilla pt-chico');
    gd.append(dato('DISPONIBLE', gs(pt.disponible), '#d9ee9a', 'efectivo menos lo que debés de la tarjeta'), dato('INVERSIONES', gs(pt.inversiones), '#d9ee9a', 'CDA y cripto'));
    bt.append(gd);
    bt.append(el('span', 'pa-lbl', 'DISPONIBLE'));
    const g3 = el('div', 'pa-grilla pt-chico');
    if (pt.caja !== null) g3.append(dato('CAJA DE AHORRO', gs(pt.caja), '#e9e6ff', 'estimado hoy'));
    if (datos.saldo_usd) {
      const d = dato('CUENTA EN DÓLARES', usd(datos.saldo_usd.monto), '#e9e6ff', '≈ ' + gs(pt.usdGs) + ' Gs a ' + gs(cambio()));
      d.querySelector('b small').textContent = 'US$';
      g3.append(d);
    }
    if (pt.deuda !== null) g3.append(dato('TARJETA (DEUDA)', '−' + gs(pt.deuda), '#e9e6ff', datos.tarjeta.nota || null));
    bt.append(g3);
    bt.append(el('span', 'pa-lbl', 'INVERSIONES · ' + gs(pt.inversiones)));
    const partes = [];
    if (pt.cda !== null) partes.push({n: 'CDA', v: pt.cda, c: 1, d: 'renta fija' + (datos.cda.nota ? ' · ' + datos.cda.nota.replace(/^CDA,?\s*/i, '') : '')});
    if (pt.cripto !== null) {
      const ms = Array.isArray(datos.cripto.monedas) ? datos.cripto.monedas : [];
      const k = cambio();
      const btc = ms.find((m) => m.moneda === 'BTC');
      const usdB = ms.find((m) => m.moneda === 'USD');
      const otras = ms.filter((m) => m !== btc && m !== usdB);
      if (btc) partes.push({n: 'Bitcoin', cripto: true, v: Number(btc.valor) * k, c: .75, d: usd(btc.valor) + ' US$' + (btc.resultado != null ? ' · ' + (btc.resultado < 0 ? '−' : '+') + usd(Math.abs(btc.resultado)) + ' US$ vs. lo que pusiste' : '')});
      const vOtras = otras.reduce((a, m) => a + Number(m.valor || 0), 0);
      if (vOtras) partes.push({n: 'Otras cripto', cripto: true, v: vOtras * k, c: .5, d: otras.map((m) => m.moneda).join(', ') + ' · ' + usd(vOtras) + ' US$'});
      if (usdB) partes.push({n: 'US$ en Binance', cripto: true, v: Number(usdB.valor) * k, c: .35, d: usd(usdB.valor) + ' US$ sin invertir'});
      if (!ms.length) partes.push({n: 'Cripto', cripto: true, v: pt.cripto, c: .75, d: usd(datos.cripto.valor) + ' US$'});
    }
    const anim = [];
    // Tocar algo de cripto abre la pantalla de BTC (la de la insignia de arriba)
    const irACripto = () => {
      const badge = document.querySelector('.cr-badge');
      if (!badge) return;
      p.cerrar();
      setTimeout(() => badge.click(), 260);
    };
    partes.forEach((x) => {
      const f = el('div', 'pt-inv' + (x.cripto ? ' pt-link' : ''));
      if (x.cripto) { f.setAttribute('role', 'button'); f.tabIndex = 0; f.onclick = irACripto; f.onkeydown = (ev) => { if (ev.key === 'Enter') irACripto(); }; }
      const cab = el('div', 'pt-inv-cab');
      const pct = pt.inversiones ? Math.round(100 * x.v / pt.inversiones) : 0;
      cab.append(el('span', null, x.n + (x.cripto ? ' ›' : '')), el('b', null, gs(x.v) + ' · ' + pct + '%'));
      const bar = el('div', 'pt-bar'); const b = el('b'); b.style.opacity = x.c; bar.append(b); anim.push([b, pct]);
      f.append(cab, bar, el('small', null, x.d));
      bt.append(f);
    });
    requestAnimationFrame(() => requestAnimationFrame(() => anim.forEach(([b, w]) => { b.style.width = w + '%'; })));
    if (datos.cripto && datos.cripto.resultado != null) {
      const r = Number(datos.cripto.resultado);
      bt.append(el('p', 'pa-nota', 'Cripto en total: pusiste ' + usd(datos.cripto.costo) + ' US$ y hoy vale ' + usd(datos.cripto.valor) + ' US$ (' + (r < 0 ? '−' : '+') + usd(Math.abs(r)) + ' US$, ' + String(datos.cripto.pct).replace('.', ',') + '%). Al ' + fechaTxt(datos.cripto.fecha) + '.'));
    }
    if (pt.inversiones && pt.total) bt.append(el('p', 'pa-nota', Math.round(100 * pt.inversiones / pt.total) + '% de lo que tenés está invertido. Dólares al cambio de ' + gs(cambio()) + '.'));
    p.cuerpo.append(caja);

    p.cuerpo.append(zonaMovs);
  }


  const cargar = async () => {
    if (!visible()) { datos = null; pintar(); return; }
    const {data, error} = await sb.rpc('mi_dia_plata_de', {p_mes: window.miDiaFecha || hoyPY()});
    if (error || !data) return;
    datos = data;
    pintar();
  };

  document.addEventListener('mi-dia-fecha', () => cargar());
  sb.auth.onAuthStateChange((ev, s) => { if (s) setTimeout(cargar, 600); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) cargar(); });
  document.addEventListener('click', (ev) => { if (ev.target && ev.target.id === 'recargar') setTimeout(cargar, 300); });
  setInterval(() => { if (!document.hidden) cargar(); }, 5 * 60 * 1000);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', montarGesto); else montarGesto();
  setTimeout(montarGesto, 1500);
  sb.auth.getSession().then(({data}) => { montarGesto(); if (data && data.session) cargar(); });
})();
