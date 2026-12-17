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
  // Mantener apretado el reloj (~0,7 s) muestra u oculta Plata
  const montarGesto = () => {
    const reloj = document.querySelector('#p-tablero .anillo');
    if (!reloj || reloj.dataset.plataListo) return;
    reloj.dataset.plataListo = '1';
    reloj.style.userSelect = 'none';
    reloj.style.webkitUserSelect = 'none';
    reloj.style.webkitTouchCallout = 'none';
    let t = null;
    const cortar = () => { if (t) { clearTimeout(t); t = null; } };
    reloj.addEventListener('pointerdown', () => { cortar(); t = setTimeout(() => { t = null; cambiar(!visible()); }, 700); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => reloj.addEventListener(ev, cortar));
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
      '.pt-card{--pl:#b9d157;position:relative;display:flex;flex-direction:column;gap:8px;padding:14px 16px 14px 18px;border:1px solid rgba(185,209,87,.5);background:linear-gradient(160deg,rgba(185,209,87,.12),rgba(124,92,255,.05));color:var(--fg,#e9e6ff);cursor:pointer;clip-path:polygon(0 0,calc(100% - 12px) 0,100% 12px,100% 100%,12px 100%,0 calc(100% - 12px));touch-action:manipulation;-webkit-tap-highlight-color:transparent;transition:transform .12s}' +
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
      '.pt-bar{height:7px;border-radius:4px;background:rgba(255,255,255,.07);overflow:hidden}.pt-bar b{display:block;height:100%;width:0;background:#b9d157;border-radius:4px;transition:width 1s cubic-bezier(.2,.9,.3,1)}';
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

  function abrir() {
    if (!datos || !window.miDiaPantalla) return;
    const c = calcular();
    const mesN = Number(String(datos.mes).slice(5, 7)) - 1;
    const p = window.miDiaPantalla({titulo: 'PLATA', sub: MESES[mesN] + ' · caja de ahorro Itaú', color: '#b9d157'});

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

    const pt = patrimonio(c);
    const bt = el('section', 'pa-bloque');
    bt.append(el('span', 'pa-lbl', 'TODO LO QUE TENÉS'));
    const g2 = el('div', 'pa-grande', gs(pt.total));
    g2.style.fontSize = 'clamp(28px, 9vw, 44px)';
    g2.append(el('small', null, 'Gs aprox.'));
    bt.append(g2);
    const gd = el('div', 'pa-grilla pt-chico');
    gd.append(dato('DISPONIBLE', gs(pt.disponible), '#b9d157', 'efectivo menos lo que debés de la tarjeta'), dato('INVERSIONES', gs(pt.inversiones), '#9d8bff', 'CDA y cripto'));
    bt.append(gd);
    bt.append(el('span', 'pa-lbl', 'DISPONIBLE'));
    const g3 = el('div', 'pa-grilla pt-chico');
    if (pt.caja !== null) g3.append(dato('CAJA DE AHORRO', gs(pt.caja), '#b9d157', 'estimado hoy'));
    if (datos.saldo_usd) {
      const d = dato('CUENTA EN DÓLARES', usd(datos.saldo_usd.monto), '#2de2c4', '≈ ' + gs(pt.usdGs) + ' Gs a ' + gs(cambio()));
      d.querySelector('b small').textContent = 'US$';
      g3.append(d);
    }
    if (pt.deuda !== null) g3.append(dato('TARJETA (DEUDA)', '−' + gs(pt.deuda), '#ffb547', datos.tarjeta.nota || null));
    bt.append(g3);
    bt.append(el('span', 'pa-lbl', 'INVERSIONES · ' + gs(pt.inversiones)));
    const partes = [];
    if (pt.cda !== null) partes.push({n: 'CDA', v: pt.cda, c: '#9d8bff', d: 'renta fija' + (datos.cda.nota ? ' · ' + datos.cda.nota.replace(/^CDA,?\s*/i, '') : '')});
    if (pt.cripto !== null) {
      const ms = Array.isArray(datos.cripto.monedas) ? datos.cripto.monedas : [];
      const k = cambio();
      const btc = ms.find((m) => m.moneda === 'BTC');
      const usdB = ms.find((m) => m.moneda === 'USD');
      const otras = ms.filter((m) => m !== btc && m !== usdB);
      if (btc) partes.push({n: 'Bitcoin', v: Number(btc.valor) * k, c: '#ffb547', d: usd(btc.valor) + ' US$' + (btc.resultado != null ? ' · ' + (btc.resultado < 0 ? '−' : '+') + usd(Math.abs(btc.resultado)) + ' US$ vs. lo que pusiste' : '')});
      const vOtras = otras.reduce((a, m) => a + Number(m.valor || 0), 0);
      if (vOtras) partes.push({n: 'Otras cripto', v: vOtras * k, c: '#ff4fd8', d: otras.map((m) => m.moneda).join(', ') + ' · ' + usd(vOtras) + ' US$'});
      if (usdB) partes.push({n: 'US$ en Binance', v: Number(usdB.valor) * k, c: '#2de2c4', d: usd(usdB.valor) + ' US$ sin invertir'});
      if (!ms.length) partes.push({n: 'Cripto', v: pt.cripto, c: '#ffb547', d: usd(datos.cripto.valor) + ' US$'});
    }
    const anim = [];
    partes.forEach((x) => {
      const f = el('div', 'pt-inv');
      const cab = el('div', 'pt-inv-cab');
      const pct = pt.inversiones ? Math.round(100 * x.v / pt.inversiones) : 0;
      cab.append(el('span', null, x.n), el('b', null, gs(x.v) + ' · ' + pct + '%'));
      const bar = el('div', 'pt-bar'); const b = el('b'); b.style.background = x.c; bar.append(b); anim.push([b, pct]);
      f.append(cab, bar, el('small', null, x.d));
      bt.append(f);
    });
    requestAnimationFrame(() => requestAnimationFrame(() => anim.forEach(([b, w]) => { b.style.width = w + '%'; })));
    if (datos.cripto && datos.cripto.resultado != null) {
      const r = Number(datos.cripto.resultado);
      bt.append(el('p', 'pa-nota', 'Cripto en total: pusiste ' + usd(datos.cripto.costo) + ' US$ y hoy vale ' + usd(datos.cripto.valor) + ' US$ (' + (r < 0 ? '−' : '+') + usd(Math.abs(r)) + ' US$, ' + String(datos.cripto.pct).replace('.', ',') + '%). Al ' + fechaTxt(datos.cripto.fecha) + '.'));
    }
    if (pt.inversiones && pt.total) bt.append(el('p', 'pa-nota', Math.round(100 * pt.inversiones / pt.total) + '% de lo que tenés está invertido. Dólares al cambio de ' + gs(cambio()) + '.'));
    p.cuerpo.append(bt);

    const b2 = el('section', 'pa-bloque');
    b2.append(el('span', 'pa-lbl', 'EL MES EN LA CUENTA'));
    const gr = el('div', 'pa-grilla pt-chico');
    gr.append(dato('ENTRÓ', gs(c.entro), '#2de2c4'), dato('SALIÓ', gs(c.salio), '#ffb547'), dato('NETO', (c.entro - c.salio < 0 ? '−' : '+') + gs(Math.abs(c.entro - c.salio)), c.entro >= c.salio ? '#2de2c4' : '#ffb547'));
    if (c.fuera) gr.append(dato('FUERA DE LA CUENTA', gs(c.fuera), '#9d8bff', 'no sale en el extracto'));
    b2.append(gr);
    // por categoría (gastos hechos, sin el pago de la tarjeta, que es del mes anterior)
    const cats = {};
    c.movs.filter((m) => m.tipo === 'gasto' && m.estado === 'hecho' && m.categoria !== 'tarjeta').forEach((m) => { const k = m.categoria || 'otros'; cats[k] = (cats[k] || 0) + Number(m.monto); });
    const lista = Object.entries(cats).sort((a, b) => b[1] - a[1]);
    if (lista.length) {
      b2.append(el('span', 'pa-lbl', 'EN QUÉ SE FUE'));
      const max = lista[0][1];
      const anim = [];
      lista.forEach(([k, v]) => {
        const f = el('div', 'pt-cat');
        const bar = el('div', 'pt-bar'); const b = el('b'); bar.append(b); anim.push([b, 100 * v / max]);
        f.append(el('span', null, k), bar, el('span', null, gs(v)));
        b2.append(f);
      });
      requestAnimationFrame(() => requestAnimationFrame(() => anim.forEach(([b, w]) => { b.style.width = w + '%'; })));
      const tarjeta = c.movs.filter((m) => m.categoria === 'tarjeta' && m.estado === 'hecho').reduce((a, m) => a + Number(m.monto), 0);
      if (tarjeta) b2.append(el('p', 'pa-nota', 'Aparte: ' + gs(tarjeta) + ' de pago de la tarjeta (consumos del mes anterior). Los consumos de la tarjeta de este mes todavía no están cargados.'));
    }
    p.cuerpo.append(b2);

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

    const b4 = el('section', 'pa-bloque');
    b4.append(el('span', 'pa-lbl', 'MOVIMIENTOS'));
    c.movs.filter((m) => m.estado === 'hecho').slice().reverse().forEach((m) => b4.append(movFila(m)));
    b4.append(el('p', 'pa-nota', 'Para sumar algo, contale a Claude ("pagué 300 mil de kickboxing") o pasale el extracto.'));
    p.cuerpo.append(b4);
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
