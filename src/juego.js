// Mi día: pantalla "Juego" (privada). Solo aparece en la lista de vistas cuando lo privado está visible
// (mantener apretado "MI DÍA"). El contenido vive en Supabase (tabla mi_dia_juego) y lo actualiza Claude.
(function () {
  const sb = window.supabase.createClient('https://xdwfnfsxnuvwwoxzwqne.supabase.co',
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inhkd2ZuZnN4bnV2d3dveHp3cW5lIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTg1NDQwMTUsImV4cCI6MjA3NDEyMDAxNX0.fBhtfAEEhd5FbfmE4aziLH-1zoHDmVPJWWZ5Lr-d4Mk',
    {auth: {persistSession: true, autoRefreshToken: false, detectSessionInUrl: false}});
  const ZONA = 'America/Asuncion';
  const hoyPY = () => new Intl.DateTimeFormat('en-CA', {timeZone: ZONA}).format(new Date());
  const diaSemana = (f) => new Intl.DateTimeFormat('es', {timeZone: 'UTC', weekday: 'long'}).format(new Date(f + 'T12:00:00Z'));
  const diaMes = (f) => Number(f.slice(8, 10)) + '/' + Number(f.slice(5, 7));
  const diasHasta = (f) => Math.round((new Date(f + 'T12:00:00Z') - new Date(hoyPY() + 'T12:00:00Z')) / 864e5);
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const visible = () => { try { return sessionStorage.getItem('midia-privado-visible') === '1'; } catch (e) { return false; } };
  const vibrar = (p) => { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) { /* sin vibración */ } };
  const leer = (k, d) => { try { return localStorage.getItem(k) || d; } catch (e) { return d; } };
  const guardar = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* nada */ } };
  const COLORES = ['#ff5fa2', '#7c5cff', '#2de2c4', '#ffb547'];
  const chispas = (nodo) => {
    const r = nodo.getBoundingClientRect();
    for (let i = 0; i < 16; i++) {
      const p = el('i', 'chispa');
      const ang = Math.random() * Math.PI * 2, d = 60 * (0.5 + Math.random());
      p.style.left = r.left + 20 + 'px'; p.style.top = r.top + r.height / 2 + 'px';
      p.style.background = COLORES[i % COLORES.length];
      p.style.setProperty('--dx', Math.cos(ang) * d + 'px');
      p.style.setProperty('--dy', Math.sin(ang) * d - 25 + 'px');
      p.style.setProperty('--r', Math.round(Math.random() * 540) + 'deg');
      document.body.append(p);
      setTimeout(() => p.remove(), 900);
    }
  };

  let proxima = null; // próxima salida, para el contador del botón

  // ---- Botón en la lista de vistas (solo con lo privado visible) ----
  const pintarBoton = () => {
    const nav = document.getElementById('vistas');
    if (!nav) return;
    let b = document.getElementById('jg-vista');
    if (!visible()) { if (b) b.remove(); return; }
    if (!b) {
      b = el('button', 'vista jg-vista');
      b.id = 'jg-vista';
      b.type = 'button';
      b.append(el('span', 'v-ico', '♠'), el('span', 'v-n', 'Juego'), el('span', 'v-c jg-c'));
      b.onclick = abrir;
    }
    const c = b.querySelector('.jg-c');
    if (proxima) { const n = diasHasta(proxima.fecha); c.textContent = n === 0 ? 'HOY' : n + 'd'; c.hidden = false; } else c.hidden = true;
    if (b.parentElement !== nav || nav.lastElementChild !== b) nav.append(b);
  };
  const observar = () => {
    const nav = document.getElementById('vistas');
    if (!nav || nav.dataset.jgObs) return;
    nav.dataset.jgObs = '1';
    new MutationObserver(() => { const b = document.getElementById('jg-vista'); if (visible() && (!b || nav.lastElementChild !== b)) pintarBoton(); else if (!visible() && b) b.remove(); }).observe(nav, {childList: true});
  };

  // ---- Pantalla ----
  let abierto = false;
  const abrir = async () => {
    if (abierto) return;
    abierto = true;
    vibrar(10);
    const fecha = hoyPY();
    const capa = el('div', 'cr-capa jg');
    const caja = el('section', 'cr-panel jg-panel');
    caja.setAttribute('role', 'dialog');
    caja.setAttribute('aria-modal', 'true');
    caja.setAttribute('aria-label', 'Juego');
    const cab = el('div', 'cr-cab');
    const volver = el('button', 'cr-volver');
    volver.type = 'button';
    volver.setAttribute('aria-label', 'Volver');
    volver.innerHTML = '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M15 4l-8 8 8 8" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    const cabTx = el('div');
    cabTx.append(el('span', 'cr-tit jg-tit', 'JUEGO'), el('span', 'cr-fecha', diaSemana(fecha) + ' ' + diaMes(fecha) + ' · privado'));
    cab.append(volver, cabTx);
    const tabs = el('div', 'jg-tabs');
    tabs.setAttribute('role', 'tablist');
    const cuerpo = el('div', 'cr-cuerpo jg-cuerpo');
    cuerpo.append(el('p', 'cr-pie', 'Cargando…'));
    caja.append(cab, tabs, cuerpo);
    capa.append(caja);
    document.body.append(capa);
    document.body.classList.add('cr-abierto');

    let cerrado = false;
    const salir = (desdeHistorial) => {
      if (cerrado) return;
      cerrado = true;
      abierto = false;
      window.removeEventListener('popstate', alVolver);
      document.removeEventListener('keydown', esc);
      if (desdeHistorial !== true && history.state && history.state.jgPanel) history.back();
      caja.classList.add('saliendo');
      capa.classList.add('saliendo');
      setTimeout(() => { capa.remove(); document.body.classList.remove('cr-abierto'); }, 220);
    };
    // ---- Detalle de un punto: qué es, cómo aplicarlo y ejemplos (de a 3, ver más / menos) ----
    let detAbierto = null;
    const cerrarDet = () => {
      if (!detAbierto) return;
      const d = detAbierto;
      detAbierto = null;
      d.classList.add('saliendo');
      setTimeout(() => d.remove(), 200);
    };
    const abrirDet = (it, origen) => {
      if (detAbierto) return;
      vibrar(8);
      const det = el('div', 'jg-det');
      det.setAttribute('role', 'dialog');
      det.setAttribute('aria-label', it.t || 'Detalle');
      const cabD = el('div', 'jg-det-cab');
      const atras = el('button', 'cr-volver');
      atras.type = 'button';
      atras.setAttribute('aria-label', 'Volver');
      atras.innerHTML = volver.innerHTML;
      const txD = el('div', 'jg-det-tx');
      txD.append(el('span', 'cr-lbl', (origen || '').toUpperCase()), el('b', null, it.t || ''));
      cabD.append(atras, txD);
      const cu = el('div', 'jg-det-cuerpo');
      if (it.d) cu.append(el('h3', 'cr-h', 'QUÉ ES'), ...String(it.d).split('\n').filter(Boolean).map((p) => el('p', 'jg-det-p', p)));
      if (it.c && it.c.length) {
        cu.append(el('h3', 'cr-h', 'CÓMO APLICARLO'));
        const ul = el('ul', 'jg-items');
        it.c.forEach((x) => { const li = el('li'); li.append(el('span', 'jg-punto'), el('span', 'jg-t', x)); ul.append(li); });
        cu.append(ul);
      }
      if (it.o) { const o = el('p', 'jg-det-ojo'); o.append(el('b', null, 'Ojo: '), document.createTextNode(it.o)); cu.append(o); }
      const ej = Array.isArray(it.e) ? it.e : [];
      if (ej.length) {
        const PASO = 3;
        let n = 0;
        const zona = el('div', 'jg-ej-zona');
        const lista = el('div', 'jg-ej-lista');
        const botones = el('div', 'jg-ej-bot');
        const mas = el('button', 'jg-ej-b', '');
        const menos = el('button', 'jg-ej-b sec', 'Ver menos');
        mas.type = menos.type = 'button';
        const pintarEj = () => {
          lista.replaceChildren(...ej.slice(0, n).map((x, i) => {
            const c = el('div', 'jg-ej');
            c.append(el('span', 'jg-ej-n', String(i + 1)), el('p', null, x));
            return c;
          }));
          const quedan = ej.length - n;
          mas.hidden = quedan <= 0;
          mas.textContent = n === 0 ? 'Ver ejemplos (' + ej.length + ')' : 'Ver más ejemplos (' + quedan + ')';
          menos.hidden = n === 0;
          menos.textContent = n <= PASO ? 'Ocultar ejemplos' : 'Ver menos';
        };
        mas.onclick = () => { n = Math.min(ej.length, n + PASO); pintarEj(); vibrar(6); };
        menos.onclick = () => { n = n <= PASO ? 0 : n - PASO; pintarEj(); vibrar(6); };
        botones.append(mas, menos);
        zona.append(el('h3', 'cr-h', 'EJEMPLOS'), lista, botones);
        cu.append(zona);
        pintarEj();
      }
      det.append(cabD, cu);
      caja.append(det);
      detAbierto = det;
      try { history.pushState({jgPanel: true, jgDet: true}, ''); } catch (e) { /* sin historial */ }
      atras.onclick = () => { if (history.state && history.state.jgDet) history.back(); else cerrarDet(); };
      cu.scrollTop = 0;
    };

    const esc = (ev) => { if (ev.key === 'Escape') { if (detAbierto) { if (history.state && history.state.jgDet) history.back(); else cerrarDet(); } else salir(); } };
    const alVolver = () => { if (detAbierto) { cerrarDet(); return; } salir(true); };
    try { history.pushState({jgPanel: true}, ''); } catch (e) { /* sin historial */ }
    window.addEventListener('popstate', alVolver);
    document.addEventListener('keydown', esc);
    volver.onclick = () => salir();

    const {data, error} = await sb.rpc('mi_dia_juego', {p_fecha: fecha});
    if (cerrado) return;
    if (error) { cuerpo.replaceChildren(el('p', 'cr-pie', 'No se pudo cargar: ' + error.message)); return; }
    const secciones = (data && data.secciones) || [];
    const hechos = new Set((data && data.hechos) || []);
    if (!secciones.length) { cuerpo.replaceChildren(el('p', 'cr-pie', 'Todavía no hay nada cargado. Pedile a Claude que lo arme.')); return; }

    // Casilla que se guarda por día (clave jg:...)
    const tildable = (fila, clave) => {
      fila.classList.add('tildable');
      fila.classList.toggle('ok', hechos.has(clave));
      fila.setAttribute('role', 'checkbox');
      fila.setAttribute('aria-checked', hechos.has(clave) ? 'true' : 'false');
      fila.tabIndex = 0;
      const cambiar = async () => {
        const v = !hechos.has(clave);
        if (v) hechos.add(clave); else hechos.delete(clave);
        fila.classList.toggle('ok', v);
        fila.setAttribute('aria-checked', v ? 'true' : 'false');
        if (v) { chispas(fila); vibrar(20); } else vibrar(8);
        const caja_ = fila.closest('.jg-bloque');
        if (caja_ && caja_.actualizar) caja_.actualizar();
        const {error: e} = await sb.rpc('mi_dia_marcar', {p_fecha: fecha, p_clave: clave, p_hecho: v});
        if (e) { if (v) hechos.delete(clave); else hechos.add(clave); fila.classList.toggle('ok', !v); }
      };
      fila.onclick = cambiar;
      fila.onkeydown = (ev) => { if (ev.key === ' ' || ev.key === 'Enter') { ev.preventDefault(); cambiar(); } };
    };

    const bloque = (b, clave, plegable, abiertoIni) => {
      const items = b.items || [];
      const caja_ = el(plegable ? 'details' : 'section', 'jg-bloque' + (b.check ? ' check' : ''));
      const cabB = el(plegable ? 'summary' : 'div', 'jg-b-cab');
      const tx = el('div', 'jg-b-tx');
      tx.append(el('b', null, b.titulo || ''));
      if (b.sub) tx.append(el('small', null, b.sub));
      cabB.append(tx);
      const cnt = el('span', 'jg-b-cnt');
      if (b.check && items.length) cabB.append(cnt);
      caja_.append(cabB);
      const ul = el('ul', 'jg-items');
      if (!items.length) ul.append(el('li', 'jg-vacio', 'Todavía vacío: lo armamos con Claude.'));
      items.forEach((t, i) => {
        const li = el('li', null);
        li.append(el('span', 'jg-punto'), el('span', 'jg-t', typeof t === 'string' ? t : t.t || ''));
        const conDet = t && typeof t === 'object' && (t.d || (t.e && t.e.length));
        if (b.check) {
          tildable(li, 'jg:' + clave + ':' + i);
          if (conDet) {
            const inf = el('button', 'jg-info', 'i');
            inf.type = 'button';
            inf.setAttribute('aria-label', 'Ver detalle');
            inf.onclick = (ev) => { ev.stopPropagation(); abrirDet(t, b.titulo); };
            li.append(inf);
          }
        } else if (conDet) {
          li.classList.add('jg-abrible');
          li.tabIndex = 0;
          li.setAttribute('role', 'button');
          li.append(el('span', 'jg-flecha', '›'));
          li.onclick = () => abrirDet(t, b.titulo);
          li.onkeydown = (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); abrirDet(t, b.titulo); } };
        }
        ul.append(li);
      });
      caja_.append(ul);
      caja_.actualizar = () => {
        const n = items.filter((_, i) => hechos.has('jg:' + clave + ':' + i)).length;
        cnt.textContent = n + '/' + items.length;
        caja_.classList.toggle('completo', n === items.length && items.length > 0);
      };
      caja_.actualizar();
      if (plegable && abiertoIni) caja_.open = true;
      return caja_;
    };

    const salidas = (d) => {
      const nodos = [];
      const lista = (d.lista || []).filter((s) => s.fecha >= fecha).sort((a, b) => (a.fecha < b.fecha ? -1 : 1));
      if (!lista.length) nodos.push(el('p', 'jg-lema', 'No hay salidas anotadas. Decile a Claude cuándo es la próxima.'));
      lista.forEach((s, k) => {
        const n = diasHasta(s.fecha);
        const heroe = el('div', 'jg-heroe' + (k ? ' chico' : ''));
        const izq = el('div', 'jg-h-tx');
        izq.append(el('span', 'cr-lbl', (s.nombre || 'Salida').toUpperCase()),
          el('b', null, diaSemana(s.fecha) + ' ' + diaMes(s.fecha) + (s.lugar ? ' · ' + s.lugar : '')));
        if (s.nota) izq.append(el('small', null, s.nota));
        const num = el('div', 'jg-cuenta');
        num.append(el('b', null, n === 0 ? 'HOY' : String(n)), el('small', null, n === 0 ? 'a jugar' : n === 1 ? 'día' : 'días'));
        heroe.append(izq, num);
        nodos.push(heroe);
        const objs = s.objetivos || [];
        if (objs.length) {
          nodos.push(el('h3', 'cr-h', 'OBJETIVOS · temas en orden Varose'));
          objs.forEach((o) => {
            const card = el('details', 'jg-obj');
            const sm = el('summary');
            const t = el('div', 'jg-b-tx');
            t.append(el('b', null, o.nombre || 'Sin nombre'));
            if (o.contexto) t.append(el('small', null, o.contexto));
            sm.append(t);
            card.append(sm);
            if (o.notas) card.append(el('p', 'jg-obj-n', o.notas));
            (o.fases || []).forEach((f) => {
              const g = el('div', 'jg-fase');
              g.append(el('span', 'jg-fase-t', f.fase || ''));
              const ul = el('ul', 'jg-items');
              (f.items || []).forEach((x) => { const li = el('li'); li.append(el('span', 'jg-punto'), el('span', 'jg-t', x)); ul.append(li); });
              g.append(ul);
              card.append(g);
            });
            nodos.push(card);
          });
        }
      });
      if (d.antes) nodos.push(bloque(d.antes, 'antes', false));
      return nodos;
    };

    const pintar = (sec) => {
      const d = sec.datos || {};
      const nodos = [];
      if (sec.clave === 'salidas') nodos.push(...salidas(d));
      else {
        if (d.lema) nodos.push(el('p', 'jg-lema', d.lema));
        if (d.check_dia) {
          const f = el('div', 'jg-dia');
          f.append(el('span', 'jg-punto'), el('span', 'jg-t', d.check_dia));
          tildable(f, 'jg:' + sec.clave + ':dia');
          nodos.push(f);
        }
        const plegar = sec.clave === 'varose';
        (d.bloques || []).forEach((b, i) => nodos.push(bloque(b, sec.clave + (i ? '.' + i : ''), plegar, false)));
      }
      cuerpo.classList.toggle('una', nodos.filter((n) => n.classList.contains('jg-bloque') || n.classList.contains('jg-obj')).length < 2);
      cuerpo.replaceChildren(...nodos);
      cuerpo.scrollTop = 0;
    };

    let actual = leer('mi-dia-juego-tab', secciones[0].clave);
    if (!secciones.some((s) => s.clave === actual)) actual = secciones[0].clave;
    const botones = secciones.map((s) => {
      const b = el('button', 'jg-tab');
      b.type = 'button';
      b.setAttribute('role', 'tab');
      b.append(el('span', 'jg-tab-i', s.icono || '•'), el('span', null, s.titulo));
      b.onclick = () => { actual = s.clave; guardar('mi-dia-juego-tab', actual); marcar(); pintar(s); vibrar(6); b.scrollIntoView({inline: 'center', block: 'nearest', behavior: 'smooth'}); };
      b.dataset.clave = s.clave;
      return b;
    });
    const marcar = () => botones.forEach((b) => { const on = b.dataset.clave === actual; b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
    tabs.replaceChildren(...botones);
    marcar();
    pintar(secciones.find((s) => s.clave === actual));
  };

  // Próxima salida para el contador (solo si lo privado está visible)
  const cargarProxima = async () => {
    if (!visible()) { proxima = null; pintarBoton(); return; }
    const {data} = await sb.rpc('mi_dia_juego', {p_fecha: hoyPY()});
    const sal = ((data && data.secciones) || []).find((s) => s.clave === 'salidas');
    const hoy = hoyPY();
    proxima = sal ? ((sal.datos && sal.datos.lista) || []).filter((s) => s.fecha >= hoy).sort((a, b) => (a.fecha < b.fecha ? -1 : 1))[0] || null : null;
    pintarBoton();
  };

  const arrancar = async () => {
    observar();
    pintarBoton();
    const {data} = await sb.auth.getSession();
    if (data && data.session) cargarProxima();
  };
  document.addEventListener('click', (ev) => { if (ev.target && ev.target.id === 'recargar') setTimeout(() => { observar(); cargarProxima(); }, 300); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) cargarProxima(); });
  sb.auth.onAuthStateChange((ev, s) => { if (s) { observar(); cargarProxima(); } });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arrancar); else arrancar();
})();
