// Mi día: lector de afirmaciones. Se abre con el botón "Leer afirmaciones" del hábito Afirmaciones
// (en la lista, en el panel "Hábitos de hoy" y en la pantalla grande de hábitos).
// Las afirmaciones son las de la pantalla Juego (tabla mi_dia_juego, clave "afirmaciones").
// Al tocar "Listo, las leí" se marca el hábito (hab:10); la base marca también el check del Juego.
(function () {
  const HAB_ID = 10;
  const sb = window.supabase.createClient('https://xdwfnfsxnuvwwoxzwqne.supabase.co',
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inhkd2ZuZnN4bnV2d3dveHp3cW5lIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTg1NDQwMTUsImV4cCI6MjA3NDEyMDAxNX0.fBhtfAEEhd5FbfmE4aziLH-1zoHDmVPJWWZ5Lr-d4Mk',
    {auth: {persistSession: true, autoRefreshToken: false, detectSessionInUrl: false}});
  const ZONA = 'America/Asuncion';
  const hoyPY = () => new Intl.DateTimeFormat('en-CA', {timeZone: ZONA}).format(new Date());
  const diaSemana = (f) => new Intl.DateTimeFormat('es', {timeZone: 'UTC', weekday: 'long'}).format(new Date(f + 'T12:00:00Z'));
  const diaMes = (f) => Number(f.slice(8, 10)) + '/' + Number(f.slice(5, 7));
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const vibrar = (p) => { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) { /* sin vibración */ } };
  const COLORES = ['#ffb547', '#7c5cff', '#2de2c4', '#ff5fa2', '#4fb8ff'];
  const chispas = (x, y, n, fuerza) => {
    for (let i = 0; i < n; i++) {
      const p = el('i', 'chispa');
      const ang = Math.random() * Math.PI * 2, d = fuerza * (0.5 + Math.random());
      p.style.left = x + 'px'; p.style.top = y + 'px';
      p.style.background = COLORES[i % COLORES.length];
      p.style.setProperty('--dx', Math.cos(ang) * d + 'px');
      p.style.setProperty('--dy', Math.sin(ang) * d - fuerza * 0.4 + 'px');
      p.style.setProperty('--r', Math.round(Math.random() * 540) + 'deg');
      document.body.append(p);
      setTimeout(() => p.remove(), 900);
    }
  };

  let abierto = false;

  // onListo(hecho) se llama cuando cambia el estado del hábito desde el lector
  const abrir = async (fecha, onListo) => {
    if (abierto) return;
    abierto = true;
    fecha = fecha || window.miDiaFecha || hoyPY();
    vibrar(10);
    const capa = el('div', 'cr-capa af');
    const caja = el('section', 'cr-panel af-panel');
    caja.setAttribute('role', 'dialog');
    caja.setAttribute('aria-modal', 'true');
    caja.setAttribute('aria-label', 'Mis afirmaciones');
    const cab = el('div', 'cr-cab');
    const volver = el('button', 'cr-volver');
    volver.type = 'button';
    volver.setAttribute('aria-label', 'Volver');
    volver.innerHTML = '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M15 4l-8 8 8 8" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    const cabTx = el('div', 'af-cab-tx');
    cabTx.append(el('span', 'cr-tit af-tit', 'AFIRMACIONES'), el('span', 'cr-fecha', diaSemana(fecha) + ' ' + diaMes(fecha) + ' · en voz alta'));
    const cnt = el('span', 'af-cnt');
    cab.append(volver, cabTx, cnt);
    const barra = el('div', 'af-barra');
    const barraI = el('i');
    barra.append(barraI);
    const cuerpo = el('div', 'cr-cuerpo af-cuerpo');
    cuerpo.append(el('p', 'cr-pie', 'Cargando…'));
    caja.append(cab, barra, cuerpo);
    capa.append(caja);
    document.body.append(capa);
    document.body.classList.add('cr-abierto');

    let cerrado = false;
    const salir = (desdeHistorial) => {
      if (cerrado) return;
      cerrado = true;
      abierto = false;
      window.removeEventListener('popstate', alVolver, true);
      document.removeEventListener('keydown', esc, true);
      if (desdeHistorial !== true && history.state && history.state.afPanel) history.back();
      caja.classList.add('saliendo');
      capa.classList.add('saliendo');
      setTimeout(() => {
        capa.remove();
        if (!document.querySelector('.cr-capa')) document.body.classList.remove('cr-abierto');
      }, 220);
    };
    // Se escucha en captura y se corta acá, para no cerrar también la pantalla que quedó abajo
    const esc = (ev) => { if (ev.key === 'Escape') { ev.stopImmediatePropagation(); salir(); } };
    const alVolver = (ev) => { ev.stopImmediatePropagation(); salir(true); };
    try { history.pushState({afPanel: true}, ''); } catch (e) { /* sin historial */ }
    window.addEventListener('popstate', alVolver, true);
    document.addEventListener('keydown', esc, true);
    volver.onclick = () => salir();

    const {data, error} = await sb.rpc('mi_dia_juego', {p_fecha: fecha});
    if (cerrado) return;
    if (error) { cuerpo.replaceChildren(el('p', 'cr-pie', 'No se pudo cargar: ' + error.message)); return; }
    const sec = ((data && data.secciones) || []).find((s) => s.clave === 'afirmaciones');
    const hechos = new Set((data && data.hechos) || []);
    const d = (sec && sec.datos) || {};
    const items = (d.bloques || []).flatMap((b) => b.items || []).map((t) => (typeof t === 'string' ? t : t.t || '')).filter(Boolean);
    if (!items.length) { cuerpo.replaceChildren(el('p', 'cr-pie', 'Todavía no hay afirmaciones cargadas. Pedile a Claude que las arme.')); return; }

    let hecho = hechos.has('hab:' + HAB_ID) || hechos.has('jg:afirmaciones:dia');
    const sentidas = new Set();
    const nodos = [];
    if (d.lema) nodos.push(el('p', 'af-lema', d.lema));
    const lista = el('ol', 'af-lista');
    const pintarCnt = () => {
      cnt.textContent = sentidas.size + '/' + items.length;
      barraI.style.width = (100 * sentidas.size / items.length) + '%';
      cnt.classList.toggle('todas', sentidas.size === items.length);
    };
    items.forEach((t, i) => {
      const li = el('li', 'af-item');
      li.tabIndex = 0;
      li.setAttribute('role', 'button');
      li.style.setProperty('--i', i);
      li.append(el('span', 'af-num', String(i + 1).padStart(2, '0')), el('span', 'af-t', t));
      const tocar = () => {
        const v = !sentidas.has(i);
        if (v) sentidas.add(i); else sentidas.delete(i);
        li.classList.toggle('sentida', v);
        if (v) {
          const r = li.getBoundingClientRect();
          chispas(r.left + 26, r.top + r.height / 2, 10, 45);
          vibrar(12);
          if (sentidas.size === items.length) { vibrar([20, 40, 20]); listo.classList.add('brilla'); }
        } else vibrar(6);
        pintarCnt();
      };
      li.onclick = tocar;
      li.onkeydown = (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); tocar(); } };
      lista.append(li);
    });
    nodos.push(el('p', 'af-ayuda', 'Leé cada una en voz alta y tocala cuando la sientas.'), lista);

    const pie = el('div', 'af-pie');
    const listo = el('button', 'af-listo');
    listo.type = 'button';
    const aviso = el('p', 'af-aviso', '');
    const pintarListo = () => {
      listo.textContent = hecho ? '✓ Hoy ya las leíste · ¡bien ahí!' : '✓ Listo, las leí';
      listo.classList.toggle('ya', hecho);
    };
    listo.onclick = async () => {
      if (hecho) { salir(); return; }
      hecho = true;
      pintarListo();
      const r = listo.getBoundingClientRect();
      for (let k = 0; k < 3; k++) setTimeout(() => chispas(r.left + r.width / 2, r.top + r.height / 2, 24, 140), k * 130);
      vibrar([30, 50, 30, 50, 60]);
      const mas = el('b', 'mas-uno', '+1');
      mas.style.left = r.left + r.width / 2 + 'px'; mas.style.top = r.top + 'px';
      document.body.append(mas);
      setTimeout(() => mas.remove(), 1000);
      const {error: e} = await sb.rpc('mi_dia_marcar', {p_fecha: fecha, p_clave: 'hab:' + HAB_ID, p_hecho: true});
      if (e) { hecho = false; pintarListo(); aviso.textContent = 'No se pudo guardar: ' + e.message; return; }
      if (onListo) { try { onListo(true); } catch (x) { /* nada */ } }
      setTimeout(() => salir(), 900);
    };
    pie.append(listo, aviso);
    nodos.push(pie);
    pintarListo();
    pintarCnt();
    cuerpo.replaceChildren(...nodos);
  };

  // Botón para poner dentro del hábito
  const boton = (fecha, onListo) => {
    const b = el('span', 'af-abrir', '✨ Leer afirmaciones');
    b.setAttribute('role', 'button');
    b.tabIndex = 0;
    const ir = (ev) => { ev.preventDefault(); ev.stopPropagation(); abrir(fecha, onListo); };
    b.addEventListener('click', ir);
    b.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') ir(ev); });
    // Que mantener apretado (para reordenar) no arranque desde el botón
    b.addEventListener('pointerdown', (ev) => ev.stopPropagation());
    return b;
  };

  window.miDiaAfirmaciones = {HAB_ID, abrir, boton, esHabito: (h) => h && Number(h.id) === HAB_ID};
})();
