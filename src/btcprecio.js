// Mi día: precio actual del BTC en la cabecera del panel Cripto (y en el tooltip de la insignia).
(function () {
  const sb = window.supabase.createClient('https://xdwfnfsxnuvwwoxzwqne.supabase.co',
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inhkd2ZuZnN4bnV2d3dveHp3cW5lIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTg1NDQwMTUsImV4cCI6MjA3NDEyMDAxNX0.fBhtfAEEhd5FbfmE4aziLH-1zoHDmVPJWWZ5Lr-d4Mk',
    {auth: {persistSession: true, autoRefreshToken: false, detectSessionInUrl: false}});
  const nf0 = new Intl.NumberFormat('de-DE', {maximumFractionDigits: 0});
  let precio = null, promedio = null;

  const estilo = () => {
    if (document.getElementById('bp-estilo')) return;
    const s = document.createElement('style');
    s.id = 'bp-estilo';
    s.textContent =
      '.bp-chip{margin-left:auto;display:flex;flex-direction:column;align-items:flex-end;gap:2px;padding:8px 14px;border:1px solid rgba(255,181,71,.55);background:linear-gradient(160deg,rgba(255,181,71,.14),rgba(124,92,255,.05));clip-path:polygon(0 0,calc(100% - 10px) 0,100% 10px,100% 100%,10px 100%,0 calc(100% - 10px))}' +
      '.bp-chip small{font-family:var(--mono,monospace);font-size:10.5px;letter-spacing:.18em;color:#ffb547;display:flex;align-items:center;gap:6px}' +
      '.bp-chip small i{width:7px;height:7px;border-radius:50%;background:#2de2c4;box-shadow:0 0 8px #2de2c4;animation:bp-vivo 1.6s ease-in-out infinite}' +
      '.bp-chip b{font-family:var(--mono,monospace);font-size:22px;font-weight:700;color:#ffcf5c;text-shadow:0 0 14px rgba(255,181,71,.6);line-height:1.1}' +
      '.bp-chip em{font-style:normal;font-family:var(--mono,monospace);font-size:11px;color:var(--mut,#8f8aa8)}.bp-chip em.oferta{color:#2de2c4}' +
      '@keyframes bp-vivo{50%{opacity:.3}}@media (prefers-reduced-motion:reduce){.bp-chip small i{animation:none}}';
    document.head.append(s);
  };

  const pintar = () => {
    if (!precio) return;
    const cab = document.querySelector('.cr-panel .cr-cab');
    if (cab) {
      estilo();
      let chip = cab.querySelector('.bp-chip');
      if (!chip) { chip = document.createElement('div'); chip.className = 'bp-chip'; cab.style.display = 'flex'; cab.style.alignItems = 'center'; cab.append(chip); }
      const dif = promedio ? (precio / promedio - 1) * 100 : null;
      chip.innerHTML = '';
      const t = document.createElement('small'); t.append(document.createElement('i'), document.createTextNode('BTC AHORA'));
      const v = document.createElement('b'); v.textContent = 'US$ ' + nf0.format(Math.round(precio));
      chip.append(t, v);
      if (dif != null) {
        const e = document.createElement('em');
        e.className = dif < 0 ? 'oferta' : '';
        e.textContent = (dif < 0 ? '▼ ' : '▲ ') + Math.abs(dif).toFixed(1).replace('.', ',') + '% vs tu promedio';
        chip.append(e);
      }
    }
    const ins = document.querySelector('.cr-badge');
    if (ins) ins.title = 'BTC ahora: US$ ' + nf0.format(Math.round(precio)) + ' · tocá para ver el detalle';
  };

  const cargar = async () => {
    const {data, error} = await sb.rpc('mi_dia_cripto_ultimo');
    if (error || !data || !data.datos || !data.datos.btc) return;
    precio = Number(data.datos.btc.precio_hoy) || null;
    promedio = Number(data.datos.btc.precio_promedio) || null;
    pintar();
  };

  new MutationObserver(() => { const c = document.querySelector('.cr-panel .cr-cab'); if (c && !c.querySelector('.bp-chip')) { pintar(); cargar(); } })
    .observe(document.body, {childList: true});
  sb.auth.onAuthStateChange((ev, s) => { if (s) setTimeout(cargar, 500); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) cargar(); });
  setInterval(() => { if (!document.hidden) cargar(); }, 5 * 60 * 1000);
  sb.auth.getSession().then(({data}) => { if (data && data.session) cargar(); });
})();
