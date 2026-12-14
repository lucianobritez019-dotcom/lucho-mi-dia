// Mi día: hábitos de hoy en pantalla completa (se abre desde el panel "Hábitos de hoy").
(function () {
  const sb = window.supabase.createClient('https://xdwfnfsxnuvwwoxzwqne.supabase.co',
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inhkd2ZuZnN4bnV2d3dveHp3cW5lIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTg1NDQwMTUsImV4cCI6MjA3NDEyMDAxNX0.fBhtfAEEhd5FbfmE4aziLH-1zoHDmVPJWWZ5Lr-d4Mk',
    {auth: {persistSession: true, autoRefreshToken: false, detectSessionInUrl: false}});
  const ZONA = 'America/Asuncion';
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const hoyPY = () => new Intl.DateTimeFormat('en-CA', {timeZone: ZONA}).format(new Date());
  const diaSemana = (f) => new Intl.DateTimeFormat('es', {timeZone: 'UTC', weekday: 'long'}).format(new Date(f + 'T12:00:00Z'));
  const diaMes = (f) => Number(f.slice(8, 10)) + '/' + Number(f.slice(5, 7));
  const isoDow = (f) => { const d = new Date(f + 'T12:00:00Z').getUTCDay(); return d === 0 ? 7 : d; };
  const LETRAS = ['', 'L', 'M', 'M', 'J', 'V', 'S', 'D'];
  const COLORES = ['#2de2c4', '#7c5cff', '#ffb547', '#4fb8ff', '#ff8a3d', '#b9d157'];
  const vibrar = (p) => { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) { /* sin vibración */ } };
  const chispas = (x, y, n, fuerza) => {
    for (let i = 0; i < n; i++) {
      const p = el('i', 'chispa');
      const ang = Math.random() * Math.PI * 2, d = (fuerza || 70) * (0.5 + Math.random());
      p.style.left = x + 'px'; p.style.top = y + 'px';
      p.style.background = COLORES[i % COLORES.length];
      p.style.setProperty('--dx', Math.cos(ang) * d + 'px');
      p.style.setProperty('--dy', Math.sin(ang) * d - (fuerza || 70) * 0.4 + 'px');
      p.style.setProperty('--r', Math.round(Math.random() * 540) + 'deg');
      document.body.append(p);
      setTimeout(() => p.remove(), 900);
    }
  };
  const frase = (h, t, racha) => {
    if (!t) return 'Hoy no te toca ningún hábito obligatorio. Si hacés alguno opcional, suma 😎';
    if (h >= t) return '¡Todos los hábitos de hoy hechos! Así se construye la racha 🔥';
    const f = t - h;
    if (!h) return racha ? 'Llevás ' + racha + (racha === 1 ? ' día' : ' días') + ' seguidos. No la cortes hoy 💪' : 'Arrancá por el más fácil: el primero tira de los demás 💪';
    if (h / t < 0.5) return 'Buen arranque ⚡ Te ' + (f === 1 ? 'falta 1' : 'faltan ' + f) + '.';
    return '¡Ya casi! Te ' + (f === 1 ? 'falta solo 1' : 'faltan ' + f) + ' 🔥';
  };

  let abierto = false;

  const abrir = async () => {
    if (abierto) return;
    abierto = true;
    vibrar(10);
    const fecha = window.miDiaFecha || hoyPY();
    const esHoyDia = fecha === hoyPY();
    const capa = el('div', 'cr-capa hb');
    const caja = el('section', 'cr-panel');
    caja.setAttribute('role', 'dialog');
    caja.setAttribute('aria-modal', 'true');
    caja.setAttribute('aria-label', esHoyDia ? 'Hábitos de hoy' : 'Hábitos del ' + diaMes(fecha));
    const cab = el('div', 'cr-cab');
    const volver = el('button', 'cr-volver');
    volver.type = 'button';
    volver.setAttribute('aria-label', 'Volver');
    volver.innerHTML = '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M15 4l-8 8 8 8" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    const cabTx = el('div');
    cabTx.append(el('span', 'cr-tit hb-tit', 'HÁBITOS'), el('span', 'cr-fecha', diaSemana(fecha) + ' ' + diaMes(fecha)));
    cab.append(volver, cabTx);
    const cuerpo = el('div', 'cr-cuerpo');
    cuerpo.append(el('p', 'cr-pie', 'Cargando…'));
    caja.append(cab, cuerpo);
    capa.append(caja);
    document.body.append(capa);
    document.body.classList.add('cr-abierto');

    let cambios = false;
    let cerrado = false;
    const salir = (desdeHistorial) => {
      if (cerrado) return;
      cerrado = true;
      abierto = false;
      window.removeEventListener('popstate', alVolver);
      document.removeEventListener('keydown', esc);
      if (desdeHistorial !== true && history.state && history.state.hbPanel) history.back();
      caja.classList.add('saliendo');
      capa.classList.add('saliendo');
      setTimeout(() => { capa.remove(); document.body.classList.remove('cr-abierto'); }, 220);
      if (cambios) { const r = document.getElementById('recargar'); if (r) r.click(); }
    };
    const esc = (ev) => { if (ev.key === 'Escape') salir(); };
    const alVolver = () => salir(true);
    try { history.pushState({hbPanel: true}, ''); } catch (e) { /* sin historial */ }
    window.addEventListener('popstate', alVolver);
    document.addEventListener('keydown', esc);
    volver.onclick = () => salir();

    const {data, error} = await sb.rpc('mi_dia_hoy', {p_fecha: fecha});
    if (cerrado) return;
    if (error) { cuerpo.replaceChildren(el('p', 'cr-pie', 'No se pudo cargar: ' + error.message)); return; }
    const hechos = new Set((data && data.hechos) || []);
    const habitos = (data && data.habitos) || [];
    const rachaDia = (data && data.racha) || 0;
    const hecho = (h) => hechos.has('hab:' + h.id);
    const racha = (h) => (h.racha_antes || 0) + (hecho(h) ? 1 : 0);
    const hoy = habitos.filter((h) => h.toca !== 'no');
    const noToca = habitos.filter((h) => h.toca === 'no');

    // Columna izquierda: anillo de progreso, frase y rachas
    const izq = el('div', 'cr-izq');
    const der = el('div', 'cr-der');
    const heroe = el('div', 'hb-heroe');
    const anillo = el('div', 'hb-anillo');
    anillo.innerHTML = '<svg viewBox="0 0 120 120" aria-hidden="true"><defs><linearGradient id="hbG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7c5cff"/><stop offset="1" stop-color="#2de2c4"/></linearGradient></defs><circle cx="60" cy="60" r="52" class="hb-fondo"/><circle cx="60" cy="60" r="52" class="hb-arco" stroke="url(#hbG)"/></svg>';
    const centro = el('div', 'hb-centro');
    const num = el('b');
    const de = el('span');
    centro.append(num, de);
    anillo.append(centro);
    const lado = el('div', 'hb-lado');
    const lbl = el('span', 'cr-lbl');
    const msg = el('p', 'hb-msg');
    const rachaBox = el('div', 'hb-racha');
    rachaBox.append(el('b', null, '🔥 ' + rachaDia), el('span', null, rachaDia === 1 ? 'día seguido con todo hecho' : 'días seguidos con todo hecho'));
    lado.append(lbl, msg, rachaBox);
    heroe.append(anillo, lado);
    const top = el('div', 'hb-top');
    izq.append(heroe, top, el('p', 'hb-nota', 'La racha cuenta los días obligatorios seguidos. Los opcionales suman si los hacés y no la cortan si no.'));

    let completoAntes = null;
    const pintarResumen = () => {
      const oblig = hoy.filter((h) => h.toca === 'si');
      const t = oblig.length, hh = oblig.filter(hecho).length;
      const pct = t ? hh / t : 1;
      num.textContent = String(hh);
      de.textContent = '/' + t;
      const arco = anillo.querySelector('.hb-arco');
      arco.style.strokeDashoffset = String(327 * (1 - pct));
      anillo.classList.toggle('completo', t > 0 && hh === t);
      lbl.textContent = t && hh === t ? 'DÍA COMPLETO' : 'HOY · ' + Math.round(pct * 100) + '%';
      msg.textContent = frase(hh, t, rachaDia);
      const mejores = habitos.slice().sort((a, b) => racha(b) - racha(a)).slice(0, 3).filter((h) => racha(h) > 0);
      top.replaceChildren(el('h3', 'cr-h', 'MEJORES RACHAS'), ...(mejores.length ? mejores.map((h, i) => {
        const f = el('div', 'hb-top-f');
        f.append(el('span', 'hb-pos', ['🥇', '🥈', '🥉'][i]), el('span', 'hb-top-n', h.nombre), el('b', null, racha(h) + (racha(h) === 1 ? ' día' : ' días')));
        return f;
      }) : [el('p', 'cr-x', 'Todavía no hay rachas. Hoy arranca la primera.')]));
      const completo = t > 0 && hh === t;
      if (completo && completoAntes === false) {
        const r = anillo.getBoundingClientRect();
        for (let i = 0; i < 4; i++) setTimeout(() => chispas(r.left + r.width / 2, r.top + r.height / 2, 26, 150), i * 140);
        vibrar([30, 50, 30, 50, 60]);
      }
      completoAntes = completo;
    };

    const semana = (h) => {
      const w = el('span', 'hb-semana');
      (h.semana || []).forEach((d) => {
        const esHoy = d.fecha === fecha;
        const ok = esHoy ? hecho(h) : d.hecho;
        const cls = d.antes ? 'antes' : ok ? 'ok' : d.toca === 'si' ? (esHoy ? 'hoy' : 'falto') : 'libre';
        const p = el('i', cls + (esHoy ? ' es-hoy' : ''), LETRAS[isoDow(d.fecha)]);
        p.title = diaSemana(d.fecha) + ' ' + diaMes(d.fecha) + (ok ? ': hecho' : d.toca === 'si' && !esHoy && !d.antes ? ': no se hizo' : '');
        w.append(p);
      });
      return w;
    };

    const tarjeta = (h, deshabilitada) => {
      const t = el('button', 'hb-card' + (hecho(h) ? ' hecho' : '') + (deshabilitada ? ' no-toca' : ''));
      t.type = 'button';
      t.setAttribute('aria-pressed', hecho(h) ? 'true' : 'false');
      const check = el('span', 'hb-check');
      check.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      const tx = el('span', 'hb-tx');
      tx.append(el('b', null, h.nombre));
      if (h.detalle) tx.append(el('small', null, h.detalle));
      if (window.miDiaAfirmaciones && window.miDiaAfirmaciones.esHabito(h)) {
        tx.append(window.miDiaAfirmaciones.boton(fecha, () => {
          if (hecho(h)) return;
          hechos.add('hab:' + h.id);
          t.classList.add('hecho');
          t.setAttribute('aria-pressed', 'true');
          rs.textContent = '🔥 ' + racha(h);
          rs.classList.remove('cero');
          t.querySelector('.hb-semana').replaceWith(semana(h));
          pintarResumen();
          cambios = true;
        }, hechos));
      }
      const meta = el('span', 'hb-meta');
      if (h.toca === 'opcional') meta.append(el('span', 'hb-opc', 'Opcional hoy'));
      if (deshabilitada) meta.append(el('span', 'hb-opc', 'Hoy no toca'));
      const r = racha(h);
      const rs = el('span', 'hb-r' + (r ? '' : ' cero'), '🔥 ' + r);
      meta.append(rs);
      t.append(check, tx, meta, semana(h));
      t.onclick = async () => {
        const nuevo = !hecho(h);
        if (nuevo) hechos.add('hab:' + h.id); else hechos.delete('hab:' + h.id);
        t.classList.toggle('hecho', nuevo);
        t.setAttribute('aria-pressed', nuevo ? 'true' : 'false');
        rs.textContent = '🔥 ' + racha(h);
        rs.classList.toggle('cero', !racha(h));
        t.querySelector('.hb-semana').replaceWith(semana(h));
        if (nuevo) {
          const b = check.getBoundingClientRect();
          chispas(b.left + b.width / 2, b.top + b.height / 2, 18, 70);
          const mas = el('b', 'mas-uno', '+1');
          mas.style.left = b.left + b.width / 2 + 'px'; mas.style.top = b.top + 'px';
          document.body.append(mas);
          setTimeout(() => mas.remove(), 1000);
          vibrar(25);
        } else vibrar(8);
        pintarResumen();
        cambios = true;
        const {error: e} = await sb.rpc('mi_dia_marcar', {p_fecha: fecha, p_clave: 'hab:' + h.id, p_hecho: nuevo});
        if (e) {
          if (nuevo) hechos.delete('hab:' + h.id); else hechos.add('hab:' + h.id);
          t.classList.toggle('hecho', !nuevo);
          rs.textContent = '🔥 ' + racha(h);
          pintarResumen();
          aviso.textContent = 'No se pudo guardar: ' + e.message;
        }
      };
      return t;
    };

    const aviso = el('p', 'cr-pie hb-aviso', '');
    const lista = el('div', 'hb-lista');
    if (!habitos.length) lista.append(el('p', 'hb-vacio', 'No hay hábitos cargados. Pedile a Claude que te agregue uno.'));
    if (hoy.length) {
      lista.append(el('h3', 'cr-h', (esHoyDia ? 'PARA HOY' : 'ESE DÍA') + ' · tocá para marcar'));
      const orden = hoy.slice().sort((a, b) => (hecho(a) ? 1 : 0) - (hecho(b) ? 1 : 0) || (a.toca === 'opcional' ? 1 : 0) - (b.toca === 'opcional' ? 1 : 0));
      orden.forEach((h) => lista.append(tarjeta(h, false)));
    }
    if (noToca.length) {
      lista.append(el('h3', 'cr-h', esHoyDia ? 'HOY NO TOCA' : 'ESE DÍA NO TOCABA'));
      noToca.forEach((h) => lista.append(tarjeta(h, true)));
    }
    der.append(lista, aviso);
    cuerpo.replaceChildren(izq, der);
    pintarResumen();
  };

  // Abrir desde el panel "Hábitos de hoy" (título o botón), sin tocar las casillas de la lista
  const montar = () => {
    const panel = document.getElementById('hab-panel');
    if (!panel || panel.dataset.hbListo) return;
    panel.dataset.hbListo = '1';
    const h3 = panel.querySelector('h3');
    if (h3) { h3.classList.add('hb-abrible'); h3.addEventListener('click', abrir); }
    const b = el('button', 'link hb-ver', 'Ver en grande →');
    b.type = 'button';
    b.addEventListener('click', abrir);
    panel.append(b);
  };
  montar();
  document.addEventListener('DOMContentLoaded', montar);
})();
