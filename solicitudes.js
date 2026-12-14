// Cambios de datos que pidieron los clientes desde el aviso «¿Pasamos mañana?» y esperan aprobación.
// Vienen de Bes Entregas (clave solicitudes_cliente de la captura de caja) por la función bes_solicitudes_cliente.
// Sirve para Mi día (modo BES) y para Jarvis BES. Solo avisa: se aprueban en Bes Entregas.
(function () {
  const sb = window.supabase.createClient('https://xdwfnfsxnuvwwoxzwqne.supabase.co',
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inhkd2ZuZnN4bnV2d3dveHp3cW5lIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTg1NDQwMTUsImV4cCI6MjA3NDEyMDAxNX0.fBhtfAEEhd5FbfmE4aziLH-1zoHDmVPJWWZ5Lr-d4Mk',
    {auth: {persistSession: true, autoRefreshToken: false, detectSessionInUrl: false}});
  const enJarvis = !!document.getElementById('dash-root');
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const cuando = (iso) => {
    if (!iso) return '';
    try { return new Intl.DateTimeFormat('es-PY', {timeZone: 'America/Asuncion', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit'}).format(new Date(iso)); } catch (e) { return ''; }
  };
  const lista = (d) => {
    if (!d || typeof d !== 'object') return [];
    const items = Array.isArray(d.items) ? d.items : Array.isArray(d) ? d : [];
    return items.filter((x) => x && typeof x === 'object');
  };
  const linkAdmin = (d) => (d && typeof d.link_admin === 'string' && /^https:\/\//.test(d.link_admin) ? d.link_admin : null);
  const mapa = (g) => (g && isFinite(Number(g.lat)) && isFinite(Number(g.lng)) ? 'https://www.google.com/maps?q=' + Number(g.lat) + ',' + Number(g.lng) : null);

  const estilo = () => {
    if (document.getElementById('sc-estilo')) return;
    const s = document.createElement('style');
    s.id = 'sc-estilo';
    s.textContent = enJarvis
      ? '.sc-fila{display:flex;flex-direction:column;gap:2px;padding:8px 0;border-top:1px solid rgba(45,53,134,.12)}.sc-fila:first-of-type{border-top:0}' +
        '.sc-fila small{color:#5b6280}.sc-ant{text-decoration:line-through;color:#8a8fa8}.sc-links{display:flex;flex-wrap:wrap;gap:12px;margin-top:2px}' +
        '.sc-btn{display:inline-flex;align-items:center;min-height:40px;padding:0 14px;border-radius:10px;background:#2d3586;color:#fff;text-decoration:none;font-weight:600;margin-top:8px}' +
        '.sc-prueba{display:inline-block;margin-left:6px;padding:0 6px;border-radius:6px;background:#fde68a;color:#5b4300;font-size:11px;font-weight:700}'
      : '.sc-card{--sc:var(--cian,#38e1ff);position:relative;display:flex;flex-direction:column;gap:6px;padding:14px 16px 14px 18px;border:1px solid rgba(56,225,255,.45);background:linear-gradient(160deg,rgba(56,225,255,.10),rgba(124,92,255,.05));color:var(--fg);cursor:pointer;clip-path:polygon(0 0,calc(100% - 12px) 0,100% 12px,100% 100%,12px 100%,0 calc(100% - 12px));touch-action:manipulation;-webkit-tap-highlight-color:transparent}' +
        '.sc-card::before{content:"";position:absolute;left:0;top:0;width:3px;height:100%;background:var(--sc);box-shadow:0 0 12px var(--sc)}' +
        '.sc-cab{display:flex;justify-content:space-between;gap:10px;font-family:var(--mono);font-size:11px;letter-spacing:.18em;color:var(--sc);font-weight:700}' +
        '.sc-cab span:last-child::after{content:" ▾"}.sc-card.abierta .sc-cab span:last-child::after{content:" ▴"}' +
        '.sc-num{font-family:var(--mono);font-size:30px;font-weight:700;color:var(--sc);text-shadow:0 0 16px var(--sc);line-height:1.05}' +
        '.sc-num small{font-size:13px;color:var(--fg);text-shadow:none;font-weight:400;margin-left:8px}' +
        '.sc-det{display:none;flex-direction:column;gap:4px;font-size:13px}.sc-card.abierta .sc-det{display:flex}' +
        '.sc-fila{display:flex;flex-direction:column;gap:2px;margin-top:8px;padding-top:8px;border-top:1px dashed var(--line2)}' +
        '.sc-fila small{font-family:var(--mono);font-size:11px;color:var(--mut)}.sc-ant{text-decoration:line-through;color:var(--mut)}' +
        '.sc-links{display:flex;flex-wrap:wrap;gap:14px}.sc-links a{color:var(--sc);font-family:var(--mono);font-size:12px}' +
        '.sc-btn{align-self:flex-start;display:inline-flex;align-items:center;min-height:44px;margin-top:10px;padding:0 16px;border:1px solid var(--sc);color:var(--sc);font-family:var(--mono);font-size:12px;letter-spacing:.1em;text-decoration:none}' +
        '.sc-prueba{margin-left:6px;padding:0 6px;border:1px solid #fcd34d;color:#fcd34d;font-family:var(--mono);font-size:10px}';
    document.head.append(s);
  };

  // Una fila por pedido: cliente, qué pidió cambiar y el antes → después de la dirección
  const fila = (x) => {
    const f = el('div', 'sc-fila');
    const t = el('b', null, (x.cod_cliente ? x.cod_cliente + ' · ' : '') + (x.nombre_cliente || 'Cliente'));
    if (x.prueba) t.append(el('span', 'sc-prueba', 'PRUEBA'));
    f.append(t);
    const campos = Array.isArray(x.campos) ? x.campos.join(', ') : '';
    f.append(el('small', null, [campos ? 'Pidió cambiar: ' + campos : '', x.nro_reparto ? 'R' + x.nro_reparto : '', cuando(x.creado)].filter(Boolean).join(' · ')));
    if (x.direccion_nueva) {
      const d = el('span');
      if (x.direccion_anterior) { d.append(el('span', 'sc-ant', x.direccion_anterior)); d.append(document.createTextNode(' → ')); }
      d.append(document.createTextNode(x.direccion_nueva));
      f.append(d);
    }
    if (x.referencia) f.append(el('small', null, 'Referencia: ' + x.referencia));
    const m = mapa(x.geo);
    if (m) {
      const links = el('div', 'sc-links');
      const a = el('a', null, 'Ver ubicación nueva en el mapa');
      a.href = m; a.target = '_blank'; a.rel = 'noopener';
      a.onclick = (ev) => ev.stopPropagation();
      links.append(a);
      f.append(links);
    }
    return f;
  };
  const boton = (d) => {
    const url = linkAdmin(d);
    if (!url) return null;
    const a = el('a', 'sc-btn', enJarvis ? 'Revisar en Bes Entregas' : 'APROBAR EN BES ENTREGAS ↗');
    a.href = url; a.target = '_blank'; a.rel = 'noopener';
    a.onclick = (ev) => ev.stopPropagation();
    return a;
  };

  let ultimo = null;
  let abierta = false;

  const pintarJarvis = (d, items) => {
    const res = document.getElementById('resumen');
    if (!res) return;
    const p = document.getElementById('sc-panel');
    if (!items.length) { if (p) p.remove(); return; }
    const nuevo = el('div', 'jb-panel jb-nota sc-panel');
    nuevo.id = 'sc-panel';
    nuevo.append(el('h2', 'jb-h2', items.length + (items.length === 1 ? ' cambio de datos pedido por un cliente' : ' cambios de datos pedidos por clientes')));
    nuevo.append(el('p', 'jb-ayuda', 'Lo pidieron desde el mail «¿Pasamos mañana?». No se aplica solo: hay que aprobarlo en Bes Entregas, y recién ahí pasa a Infinita.'));
    items.forEach((x) => nuevo.append(fila(x)));
    const b = boton(d);
    if (b) nuevo.append(b);
    if (p) p.replaceWith(nuevo); else res.prepend(nuevo);
  };

  const pintarMiDia = (d, items) => {
    const der = document.querySelector('#p-tablero .der');
    if (!der) return;
    const vieja = der.querySelector('.sc-card');
    const bes = document.getElementById('ver-bes');
    if (!items.length || (bes && !bes.checked)) { if (vieja) vieja.remove(); return; }
    const c = el('section', 'sc-card' + (abierta ? ' abierta' : ''));
    c.setAttribute('role', 'button');
    c.setAttribute('aria-expanded', abierta ? 'true' : 'false');
    c.tabIndex = 0;
    const cab = el('div', 'sc-cab');
    cab.append(el('span', null, 'BES · CAMBIOS DE DATOS POR APROBAR'), el('span', null, 'VER'));
    const num = el('div', 'sc-num', String(items.length));
    num.append(el('small', null, items.length === 1 ? 'pedido de un cliente' : 'pedidos de clientes'));
    const det = el('div', 'sc-det');
    items.forEach((x) => det.append(fila(x)));
    const b = boton(d);
    if (b) det.append(b);
    c.append(cab, num, det);
    const alternar = () => { abierta = c.classList.toggle('abierta'); c.setAttribute('aria-expanded', abierta ? 'true' : 'false'); };
    c.onclick = alternar;
    c.onkeydown = (ev) => { if (ev.target === c && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); alternar(); } };
    if (vieja) vieja.replaceWith(c);
    else { const pl = der.querySelector('.pl-card'); if (pl) pl.after(c); else der.prepend(c); }
  };

  const pintar = () => {
    if (!ultimo) return;
    estilo();
    const d = ultimo.datos;
    const items = lista(d);
    if (enJarvis) pintarJarvis(d, items); else pintarMiDia(d, items);
  };

  const cargar = async () => {
    const {data, error} = await sb.rpc('bes_solicitudes_cliente');
    if (error) return;
    ultimo = data || {datos: null};
    pintar();
  };

  sb.auth.onAuthStateChange((ev, s) => { if (s) setTimeout(cargar, 300); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) cargar(); });
  document.addEventListener('change', (ev) => { if (ev.target && ev.target.id === 'ver-bes') setTimeout(pintar, 0); });
  if (enJarvis && window.dash) window.dash.onData(() => { if (!document.getElementById('sc-panel')) pintar(); });
  setInterval(() => { if (!document.hidden) cargar(); }, 5 * 60 * 1000);
  sb.auth.getSession().then(({data}) => { if (data && data.session) cargar(); });
})();
