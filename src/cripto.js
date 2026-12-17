// Mi día: módulo Cripto. Insignia en la cabecera con el resultado y panel con el detalle.
(function () {
  const sb = window.supabase.createClient('https://xdwfnfsxnuvwwoxzwqne.supabase.co',
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inhkd2ZuZnN4bnV2d3dveHp3cW5lIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTg1NDQwMTUsImV4cCI6MjA3NDEyMDAxNX0.fBhtfAEEhd5FbfmE4aziLH-1zoHDmVPJWWZ5Lr-d4Mk',
    {auth: {persistSession: true, autoRefreshToken: false, detectSessionInUrl: false}});
  const HALVING = '2028-04-17';
  const METAS = [0.1, 0.2, 0.25, 0.3, 0.4, 0.5, 0.75, 1];
  const ICONOS = {BTC: '₿', ETH: 'Ξ', SOL: '◎', DOGE: 'Ð', BNB: '◆', Otras: '⋯', USD: '$'};
  const NOMBRES = {BTC: 'Bitcoin', ETH: 'Ethereum', SOL: 'Solana', DOGE: 'Dogecoin', BNB: 'BNB', Otras: 'Otras', USD: 'Efectivo'};
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const nf0 = new Intl.NumberFormat('de-DE', {maximumFractionDigits: 0});
  const nf1 = new Intl.NumberFormat('de-DE', {minimumFractionDigits: 1, maximumFractionDigits: 1});
  const usd = (v) => (v < 0 ? '−' : '+') + 'US$ ' + nf0.format(Math.abs(Math.round(v)));
  const plano = (v) => 'US$ ' + nf0.format(Math.round(v));
  const millones = (v) => (v < 0 ? '−' : '+') + nf1.format(Math.abs(v) / 1e6) + ' M Gs';
  const pct = (v) => (v < 0 ? '−' : '+') + nf1.format(Math.abs(v)) + '%';
  const diasHasta = (f) => Math.max(0, Math.round((new Date(f + 'T12:00:00Z') - Date.now()) / 864e5));
  const vibrar = (p) => { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) { /* sin vibración */ } };
  let ultimo = null;
  let enGs = false;
  try { enGs = localStorage.getItem('mi-dia-cripto-gs') === '1'; } catch (e) { /* sin almacenamiento */ }

  const contar = (nodo, hasta, fmt, ms) => {
    const t0 = performance.now();
    const paso = (t) => {
      const k = Math.min(1, (t - t0) / (ms || 900));
      nodo.textContent = fmt(hasta * (1 - Math.pow(1 - k, 3)));
      if (k < 1) requestAnimationFrame(paso);
    };
    requestAnimationFrame(paso);
  };
  const lluvia = (x, y, n, colores) => {
    for (let i = 0; i < n; i++) {
      const p = el('i', 'chispa');
      const ang = Math.random() * Math.PI * 2, d = 90 * (0.5 + Math.random());
      p.style.left = x + 'px'; p.style.top = y + 'px';
      p.style.background = colores[i % colores.length];
      p.style.setProperty('--dx', Math.cos(ang) * d + 'px');
      p.style.setProperty('--dy', Math.sin(ang) * d - 40 + 'px');
      p.style.setProperty('--r', Math.round(Math.random() * 540) + 'deg');
      document.body.append(p);
      setTimeout(() => p.remove(), 900);
    }
  };

  const frase = (d) => {
    const b = d.btc || {}, t = d.total || {};
    const barato = b.precio_hoy && b.precio_promedio && b.precio_hoy < b.precio_promedio;
    if (t.resultado >= 0 && barato) return 'Vas ganando y hoy el BTC está más barato que tu promedio: cada compra de hoy te baja el precio de entrada. Modo acumulación 💎';
    if (t.resultado >= 0) return 'Vas arriba. Seguís el plan, no el ruido: DCA, cold wallet y paciencia hasta el halving 🚀';
    if (barato) return 'Estás abajo, pero es justo cuando el DCA rinde: comprás barato y bajás tu promedio 💪';
    return 'Mercado en contra, plan intacto. El DCA se mide en ciclos, no en semanas ⏳';
  };

  // Insignia de la cabecera
  const insignia = el('button', 'cr-badge');
  insignia.type = 'button';
  insignia.setAttribute('aria-label', 'Ver detalle cripto');
  insignia.hidden = true;
  const iVal = el('span', 'cr-b-val', '—');
  const iPct = el('span', 'cr-b-pct', '');
  const iDca = el('span', 'cr-b-dca');
  insignia.append(el('span', 'cr-b-ico', '₿'), iVal, iPct, iDca);
  const dowPY = () => { const d = new Date(new Date().toLocaleString('en-US', {timeZone: 'America/Asuncion'})).getDay(); return d === 0 ? 7 : d; };
  const btcHoy = (d) => ((d && d.compras_hoy) || []).find((c) => c.moneda === 'BTC');

  const pintarInsignia = () => {
    if (!ultimo) return;
    const t = ultimo.datos.total || {};
    const arriba = t.resultado >= 0;
    insignia.classList.toggle('abajo', !arriba);
    iVal.textContent = enGs ? millones(t.resultado_gs) : usd(t.resultado);
    iPct.textContent = (arriba ? '▲ ' : '▼ ') + pct(t.pct);
    const compro = btcHoy(ultimo.datos);
    iDca.className = 'cr-b-dca ' + (compro ? 'si' : dowPY() >= 6 ? 'libre' : 'no');
    iDca.textContent = compro ? '✓' : '';
    iDca.title = compro ? 'Hoy ya compraste BTC' : 'Hoy todavía no compraste BTC';
    insignia.hidden = false;
  };

  // Fila por moneda: se toca para ver el detalle
  const fila = (m, maxV, otrasDet) => {
    const puesto = m.costo - m.realizado;
    const f = el('button', 'cr-mon' + (m.moneda === 'USD' ? ' usd' : ''));
    f.type = 'button';
    f.setAttribute('aria-expanded', 'false');
    const ico = el('span', 'cr-mon-ico m-' + m.moneda.toLowerCase(), ICONOS[m.moneda] || '•');
    const txt = el('span', 'cr-mon-tx');
    txt.append(el('b', null, NOMBRES[m.moneda] || m.moneda), el('small', null, plano(m.valor)));
    const res = el('span', 'cr-pill ' + (m.resultado > 0.5 ? 'ok' : m.resultado < -0.5 ? 'mal' : 'neutro'), m.moneda === 'USD' ? 'listo' : usd(m.resultado));
    const barra = el('span', 'cr-mon-barra');
    const i = el('i');
    i.style.width = Math.max(2, Math.round((m.valor / maxV) * 100)) + '%';
    if (m.resultado < -0.5) i.classList.add('mal');
    barra.append(i);
    let texto;
    if (m.moneda === 'USD') texto = 'Efectivo en Binance listo para comprar: es lo que llegó después de la comisión de la tarjeta. Esa comisión ya está sumada en "Pusiste" y restada del resultado (ver Comisiones).';
    else {
      texto = 'Pusiste ' + plano(puesto) + ' → hoy vale ' + plano(m.valor) + '.';
      if (m.realizado >= 1) texto += ' Incluye ' + usd(m.realizado) + ' que ganaste vendiendo y volviste a meter.';
      if (m.realizado <= -1) texto += ' Incluye ' + usd(m.realizado) + ' que perdiste en ventas.';
    }
    const det = el('span', 'cr-mon-d', texto);
    if (m.moneda === 'Otras' && otrasDet && otrasDet.monedas) {
      const sub = el('span', 'cr-sub-lista');
      otrasDet.monedas.forEach((o) => {
        const r = el('span', 'cr-sub-fila');
        const cant = o.cantidad >= 100 ? nf0.format(o.cantidad) : String(Number(o.cantidad.toPrecision(4)));
        r.append(el('b', null, o.moneda), el('small', null, cant), el('span', 'cr-sub-v', 'US$ ' + new Intl.NumberFormat('de-DE', {minimumFractionDigits: 2, maximumFractionDigits: 2}).format(o.valor)));
        if (o.pagado != null) r.append(el('em', 'mal', 'pagaste ' + plano(o.pagado)));
        sub.append(r);
      });
      if (otrasDet.polvo_cantidad) sub.append(el('span', 'cr-sub-polvo', '+ ' + otrasDet.polvo_cantidad + ' monedas chiquitas (airdrops y restos) por US$ ' + nf1.format(otrasDet.polvo_valor) + ' en total (' + otrasDet.polvo_nombres.join(', ') + '…)'));
      sub.append(el('span', 'cr-sub-polvo', 'Lo que pagaste por moneda solo lo tengo de las compras que figuran en Binance; el total de Otras sale de tu planilla.'));
      det.append(sub);
    }
    f.append(ico, txt, res, barra, det);
    f.onclick = () => { const a = f.classList.toggle('abierta'); f.setAttribute('aria-expanded', a ? 'true' : 'false'); vibrar(8); };
    return f;
  };

  const plegable = (titulo, cls, cuerpo) => {
    const d = el('details', 'cr-aviso ' + cls);
    const s = el('summary', null, titulo);
    d.append(s, el('p', null, cuerpo));
    return d;
  };

  const abrir = () => {
    if (!ultimo) return;
    vibrar(10);
    const d = ultimo.datos, t = d.total || {}, b = d.btc || {}, c = d.comisiones || {}, dl = d.dolar_cargas || {};
    const arriba = t.resultado >= 0;
    const puestoTot = t.puesto != null ? t.puesto : t.costo - (d.monedas || []).reduce((a, m) => a + (m.realizado || 0), 0);
    const capa = el('div', 'cr-capa');
    const caja = el('section', 'cr-panel ' + (arriba ? 'arriba' : 'abajo'));
    caja.setAttribute('role', 'dialog');
    caja.setAttribute('aria-modal', 'true');
    caja.setAttribute('aria-label', 'Detalle cripto');

    const cab = el('div', 'cr-cab');
    const cabTx = el('div', 'cr-cab-tx');
    cabTx.append(el('span', 'cr-tit', 'CRIPTO'), el('span', 'cr-fecha', 'Al ' + d.fecha.slice(8, 10) + '/' + d.fecha.slice(5, 7) + ' · dólar ' + nf0.format(d.dolar_hoy) + ' Gs'));
    const cerrar = el('button', 'cr-volver');
    cerrar.type = 'button';
    cerrar.setAttribute('aria-label', 'Volver');
    cerrar.innerHTML = '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M15 4l-8 8 8 8" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    cab.append(cerrar, cabTx);

    // Número grande: se toca para cambiar US$ / Gs
    const heroe = el('div', 'cr-heroe');
    const grande = el('button', 'cr-grande', enGs ? millones(0) : usd(0));
    grande.type = 'button';
    grande.setAttribute('aria-label', 'Cambiar entre dólares y guaraníes');
    const seg = el('div', 'cr-seg');
    const bU = el('button', enGs ? '' : 'on', 'US$');
    const bG = el('button', enGs ? 'on' : '', 'Gs');
    bU.type = bG.type = 'button';
    seg.append(bU, bG);
    const fila1 = el('div', 'cr-heroe-top');
    fila1.append(el('span', 'cr-lbl', arriba ? 'ESTÁS ARRIBA ' + pct(t.pct) : 'ESTÁS ABAJO ' + pct(t.pct)), seg);
    const comp = el('div', 'cr-comp');
    const a1 = el('div'); a1.append(el('small', null, 'Pusiste (con comisiones)'), el('b', null, plano(puestoTot)));
    const a2 = el('div', 'flecha', '→');
    const a3 = el('div'); a3.append(el('small', null, 'Hoy vale'), el('b', null, plano(t.valor)));
    comp.append(a1, a2, a3);
    heroe.append(fila1, grande, comp);
    const cambiar = (gs) => {
      if (gs === enGs) return;
      enGs = gs;
      try { localStorage.setItem('mi-dia-cripto-gs', enGs ? '1' : '0'); } catch (e) { /* nada */ }
      bU.className = enGs ? '' : 'on'; bG.className = enGs ? 'on' : '';
      pintarInsignia();
      contar(grande, enGs ? t.resultado_gs : t.resultado, enGs ? millones : usd, 500);
      vibrar(8);
    };
    bU.onclick = () => cambiar(false);
    bG.onclick = () => cambiar(true);
    grande.onclick = () => cambiar(!enGs);

    const tiles = el('div', 'cr-tiles');
    const tile = (lbl, val, extra, cls) => { const x = el('div', 'cr-tile ' + (cls || '')); x.append(el('span', 'cr-lbl', lbl), el('b', null, val), el('span', 'cr-x', extra)); return x; };
    tiles.append(
      tile('TENÉS', (b.cantidad || 0).toFixed(5) + ' BTC', nf0.format(Math.round((b.cantidad || 0) * 1e8)) + ' sats'),
      tile('TU PROMEDIO', plano(b.precio_promedio), b.precio_hoy < b.precio_promedio ? 'hoy ' + plano(b.precio_hoy) + ' · oferta' : 'hoy ' + plano(b.precio_hoy), b.precio_hoy < b.precio_promedio ? 'oferta' : ''),
      tile('PRÓXIMO HALVING', 'Faltan ' + diasHasta(HALVING) + ' días', 'es el 17 de abril de 2028'),
      tile('EN GS', nf1.format(t.valor_gs / 1e6) + ' M', 'lo que vale todo hoy'));

    const cant = b.cantidad || 0;
    const meta = METAS.find((m) => m > cant) || 1;
    const previa = METAS.filter((m) => m <= cant).pop() || 0;
    const avance = Math.min(100, ((cant - previa) / (meta - previa)) * 100);
    const nivel = el('div', 'cr-nivel');
    const nt = el('div', 'cr-nivel-t');
    nt.append(el('span', null, 'PRÓXIMA META'), el('b', null, meta + ' BTC'));
    const pista = el('div', 'cr-pista');
    const nb = el('div', 'cr-nivel-barra');
    const ni = el('i');
    const marca = el('span', 'cr-marca', cant.toFixed(4));
    nb.append(ni, marca);
    pista.append(el('span', 'cr-pista-ext', String(previa)), nb, el('span', 'cr-pista-ext fin', String(meta)));
    const faltaBtc = Math.max(0, meta - cant);
    const faltaUsd = faltaBtc * (b.precio_hoy || 0);
    const datosMeta = el('div', 'cr-meta-datos');
    const dm = (v, l) => { const x = el('div'); x.append(el('b', null, v), el('small', null, l)); return x; };
    datosMeta.append(
      dm(Math.round(avance) + '%', 'del tramo'),
      dm(nf0.format(Math.round(faltaBtc * 1e8)), 'sats que faltan'),
      dm(plano(faltaUsd), '≈ ' + nf1.format(faltaUsd * d.dolar_hoy / 1e6) + ' M Gs hoy'));
    const escalera = el('div', 'cr-escalera');
    METAS.forEach((m) => { escalera.append(el('span', m <= cant ? 'hecha' : m === meta ? 'actual' : '', (m <= cant ? '✓ ' : '') + m)); });
    nivel.append(nt, pista, datosMeta, escalera);

    const mons = (d.monedas || []).slice().sort((a, x) => x.valor - a.valor);
    const maxV = Math.max(...mons.map((m) => m.valor), 1);
    const lista = el('div', 'cr-lista');
    lista.append(el('h3', 'cr-h', 'POR MONEDA · tocá para ver más'), ...mons.map((m) => fila(m, maxV, d.otras_detalle)));

    const dolGan = (d.dolar_hoy - dl.promedio) * dl.usd;
    const extra = el('div', 'cr-extra');
    extra.append(
      plegable('Comisiones · ' + plano(c.total != null ? c.total : (c.tarjeta_cargas_2026 || 0) + (c.tarjeta_compras_2021_2024 || 0) + (c.compraventa_desde_corte || 0)) + ' en total', 'warn',
        'Todas las que pagaste desde 2021, ya restadas del resultado. Tarjeta desde junio 2026: ' + plano(c.tarjeta_cargas_visibles) + ' (' + nf1.format(c.pct_cargas) + '% por carga). Tarjeta 2025 a junio 2026: ' + plano(c.tarjeta_estimada_sin_registro) + ' (estimado, Binance no muestra esas cargas). Tarjeta 2021–2024: ' + plano(c.tarjeta_compras_2021_2024) + '. Compraventa: ' + plano(c.compraventa_desde_corte) + ' (0,1% por operación).'),
      plegable('Dólar · ' + (dolGan >= 0 ? 'ganás ' : 'perdés ') + nf1.format(Math.abs(dolGan) / 1e6) + ' M Gs', 'info',
        'Cargaste ' + plano(dl.usd) + ' a ' + nf0.format(dl.promedio) + ' Gs promedio; hoy está a ' + nf0.format(d.dolar_hoy) + '. Eso es aparte de lo que ganás en cripto.'));

    const mot = el('p', 'cr-frase', frase(d));
    const hora = (f) => new Intl.DateTimeFormat('es', {timeZone: 'America/Asuncion', hour: '2-digit', minute: '2-digit'}).format(new Date(f));
    const ch = btcHoy(d);
    const otrasHoy = (d.compras_hoy || []).filter((c) => c.moneda !== 'BTC');
    const dca = el('div', 'cr-dca ' + (ch ? 'si' : dowPY() >= 6 ? 'libre' : 'no'));
    const dIco = el('span', 'cr-dca-ico', ch ? '✓' : dowPY() >= 6 ? '☕' : '⏳');
    const dTx = el('div', 'cr-dca-tx');
    if (ch) {
      dTx.append(el('span', 'cr-lbl', 'HOY YA COMPRASTE BTC'),
        el('b', null, plano(ch.usd) + ' → ' + nf0.format(Math.round(ch.cantidad * 1e8)) + ' sats'),
        el('small', null, 'A ' + plano(ch.precio) + (ch.ordenes > 1 ? ' promedio · ' + ch.ordenes + ' compras' : '') + ' · última a las ' + hora(ch.ultima) + (b.precio_promedio ? (ch.precio < b.precio_promedio ? ' · más barato que tu promedio 💎' : '') : '')));
    } else if (dowPY() >= 6) {
      dTx.append(el('span', 'cr-lbl', 'FIN DE SEMANA'), el('b', null, 'Hoy no te toca comprar'), el('small', null, 'Tu plan es de lunes a viernes. BTC está a ' + plano(b.precio_hoy) + '.'));
    } else {
      const dif = b.precio_promedio ? (b.precio_hoy / b.precio_promedio - 1) * 100 : 0;
      dTx.append(el('span', 'cr-lbl', 'HOY TODAVÍA NO COMPRASTE'), el('b', null, 'BTC está a ' + plano(b.precio_hoy)),
        el('small', null, b.precio_promedio ? (dif < 0 ? nf1.format(Math.abs(dif)) + '% más barato que tu promedio: buen día para sumar 💪' : nf1.format(dif) + '% arriba de tu promedio') : ''));
    }
    if (otrasHoy.length) dTx.append(el('small', null, 'También hoy: ' + otrasHoy.map((c) => c.moneda + ' ' + plano(c.usd)).join(' · ')));
    dca.append(dIco, dTx);
    const pie = el('p', 'cr-pie', 'Se actualiza solo cada 5 minutos' + (ultimo.generado_at ? ' · último dato a las ' + new Intl.DateTimeFormat('es', {timeZone: 'America/Asuncion', hour: '2-digit', minute: '2-digit'}).format(new Date(ultimo.generado_at)) : '') + '.');

    const cuerpo = el('div', 'cr-cuerpo');
    const izq = el('div', 'cr-izq');
    const der = el('div', 'cr-der');
    izq.append(heroe, dca, mot, tiles, nivel);
    der.append(lista, extra, pie);
    cuerpo.append(izq, der);
    if (window.matchMedia('(min-width: 1000px)').matches) extra.querySelectorAll('details').forEach((x) => { x.open = true; });
    caja.append(cab, cuerpo);
    capa.append(caja);
    document.body.append(capa);
    document.body.classList.add('cr-abierto');

    let cerrado = false;
    const salir = (desdeHistorial) => {
      if (cerrado) return;
      cerrado = true;
      window.removeEventListener('popstate', alVolver);
      if (desdeHistorial !== true && history.state && history.state.crPanel) history.back();
      document.removeEventListener('keydown', esc);
      caja.classList.add('saliendo');
      capa.classList.add('saliendo');
      setTimeout(() => { capa.remove(); document.body.classList.remove('cr-abierto'); }, 220);
    };
    const esc = (ev) => { if (ev.key === 'Escape') salir(); };
    const alVolver = () => salir(true);
    try { history.pushState({crPanel: true}, ''); } catch (e) { /* sin historial */ }
    window.addEventListener('popstate', alVolver);
    cerrar.onclick = () => salir();
    document.addEventListener('keydown', esc);


    contar(grande, enGs ? t.resultado_gs : t.resultado, enGs ? millones : usd, 1100);
    setTimeout(() => { ni.style.width = avance + '%'; marca.style.left = avance + '%'; }, 150);
    if (arriba) {
      setTimeout(() => { const r = grande.getBoundingClientRect(); lluvia(r.left + r.width / 2, r.top + r.height / 2, 30, ['#2de2c4', '#ffb547', '#7c5cff', '#b9d157']); vibrar([20, 40, 20]); }, 950);
    }
  };
  insignia.onclick = abrir;

  const cargar = async () => {
    const {data, error} = await sb.rpc('mi_dia_cripto_ultimo');
    if (error || !data || !data.datos) return;
    ultimo = data;
    pintarInsignia();
  };
  const montar = () => {
    const ctl = document.querySelector('#p-tablero .controles');
    if (ctl && !insignia.isConnected) ctl.prepend(insignia);
  };
  const arrancar = async () => {
    montar();
    const {data} = await sb.auth.getSession();
    if (data && data.session) cargar();
  };
  sb.auth.onAuthStateChange((ev, s) => { if (s) { montar(); cargar(); } });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) cargar(); });
  setInterval(() => { if (!document.hidden) cargar(); }, 5 * 60 * 1000);
  arrancar();
})();
