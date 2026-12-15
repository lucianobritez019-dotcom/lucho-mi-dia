// Facturas sin vendedor: pedidos de preventa de Descartables que el reparto facturó con vendedor 0
// (no le cuentan al preventista). Clave facturas_sin_vendedor de la captura de caja.
// Mismo archivo en Jarvis BES y en Mi día. Solo lo ve Lucho: la base devuelve null a cualquier otro.
// Jarvis: siempre en Entregas › Descartables; en el Resumen solo si hay alguna.
// Mi día: tarjeta en modo BES, solo si hay alguna.
(function () {
  const sb = window.supabase.createClient('https://xdwfnfsxnuvwwoxzwqne.supabase.co',
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inhkd2ZuZnN4bnV2d3dveHp3cW5lIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTg1NDQwMTUsImV4cCI6MjA3NDEyMDAxNX0.fBhtfAEEhd5FbfmE4aziLH-1zoHDmVPJWWZ5Lr-d4Mk',
    {auth: {persistSession: true, autoRefreshToken: false, detectSessionInUrl: false}});
  const enJarvis = !!document.getElementById('dash-root');
  const gs = new Intl.NumberFormat('es-PY', {maximumFractionDigits: 0});
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const fechaCorta = (f) => { const m = String(f || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? m[3] + '/' + m[2] : String(f || ''); };
  const horaPY = (f) => { try { return new Intl.DateTimeFormat('es-PY', {timeZone: 'America/Asuncion', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false}).format(new Date(f)); } catch (e) { return ''; } };
  const QUE = 'Pedidos de preventa de Descartables que el reparto facturó sin código de vendedor (salieron con vendedor 0), últimos 30 días. No le cuentan al preventista: hay que corregirlas en Infinita.';

  let ultimo = null;   // {al, datos:{total, items}} o null si no hay captura / no es Lucho
  let abierta = false;

  const items = () => (ultimo && ultimo.datos && Array.isArray(ultimo.datos.items) ? ultimo.datos.items : []);

  const fila = (x, claseFila) => {
    const f = el('div', claseFila);
    f.append(el('span', null, 'Factura ' + (x.nro_factura || 's/n') + ' · ' + (x.nombre_cliente || 'Cliente ' + (x.cod_cliente || '?'))));
    const partes = [];
    if (x.cod_reparto) partes.push('reparto ' + x.cod_reparto);
    if (x.cod_cliente) partes.push('cliente ' + x.cod_cliente);
    if (x.vendedor_usuario) partes.push('vendedor ' + x.vendedor_usuario);
    if (x.cod_preventa) partes.push('preventa ' + x.cod_preventa);
    if (x.importe) partes.push('Gs ' + gs.format(x.importe));
    const cuando = x.facturado_at ? horaPY(x.facturado_at) : fechaCorta(x.fecha);
    if (cuando) partes.push(cuando);
    if (x.facturado_por) partes.push('facturó ' + x.facturado_por);
    f.append(el('small', null, partes.join(' · ')));
    return f;
  };

  const estilo = () => {
    if (document.getElementById('sv-estilo')) return;
    const s = document.createElement('style');
    s.id = 'sv-estilo';
    s.textContent = enJarvis
      ? '.sv-fila{display:flex;flex-direction:column;gap:1px;padding:6px 0;border-bottom:1px solid rgba(0,0,0,.08)}.sv-fila small{opacity:.75}.sv-ok{color:#2e7d4f;font-weight:600}'
      : '.sv-card{--sv:var(--amarillo,#ffb547);position:relative;display:flex;flex-direction:column;gap:6px;padding:14px 16px 14px 18px;border:1px solid rgba(255,181,71,.5);background:linear-gradient(160deg,rgba(255,181,71,.12),rgba(124,92,255,.05));color:var(--fg);cursor:pointer;clip-path:polygon(0 0,calc(100% - 12px) 0,100% 12px,100% 100%,12px 100%,0 calc(100% - 12px));touch-action:manipulation;-webkit-tap-highlight-color:transparent}' +
        '.sv-card::before{content:"";position:absolute;left:0;top:0;width:3px;height:100%;background:var(--sv);box-shadow:0 0 12px var(--sv)}' +
        '.sv-cab{display:flex;justify-content:space-between;gap:10px;font-family:var(--mono);font-size:11px;letter-spacing:.18em;color:var(--sv);font-weight:700}' +
        '.sv-cab span:last-child::after{content:" ▾"}.sv-card.abierta .sv-cab span:last-child::after{content:" ▴"}' +
        '.sv-num{font-family:var(--mono);font-size:30px;font-weight:700;color:var(--sv);text-shadow:0 0 16px var(--sv);line-height:1.05}' +
        '.sv-num small{font-size:13px;color:var(--fg);text-shadow:none;font-weight:400;margin-left:8px}' +
        '.sv-det{display:none;flex-direction:column;gap:4px;font-size:13px}.sv-card.abierta .sv-det{display:flex}' +
        '.sv-fila{display:flex;flex-direction:column;padding-top:6px;border-top:1px dashed var(--line2)}.sv-fila small{font-family:var(--mono);font-size:11px;color:var(--mut)}' +
        '.sv-nota{margin:0;font-size:12px;color:var(--mut)}';
    document.head.append(s);
  };

  // ---- Jarvis ----
  const panelJarvis = (id, conTitulo) => {
    const lista = items();
    const p = el('div', conTitulo ? 'jb-panel jb-nota jb-mal' : 'sv-bloque');
    p.id = id;
    const titulo = lista.length
      ? 'Facturas sin vendedor: ' + lista.length
      : 'Facturas sin vendedor: ninguna';
    p.append(el(conTitulo ? 'h2' : 'h3', conTitulo ? 'jb-h2 jb-mal' : 'jb-h3', titulo));
    p.append(el('p', 'jb-ayuda', QUE + (ultimo && ultimo.al ? ' Última captura de caja: ' + horaPY(ultimo.al) + '.' : '')));
    if (lista.length) lista.forEach((x) => p.append(fila(x, 'sv-fila')));
    else p.append(el('p', 'sv-ok', 'Todas las facturas de preventa salieron con su vendedor.'));
    return p;
  };

  const pintarJarvis = () => {
    // Entregas › Descartables: siempre (si hay captura)
    const des = document.getElementById('entregas-descartables');
    const viejoDes = document.getElementById('sv-descartables');
    if (des) {
      const nuevo = panelJarvis('sv-descartables', false);
      if (viejoDes) viejoDes.replaceWith(nuevo);
      else { const ref = des.querySelector('h3'); if (ref) ref.before(nuevo); else des.append(nuevo); }
    }
    // Resumen: solo si hay alguna
    const res = document.getElementById('resumen');
    const viejoRes = document.getElementById('sv-panel');
    if (!items().length) { if (viejoRes) viejoRes.remove(); return; }
    if (!res) return;
    const nuevo = panelJarvis('sv-panel', true);
    if (viejoRes) viejoRes.replaceWith(nuevo);
    else { const rh = document.getElementById('rh-panel'); if (rh) rh.after(nuevo); else res.prepend(nuevo); }
  };

  // ---- Mi día ----
  const pintarMiDia = () => {
    const der = document.querySelector('#p-tablero .der');
    if (!der) return;
    const vieja = der.querySelector('.sv-card');
    const lista = items();
    const bes = document.getElementById('ver-bes');
    if (!lista.length || (bes && !bes.checked)) { if (vieja) vieja.remove(); return; }
    const c = el('section', 'sv-card' + (abierta ? ' abierta' : ''));
    c.setAttribute('role', 'button');
    c.tabIndex = 0;
    const cab = el('div', 'sv-cab');
    cab.append(el('span', null, 'BES · FACTURAS SIN VENDEDOR'), el('span', null, 'VER'));
    const num = el('div', 'sv-num', String(lista.length));
    num.append(el('small', null, lista.length === 1 ? 'factura con vendedor 0' : 'facturas con vendedor 0'));
    const det = el('div', 'sv-det');
    det.append(el('p', 'sv-nota', QUE));
    lista.forEach((x) => det.append(fila(x, 'sv-fila')));
    c.append(cab, num, det);
    const alternar = () => { abierta = c.classList.toggle('abierta'); };
    c.onclick = alternar;
    c.onkeydown = (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); alternar(); } };
    if (vieja) vieja.replaceWith(c);
    else { const rh = der.querySelector('.rh-card') || der.querySelector('.pl-card'); if (rh) rh.after(c); else der.prepend(c); }
  };

  const pintar = () => {
    if (!ultimo) return;
    estilo();
    if (enJarvis) pintarJarvis(); else pintarMiDia();
  };

  const cargar = async () => {
    const {data, error} = await sb.rpc('bes_facturas_sin_vendedor');
    if (error || !data) return; // no es Lucho o todavía no hay captura con esta clave
    ultimo = data;
    pintar();
  };

  sb.auth.onAuthStateChange((ev, s) => { if (s) setTimeout(cargar, 300); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) cargar(); });
  document.addEventListener('change', (ev) => { if (ev.target && ev.target.id === 'ver-bes') setTimeout(pintar, 0); });
  if (enJarvis && window.dash) window.dash.onData(() => { if (!document.getElementById('sv-descartables')) pintar(); });
  setInterval(() => { if (!document.hidden) cargar(); }, 5 * 60 * 1000);
  sb.auth.getSession().then(({data}) => { if (data && data.session) cargar(); });
})();
