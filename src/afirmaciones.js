// Mi día: lector de afirmaciones. Se abre con el botón "Leer afirmaciones" del hábito Afirmaciones
// (en la lista, en el panel "Hábitos de hoy" y en la pantalla grande de hábitos).
// Las afirmaciones son las de la pantalla Juego (tabla mi_dia_juego, clave "afirmaciones").
// Al tocar "Listo, las leí" se marca el hábito (hab:10); la base marca también el check del Juego.
// Lo que va tocando se guarda en Supabase (af:<turno>:<n>), así en el celu sigue donde quedó en la compu.
// En los días de DOBLE hay dos lecturas (mañana y noche) y el hábito se marca recién con las dos.
(function () {
  const HAB_ID = 10;
  // Días con dos lecturas (mañana y noche). El hábito se completa recién con las dos (2/2).
  const DOBLE = [{desde: '2026-12-14', hasta: '2026-12-20'}];
  const esDoble = (f) => DOBLE.some((r) => f >= r.desde && f <= r.hasta);
  const TURNOS = {m: {nombre: 'Mañana', icono: '☀'}, n: {nombre: 'Noche', icono: '🌙'}, d: {nombre: 'Hoy', icono: '✨'}};
  const turnosDe = (f) => (esDoble(f) ? ['m', 'n'] : ['d']);
  // Avance guardado en mi_dia_hechos (igual en compu y celu): af:<turno>:<n> por cada afirmación
  // y af:<turno>:listo al terminar esa lectura.
  const cItem = (t, i) => 'af:' + t + ':' + i;
  const cListo = (t) => 'af:' + t + ':listo';
  const listoT = (hechos, f, t) => hechos.has(cListo(t)) || (!esDoble(f) && hechos.has('hab:' + HAB_ID));
  const cuenta = (hechos, f) => { const ts = turnosDe(f); return {hechas: ts.filter((t) => listoT(hechos, f, t)).length, total: ts.length}; };
  const horaPY = () => Number(new Intl.DateTimeFormat('en-GB', {timeZone: 'America/Asuncion', hour: '2-digit', hour12: false}).format(new Date())) % 24;
  const avisar = (fecha, hechos) => document.dispatchEvent(new CustomEvent('mi-dia-afirmaciones', {detail: {fecha, hechos: [...hechos]}}));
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

    const turnos = turnosDe(fecha);
    const doble = turnos.length > 1;
    // Turno inicial: el que toca por la hora; si ese ya está y el otro no, el otro
    let turno = turnos[0];
    if (doble) {
      const esHoy = fecha === hoyPY();
      turno = esHoy && horaPY() >= 16 ? 'n' : 'm';
      const otro = turno === 'm' ? 'n' : 'm';
      if (listoT(hechos, fecha, turno) && !listoT(hechos, fecha, otro)) turno = otro;
      if (!esHoy && listoT(hechos, fecha, 'm') && !listoT(hechos, fecha, 'n')) turno = 'n';
    }
    const habHecho = () => hechos.has('hab:' + HAB_ID);
    const marcar = async (clave, v) => {
      if (v) hechos.add(clave); else hechos.delete(clave);
      const {error: e} = await sb.rpc('mi_dia_marcar', {p_fecha: fecha, p_clave: clave, p_hecho: v});
      if (e) { if (v) hechos.delete(clave); else hechos.add(clave); aviso.textContent = 'No se pudo guardar: ' + e.message; }
      return e;
    };

    const nodos = [];
    // Selector Mañana / Noche (solo en los días de dos lecturas)
    const tabs = el('div', 'af-turnos');
    const tabBtns = {};
    if (doble) {
      turnos.forEach((t) => {
        const b = el('button', 'af-turno');
        b.type = 'button';
        b.onclick = () => { if (turno !== t) { turno = t; vibrar(8); pintarTodo(); } };
        tabBtns[t] = b;
        tabs.append(b);
      });
      const finS = DOBLE.find((r) => fecha >= r.desde && fecha <= r.hasta).hasta;
      nodos.push(tabs, el('p', 'af-doble', 'Esta semana van dos veces por día, mañana y noche, hasta el ' + diaSemana(finS) + ' ' + diaMes(finS) + '.'));
    }
    if (d.lema) nodos.push(el('p', 'af-lema', d.lema));
    const lista = el('ol', 'af-lista');
    const lis = [];
    const sentidas = () => items.filter((_, i) => hechos.has(cItem(turno, i))).length;
    const pintarCnt = () => {
      const n = sentidas();
      cnt.textContent = n + '/' + items.length;
      barraI.style.width = (100 * n / items.length) + '%';
      cnt.classList.toggle('todas', n === items.length);
    };
    items.forEach((t, i) => {
      const li = el('li', 'af-item');
      li.tabIndex = 0;
      li.setAttribute('role', 'button');
      li.style.setProperty('--i', i);
      li.append(el('span', 'af-num', String(i + 1).padStart(2, '0')), el('span', 'af-t', t));
      const tocar = () => {
        const clave = cItem(turno, i);
        const v = !hechos.has(clave);
        li.classList.toggle('sentida', v);
        marcar(clave, v).then((e) => { if (e) { li.classList.toggle('sentida', !v); pintarCnt(); } });
        if (v) {
          const r = li.getBoundingClientRect();
          chispas(r.left + 26, r.top + r.height / 2, 10, 45);
          vibrar(12);
          if (sentidas() === items.length) { vibrar([20, 40, 20]); listo.classList.add('brilla'); }
        } else { vibrar(6); listo.classList.remove('brilla'); }
        pintarCnt();
      };
      li.onclick = tocar;
      li.onkeydown = (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); tocar(); } };
      lis.push(li);
      lista.append(li);
    });
    nodos.push(el('p', 'af-ayuda', 'Leé cada una en voz alta y tocala cuando la sientas.'), lista);

    const pie = el('div', 'af-pie');
    const listo = el('button', 'af-listo');
    listo.type = 'button';
    const aviso = el('p', 'af-aviso', '');
    const pintarListo = () => {
      const {hechas, total} = cuenta(hechos, fecha);
      const ya = listoT(hechos, fecha, turno);
      if (!doble) listo.textContent = ya ? '✓ Hoy ya las leíste · ¡bien ahí!' : '✓ Listo, las leí';
      else if (hechas === total) listo.textContent = '✓ 2/2 · Mañana y noche hechas · ¡crack!';
      else if (ya) listo.textContent = '✓ La de la ' + TURNOS[turno].nombre.toLowerCase() + ' ya está · ' + hechas + '/2';
      else listo.textContent = '✓ Listo, las leí (' + TURNOS[turno].nombre.toLowerCase() + ') · ' + (hechas + 1) + '/2';
      listo.classList.toggle('ya', ya);
      listo.classList.toggle('brilla', !ya && sentidas() === items.length);
    };
    const pintarTabs = () => {
      turnos.forEach((t) => {
        if (!tabBtns[t]) return;
        const ok = listoT(hechos, fecha, t);
        tabBtns[t].textContent = TURNOS[t].icono + ' ' + TURNOS[t].nombre + (ok ? ' ✓' : '');
        tabBtns[t].classList.toggle('activo', t === turno);
        tabBtns[t].classList.toggle('ok', ok);
        tabBtns[t].setAttribute('aria-pressed', t === turno ? 'true' : 'false');
      });
    };
    const pintarTodo = () => {
      lis.forEach((li, i) => li.classList.toggle('sentida', hechos.has(cItem(turno, i))));
      pintarTabs();
      pintarCnt();
      pintarListo();
    };
    listo.onclick = async () => {
      if (listoT(hechos, fecha, turno)) {
        const otro = turnos.find((t) => !listoT(hechos, fecha, t));
        if (otro) { turno = otro; pintarTodo(); return; }
        salir(); return;
      }
      const antes = habHecho();
      const r = listo.getBoundingClientRect();
      for (let k = 0; k < 3; k++) setTimeout(() => chispas(r.left + r.width / 2, r.top + r.height / 2, 24, 140), k * 130);
      vibrar([30, 50, 30, 50, 60]);
      const mas = el('b', 'mas-uno', doble ? '+½' : '+1');
      mas.style.left = r.left + r.width / 2 + 'px'; mas.style.top = r.top + 'px';
      document.body.append(mas);
      setTimeout(() => mas.remove(), 1000);
      if (await marcar(cListo(turno), true)) { pintarTodo(); return; }
      const {hechas, total} = cuenta(hechos, fecha);
      if (hechas === total && !antes) {
        if (await marcar('hab:' + HAB_ID, true)) { pintarTodo(); return; }
        if (onListo) { try { onListo(true); } catch (x) { /* nada */ } }
      }
      pintarTodo();
      avisar(fecha, hechos);
      setTimeout(() => salir(), hechas === total ? 1100 : 1400);
    };
    pie.append(listo, aviso);
    nodos.push(pie);
    pintarTodo();
    cuerpo.replaceChildren(...nodos);
    // Llevar a la primera que falta en este turno (así se sigue donde quedó)
    const primera = lis.findIndex((_, i) => !hechos.has(cItem(turno, i)));
    if (primera > 0 && !listoT(hechos, fecha, turno)) setTimeout(() => lis[primera].scrollIntoView({block: 'center', behavior: 'smooth'}), 450);
  };

  // Botón para poner dentro del hábito. Con hechos (Set del día) muestra el avance: ☀ ✓ · 🌙 · 1/2
  const textoBoton = (fecha, hechos) => {
    if (!hechos || !esDoble(fecha)) return '✨ Leer afirmaciones';
    const {hechas, total} = cuenta(hechos, fecha);
    if (hechas === total) return '✨ Afirmaciones · ☀ ✓ 🌙 ✓ · 2/2';
    return '✨ Leer afirmaciones · ☀' + (listoT(hechos, fecha, 'm') ? ' ✓' : '') + ' 🌙' + (listoT(hechos, fecha, 'n') ? ' ✓' : '') + ' · ' + hechas + '/' + total;
  };
  const boton = (fecha, onListo, hechos) => {
    const b = el('span', 'af-abrir', textoBoton(fecha || window.miDiaFecha || hoyPY(), hechos));
    b.setAttribute('role', 'button');
    b.tabIndex = 0;
    const ir = (ev) => { ev.preventDefault(); ev.stopPropagation(); abrir(fecha, onListo); };
    b.addEventListener('click', ir);
    b.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') ir(ev); });
    // Que mantener apretado (para reordenar) no arranque desde el botón
    b.addEventListener('pointerdown', (ev) => ev.stopPropagation());
    if (hechos) {
      const f = fecha || window.miDiaFecha || hoyPY();
      const alCambiar = (ev) => {
        if (!b.isConnected) { document.removeEventListener('mi-dia-afirmaciones', alCambiar); return; }
        if (ev.detail.fecha !== f) return;
        ev.detail.hechos.filter((c) => c.startsWith('af:')).forEach((c) => hechos.add(c));
        b.textContent = textoBoton(f, hechos);
      };
      document.addEventListener('mi-dia-afirmaciones', alCambiar);
    }
    return b;
  };

  window.miDiaAfirmaciones = {HAB_ID, abrir, boton, esDoble, cuenta, esHabito: (h) => h && Number(h.id) === HAB_ID};
})();
