// Mi día: login por código, notas de Lucho (las anota Claude), separadas en Personal y BES.
(function () {
  const sb = window.supabase.createClient('https://xdwfnfsxnuvwwoxzwqne.supabase.co',
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inhkd2ZuZnN4bnV2d3dveHp3cW5lIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTg1NDQwMTUsImV4cCI6MjA3NDEyMDAxNX0.fBhtfAEEhd5FbfmE4aziLH-1zoHDmVPJWWZ5Lr-d4Mk',
    {auth: {flowType: 'implicit', detectSessionInUrl: true, persistSession: true, autoRefreshToken: true}});
  window.miDiaSb = sb; // lo usa offline.js para renovar la sesión al volver internet
  const ZONA = 'America/Asuncion';
  const $ = (id) => document.getElementById(id);
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const nf = new Intl.NumberFormat('de-DE');
  const gs = (v) => 'Gs. ' + nf.format(Math.round(Number(v) || 0));
  const hoyPY = () => new Intl.DateTimeFormat('en-CA', {timeZone: ZONA}).format(new Date());
  const hora = (v) => { const d = new Date(v); return isNaN(d) ? '' : new Intl.DateTimeFormat('es', {timeZone: ZONA, hour: '2-digit', minute: '2-digit'}).format(d); };
  const diaMes = (f) => { const s = String(f || ''); return s.length >= 10 ? Number(s.slice(8, 10)) + '/' + Number(s.slice(5, 7)) : s; };
  const diaSemana = (f) => new Intl.DateTimeFormat('es', {timeZone: 'UTC', weekday: 'long'}).format(new Date(f + 'T12:00:00Z'));
  const isoDow = (f) => { const d = new Date(f + 'T12:00:00Z').getUTCDay(); return d === 0 ? 7 : d; };
  const sumarDias = (f, n) => { const d = new Date(f + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  const seguro = (u) => (typeof u === 'string' && u.startsWith('https://') ? u : null);
  const NOMBRES = ['', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
  const textoDias = (dias) => {
    const s = (dias || []).slice().sort().join(',');
    if (s === '1,2,3,4,5,6,7') return 'Todos los días';
    if (s === '1,2,3,4,5') return 'Lunes a viernes';
    if (s === '1,2,3,4,5,6') return 'Lunes a sábado';
    return 'Los ' + (dias || []).map((d) => NOMBRES[d]).join(', ');
  };
  const cuando = (f) => {
    const hoy = hoyPY();
    if (f === hoy) return 'hoy';
    if (f === sumarDias(hoy, 1)) return 'mañana';
    return diaSemana(f) + ' ' + diaMes(f);
  };

  let datos = null;
  let ordenMan = {}; // orden manual de las tarjetas (clave -> posición), igual en todos los dispositivos
  let hechos = new Set();
  let fecha = hoyPY();
  let fechaSel = null; // día elegido con el selector (null = hoy)
  let actualizado = null;

  const alertar = (t) => { $('estado').textContent = t; };
  const vacio = (box, txt) => box.replaceChildren(el('p', 'vacio', txt));
  const item = (titulo, sub, der, url) => {
    const it = el('div', 'item');
    const c = el('div', 'item-c');
    const t = el('span', 'item-t');
    const u = seguro(url);
    if (u) { const a = el('a', null, titulo); a.href = u; a.target = '_blank'; a.rel = 'noopener'; t.append(a); } else t.textContent = titulo;
    c.append(t);
    (Array.isArray(sub) ? sub : [sub]).filter(Boolean).forEach((s) => { if (s instanceof Node) c.append(s); else c.append(el('span', 'item-s', s)); });
    it.append(c);
    if (der) it.append(der instanceof Node ? der : el('span', 'item-d', der));
    return it;
  };
  // ---- Recompensa visual al completar ----
  const COLORES = ['#2de2c4', '#7c5cff', '#ffb547', '#4fb8ff', '#ff8a3d', '#b9d157'];
  const chispas = (x, y, n, fuerza) => {
    for (let i = 0; i < n; i++) {
      const p = el('i', 'chispa');
      const ang = Math.random() * Math.PI * 2;
      const dist = (fuerza || 60) * (0.5 + Math.random());
      p.style.left = x + 'px';
      p.style.top = y + 'px';
      p.style.background = COLORES[i % COLORES.length];
      p.style.setProperty('--dx', Math.cos(ang) * dist + 'px');
      p.style.setProperty('--dy', Math.sin(ang) * dist - (fuerza || 60) * 0.4 + 'px');
      p.style.setProperty('--r', Math.round(Math.random() * 540) + 'deg');
      document.body.append(p);
      setTimeout(() => p.remove(), 900);
    }
  };
  const celebrar = (c) => {
    const r = c.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    chispas(x, y, 18, 70);
    const f = el('b', 'mas-uno', '+1');
    f.style.left = x + 'px';
    f.style.top = y + 'px';
    document.body.append(f);
    setTimeout(() => f.remove(), 1000);
    try { if (navigator.vibrate) navigator.vibrate(25); } catch (e) { /* sin vibración */ }
  };
  const casilla = (it, marcado, guardar) => {
    const c = el('input');
    c.type = 'checkbox';
    c.checked = marcado;
    c.setAttribute('aria-label', 'Marcar como hecho');
    it.classList.toggle('hecho', marcado);
    c.onchange = async () => {
      it.classList.toggle('hecho', c.checked);
      if (c.checked) { it.classList.add('recien'); celebrar(c); }
      const error = await guardar(c.checked);
      if (error) { c.checked = !c.checked; it.classList.toggle('hecho', c.checked); alertar('No se pudo guardar: ' + error.message); return; }
      setTimeout(dibujar, c.checked ? 750 : 150);
    };
    it.prepend(c);
  };
  // Ordena: primero lo que falta, después lo hecho (con separador)
  const ordenar = (box, items) => {
    const abiertos = items.filter((x) => !x.classList.contains('hecho'));
    const hechos_ = items.filter((x) => x.classList.contains('hecho'));
    const out = [...abiertos];
    if (hechos_.length) out.push(el('p', 'sep-hechas', '✓ Hecho hoy · ' + hechos_.length), ...hechos_);
    box.replaceChildren(...out);
  };
  // Estado del panel: contador y "Listo" cuando no queda nada por hacer
  const estadoPanel = (box, total, hechas, txtListo) => {
    const panel = box.closest('.panel');
    const h3 = panel.querySelector('h3');
    let cnt = h3.querySelector('.cnt');
    if (!cnt) { cnt = el('span', 'cnt'); h3.append(cnt); }
    const listo = hechas >= total;
    panel.classList.toggle('listo', listo);
    cnt.textContent = total ? (listo ? '✓ ' : '') + hechas + '/' + total : '✓';
    if (!total && txtListo) box.replaceChildren(el('p', 'vacio listo-txt', txtListo));
  };
  // Marcado del día (mails, facturas, recordatorios que se repiten)
  const marcable = (clave, it) => casilla(it, hechos.has(clave), async (v) => {
    if (v) hechos.add(clave); else hechos.delete(clave);
    const {error} = await sb.rpc('mi_dia_marcar', {p_fecha: fecha, p_clave: clave, p_hecho: v});
    return error;
  });
  // Cierre de una nota (pendiente, idea o recordatorio de una sola vez)
  const cerrable = (nota, it) => casilla(it, !!nota.cerrada, async (v) => {
    nota.cerrada = v;
    const {error} = await sb.rpc('mi_dia_nota_cerrar', {p_id: nota.id, p_cerrada: v});
    return error;
  });

  // Confirmación antes de descartar (ventanita propia, con el estilo de la app)
  const confirmar = (texto) => new Promise((listo) => {
    const capa = el('div', 'conf-capa');
    const caja = el('div', 'conf-caja');
    caja.setAttribute('role', 'dialog');
    caja.setAttribute('aria-modal', 'true');
    const no = el('button', 'btn-s conf-no', 'Cancelar');
    const si = el('button', 'btn-p conf-si', 'Sí, descartar');
    no.type = si.type = 'button';
    const botones = el('div', 'conf-btns');
    botones.append(no, si);
    caja.append(el('h3', null, '¿Seguro que querés descartar esto?'), el('p', 'conf-texto', '«' + (texto || '').trim() + '»'),
      el('p', 'conf-nota', 'No se va a mostrar más como pendiente. Queda en el historial como descartado.'), botones);
    capa.append(caja);
    const cerrar = (v) => { document.removeEventListener('keydown', tecla, true); capa.classList.add('sale'); setTimeout(() => capa.remove(), 160); listo(v); };
    const tecla = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cerrar(false); } };
    no.onclick = () => cerrar(false);
    si.onclick = () => cerrar(true);
    capa.addEventListener('click', (e) => { if (e.target === capa) cerrar(false); });
    document.addEventListener('keydown', tecla, true);
    document.body.append(capa);
    no.focus();
  });

  // Descartar: no se hizo y ya no se va a hacer (queda en el historial como descartada)
  const quitar = (r, txt) => {
    const b = el('button', 'quitar', txt || 'Descartar');
    b.type = 'button';
    b.title = 'No lo hice y ya no lo voy a hacer (queda en el historial)';
    b.onclick = async () => {
      if (!(await confirmar(r.texto))) return;
      b.disabled = true;
      const {error} = await sb.rpc('mi_dia_nota_descartar', {p_id: r.id});
      if (error) { b.disabled = false; alertar('No se pudo descartar: ' + error.message); return; }
      cargar();
    };
    return b;
  };

  // ---- Filtros: vista (qué), ámbito (de quién) y búsqueda ----
  const leer = (k, def) => { try { return localStorage.getItem(k) || def; } catch (e) { return def; } };
  const guardarPref = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* sin almacenamiento */ } };
  let vista = leer('mi-dia-vista', 'hoy');
  let ambito = leer('mi-dia-ambito', 'todo');
  let busca = '';
  const verBes = () => $('ver-bes').checked;
  const ambOk = (a) => (verBes() ? ambito === 'todo' || a === ambito : a !== 'bes');
  const ahoraHM = () => new Intl.DateTimeFormat('en-GB', {timeZone: ZONA, hour: '2-digit', minute: '2-digit', hour12: false}).format(new Date());
  const recHecho = (r) => (r.dias ? hechos.has('nota:' + r.id) : !!r.cerrada);
  const facClave = (f) => 'fac:' + (f.factura || '') + ':' + (f.reparto || '');
  const mailClave = (m) => 'mail:' + (m.id || m.asunto);
  const gdatos = () => (datos && datos.google && datos.google.datos ? datos.google.datos : null);

  const etiqueta = (tipo, amb, extra, imp, limite) => {
    const fila = el('span', 'meta');
    if (imp) fila.append(el('span', 'tag t-imp', '! Importante'));
    if (limite) fila.append(el('span', 'tag t-lim', limite < fecha ? 'Venció el ' + diaMes(limite) : limite === fecha ? 'Vence hoy' : 'Vence el ' + diaMes(limite)));
    fila.append(el('span', 'tag t-' + tipo, {rec: 'Recordatorio', pen: 'Pendiente', mail: 'Mail', fac: 'Factura', deu: 'Deuda', idea: 'Idea', pro: 'Próximo'}[tipo]));
    if (amb === 'bes') fila.append(el('span', 'tag t-bes', 'BES'));
    if (extra) fila.append(extra instanceof Node ? extra : el('span', 'meta-x', extra));
    return fila;
  };

  // Todo lo que se puede tildar hoy, con su prioridad:
  // 0 atrasado · 1 ya es la hora · 2 más tarde hoy · 3 para hacer hoy (mails, facturas, pendientes)
  const GRUPOS = [
    ['Atrasado', 'g-rojo'],
    ['Ahora', 'g-ahora'],
    ['Más tarde hoy', 'g-tarde'],
    ['Cuando puedas', 'g-libre'],
  ];
  const entradas = () => {
    const d = datos || {};
    const n = d.notas || {};
    const g = gdatos() || {};
    const hoyD = hoyPY();
    const ya = fecha === hoyD ? ahoraHM() : fecha > hoyD ? '00:00' : '23:59';
    const out = [];
    (n.recordatorios || []).forEach((r) => {
      const atras = !r.dias && r.fecha && r.fecha < fecha && !r.cerrada;
      const grupo = atras ? 0 : !r.hora || r.hora <= ya ? 1 : 2;
      out.push({tipo: 'rec', clave: 'nota:' + r.id, ambito: r.ambito, imp: !!r.importante, hecho: recHecho(r), grupo, orden: (r.hora || '00:00') + r.id, texto: r.texto + ' ' + (r.detalle || ''),
        crear: () => {
          const extra = r.dias ? '🔁 ' + textoDias(r.dias) : atras ? el('span', 'meta-x mal', 'Era para el ' + diaSemana(r.fecha) + ' ' + diaMes(r.fecha)) : null;
          const it = item(r.texto, [etiqueta('rec', r.ambito, extra, r.importante, r.limite), r.detalle], r.dias || r.cerrada ? null : quitar(r));
          if (r.hora) it.prepend(el('span', 'hora', r.hora));
          if (r.dias) marcable('nota:' + r.id, it); else cerrable(r, it);
          if (atras) it.classList.add('atrasado');
          return it;
        }});
    });
    (d.facturas || []).forEach((f) => {
      out.push({tipo: 'fac', clave: facClave(f), ambito: 'bes', imp: !!f.a_mano, hecho: hechos.has(facClave(f)), grupo: f.a_mano ? 1 : 3, orden: '1' + (f.pedida || ''), texto: (f.factura || '') + ' ' + (f.cliente || '') + ' ' + (f.chofer || ''),
        crear: () => {
          const sub = [etiqueta('fac', 'bes', 'R' + (f.reparto || '—') + ' · ' + (f.chofer || '') + ' · pedida ' + hora(f.pedida)), f.cliente || 'Sin cliente'];
          if (f.a_mano) sub.push(el('span', 'item-s mal', 'Anulada en Bes Entregas pero no en Infinita: anular a mano'));
          if (f.error) sub.push(el('span', 'item-s mal', (f.paso ? f.paso + ': ' : '') + f.error));
          const it = item('Anular factura ' + (f.factura || '—'), sub, gs(f.monto));
          marcable(facClave(f), it);
          return it;
        }});
    });
    // Deudas que Infinita o RH no tomaron al cargarlas al reparto
    const TIPO_DEU = {deuda_infinita: 'Deuda no cargada en Infinita', faltante_rh: 'Faltante no cargado en RH', anulacion_faltante_rh: 'Anulación de faltante no cargada en RH'};
    const ESTADO_DEU = {pendiente: 'Se reintenta sola a las 18:00', rechazada: 'Rechazada', sin_confirmar: 'Sin confirmar'};
    (d.deudas_errores || []).forEach((e) => {
      const clave = 'deu:' + e.clave;
      out.push({tipo: 'deu', clave, ambito: 'bes', imp: !!e.a_mano, hecho: hechos.has(clave), grupo: e.a_mano ? 1 : 3, orden: '1' + (e.creado_at || ''), texto: [e.deudor, e.motivo, e.cargado_por, e.error, 'R' + e.reparto].join(' '),
        crear: () => {
          const sub = [etiqueta('deu', 'bes', 'R' + (e.reparto || '—') + (e.fecha ? ' · ' + diaMes(e.fecha) : '') + (e.deudor ? ' · a cargo de ' + e.deudor : '') + (e.cargado_por ? ' · cargó ' + e.cargado_por : ''), e.a_mano)];
          if (e.motivo) sub.push(e.motivo);
          if (e.error) sub.push(el('span', 'item-s mal', e.error + (e.intentos ? ' · ' + (typeof e.intentos === 'number' ? e.intentos + (e.intentos === 1 ? ' intento' : ' intentos') : e.intentos) : '')));
          sub.push(e.a_mano ? el('span', 'item-s mal', 'Ya no se reintenta sola: cargarla a mano') : (ESTADO_DEU[e.estado] || e.estado || ''));
          const it = item(TIPO_DEU[e.tipo] || 'Deuda con error', sub, e.importe != null ? gs(e.importe) : null);
          marcable(clave, it);
          return it;
        }});
    });
    [['personal', g.mails_personal], ['bes', g.mails_bes]].forEach(([amb, lista]) => (lista || []).filter((m) => m.accion).forEach((m) => {
      out.push({tipo: 'mail', clave: mailClave(m), ambito: amb, hecho: hechos.has(mailClave(m)), grupo: 3, orden: '0' + (m.hora || ''), texto: (m.asunto || '') + ' ' + (m.de || '') + ' ' + (m.resumen || ''),
        crear: () => {
          const it = item(m.asunto || '(sin asunto)', [etiqueta('mail', amb, (m.de || '') + (m.hora ? ' · ' + m.hora : '')), m.resumen], null, m.url);
          marcable(mailClave(m), it);
          return it;
        }});
    }));
    (n.pendientes || []).forEach((p) => {
      out.push({tipo: 'pen', clave: 'nota:' + p.id, ambito: p.ambito, imp: !!p.importante, hecho: !!p.cerrada, grupo: 3, orden: '2' + (p.creada || ''), texto: p.texto + ' ' + (p.detalle || ''),
        crear: () => {
          const it = item(p.texto, [etiqueta('pen', p.ambito, null, p.importante, p.limite), 'Anotado el ' + diaMes(new Intl.DateTimeFormat('en-CA', {timeZone: ZONA}).format(new Date(p.creada))), p.detalle], p.cerrada ? null : quitar(p));
          cerrable(p, it);
          return it;
        }});
    });
    return out;
  };

  // Listas que no se tildan por día: ideas, lo que viene y mails para leer
  const otras = () => {
    const d = datos || {};
    const n = d.notas || {};
    const g = gdatos() || {};
    const ideas = (n.ideas || []).map((p) => ({tipo: 'idea', clave: 'nota:' + p.id, ambito: p.ambito, hecho: !!p.cerrada, texto: p.texto + ' ' + (p.detalle || ''),
      crear: () => { const it = item(p.texto, [etiqueta('idea', p.ambito, 'Anotada el ' + diaMes(new Intl.DateTimeFormat('en-CA', {timeZone: ZONA}).format(new Date(p.creada)))), p.detalle], p.cerrada ? null : quitar(p)); cerrable(p, it); return it; }}));
    const pro = [
      ...(n.proximos || []).map((r) => ({tipo: 'pro', ambito: r.ambito, texto: r.texto, orden: r.fecha + (r.hora || ''),
        crear: () => item(r.texto, [etiqueta('pro', r.ambito, cuando(r.fecha) + (r.hora ? ' · ' + r.hora : ''))], quitar(r))})),
      ...(n.repetidos || []).map((r) => ({tipo: 'pro', ambito: r.ambito, texto: r.texto, orden: '9999' + (r.hora || ''),
        crear: () => item(r.texto, [etiqueta('pro', r.ambito, '🔁 ' + textoDias(r.dias) + (r.hora ? ' · ' + r.hora : ''))], quitar(r))})),
    ].sort((a, b) => (a.orden < b.orden ? -1 : 1));
    const leerMails = [['personal', g.mails_personal], ['bes', g.mails_bes]].flatMap(([amb, lista]) => (lista || []).filter((m) => !m.accion).map((m) => ({tipo: 'mail', ambito: amb, texto: (m.asunto || '') + ' ' + (m.de || '') + ' ' + (m.resumen || ''),
      crear: () => { const it = item(m.asunto || '(sin asunto)', [etiqueta('mail', amb, (m.de || '') + (m.hora ? ' · ' + m.hora : '')), m.resumen], null, m.url); it.classList.add('info'); return it; }})));
    return {ideas, pro, leerMails};
  };

  // ---- Hábitos (se tildan por día con la clave hab:<id>) ----
  const habitos = () => ((datos && datos.habitos) || []);
  const habHecho = (h) => hechos.has('hab:' + h.id);
  const habRacha = (h) => (h.racha_antes || 0) + (habHecho(h) ? 1 : 0);
  const LETRAS = ['', 'L', 'M', 'M', 'J', 'V', 'S', 'D'];
  const semanaHab = (h) => {
    const w = el('span', 'semana');
    (h.semana || []).forEach((d) => {
      const hoyD = d.fecha === fecha;
      const ok = hoyD ? habHecho(h) : d.hecho;
      const cls = d.antes ? 'antes' : ok ? 'ok' : d.toca === 'si' ? (hoyD ? 'hoy' : 'falto') : 'libre';
      const p = el('i', 'dia ' + cls + (hoyD ? ' es-hoy' : ''), LETRAS[isoDow(d.fecha)]);
      p.title = diaSemana(d.fecha) + ' ' + diaMes(d.fecha) + (ok ? ': hecho' : d.toca === 'si' && !hoyD && !d.antes ? ': no se hizo' : '');
      w.append(p);
    });
    return w;
  };
  const itemHab = (h, completo) => {
    const r = habRacha(h);
    const sub = [];
    const meta = el('span', 'meta');
    meta.append(el('span', 'tag t-hab', 'Hábito'));
    if (h.toca === 'opcional') meta.append(el('span', 'tag t-opc', 'Opcional hoy'));
    meta.append(el('span', 'meta-x racha-h' + (r ? '' : ' cero'), '🔥 ' + r + (r === 1 ? ' día' : ' días')));
    sub.push(meta);
    if (completo) { if (h.detalle) sub.push(h.detalle); sub.push(semanaHab(h)); }
    if (window.miDiaAfirmaciones && window.miDiaAfirmaciones.esHabito(h)) {
      sub.push(window.miDiaAfirmaciones.boton(fecha, () => { hechos.add('hab:' + h.id); cargar(); }, hechos));
    }
    const it = item(h.nombre, sub);
    it.classList.add('hab');
    marcable('hab:' + h.id, it);
    return it;
  };
  const habHoy = () => habitos().filter((h) => h.toca !== 'no');

  const VISTAS = [
    ['hoy', 'Para hacer hoy', '◎'],
    ['hab', 'Hábitos', '❖'],
    ['rec', 'Recordatorios', '⏰'],
    ['pen', 'Pendientes', '☐'],
    ['mail', 'Mails', '✉'],
    ['fac', 'Facturas', '₲'],
    ['deu', 'Deudas con error', '⚠'],
    ['idea', 'Ideas', '✦'],
    ['pro', 'Lo que viene', '➜'],
    ['hist', 'Historial', '◷'],
  ];
  const coincide = (x) => !busca || x.texto.toLowerCase().includes(busca);
  // Orden manual: lo que nunca moviste va arriba (así lo nuevo se ve); lo que acomodaste, en tu orden
  const cmpMan = (a, b) => {
    const pa = ordenMan[a.clave], pb = ordenMan[b.clave];
    const ta = pa != null, tb = pb != null;
    if (ta !== tb) return ta ? 1 : -1;
    return ta ? pa - pb : 0;
  };
  const movible = (x, grupo) => {
    const it = x.crear();
    if (x.clave) { it.dataset.clave = x.clave; it.dataset.grupo = grupo; it.classList.add('movible'); }
    return it;
  };
  const conAmbito = (lista) => lista.filter((x) => ambOk(x.ambito));

  const dibujarVistas = (ent, otr) => {
    const abiertas = (tipo) => conAmbito(ent).filter((x) => !x.hecho && (!tipo || x.tipo === tipo)).length;
    const cuenta = {hoy: abiertas(), rec: abiertas('rec'), pen: abiertas('pen'), mail: abiertas('mail'), fac: abiertas('fac'), deu: abiertas('deu'),
      idea: conAmbito(otr.ideas).filter((x) => !x.hecho).length, pro: conAmbito(otr.pro).length, hist: null,
      hab: habitos().filter((h) => h.toca === 'si' && !habHecho(h)).length};
    $('vistas').replaceChildren(...VISTAS.filter(([k]) => (k !== 'fac' && k !== 'deu') || verBes()).filter(([k]) => k !== 'deu' || cuenta.deu || vista === 'deu' || ((datos && datos.deudas_errores) || []).length).map(([k, nombre, ico]) => {
      const b = el('button', 'vista' + (vista === k ? ' activa' : ''));
      b.type = 'button';
      b.setAttribute('aria-pressed', vista === k);
      b.append(el('span', 'v-ico', ico), el('span', 'v-n', nombre));
      if (cuenta[k] != null) b.append(el('span', 'v-c' + (cuenta[k] ? '' : ' cero'), cuenta[k] ? String(cuenta[k]) : '✓'));
      b.onclick = () => { vista = k; guardarPref('mi-dia-vista', k); dibujar(); if (window.innerWidth < 900) $('centro').scrollIntoView({behavior: 'smooth', block: 'start'}); };
      return b;
    }));
  };

  const dibujarCentro = (ent, otr) => {
    const nombre = (VISTAS.find(([k]) => k === vista) || VISTAS[0])[1];
    $('vista-t').textContent = nombre;
    const esHist = vista === 'hist';
    $('historial').hidden = !esHist;
    $('lista').hidden = esHist;
    $('buscar').parentElement.hidden = esHist;
    if (esHist) { cargarHist(); return; }
    const box = $('lista');
    $('seg-amb').classList.toggle('oculto', vista === 'hab');
    if (vista === 'hab') {
      const hs = habitos().filter((h) => !busca || h.nombre.toLowerCase().includes(busca));
      if (!hs.length) return box.replaceChildren(el('p', 'vacio listo-txt grande', 'No hay hábitos cargados. Pedile a Claude que te agregue uno.'));
      const hoyH = hs.filter((h) => h.toca !== 'no'), otrosH = hs.filter((h) => h.toca === 'no');
      const nodos = [];
      if (hoyH.length) {
        const falt = hoyH.filter((h) => h.toca === 'si' && !habHecho(h)).length;
        const cab = el('p', 'grupo g-hab');
        cab.append(el('span', null, falt ? 'Hoy' : 'Hoy · ¡completo!'), el('b', null, hoyH.filter(habHecho).length + '/' + hoyH.filter((h) => h.toca === 'si').length));
        nodos.push(cab, ...hoyH.map((h) => itemHab(h, true)));
      }
      if (otrosH.length) nodos.push(el('p', 'grupo g-libre', 'Hoy no toca'), ...otrosH.map((h) => { const it = itemHab(h, true); it.classList.add('no-toca'); return it; }));
      nodos.push(el('p', 'nota-hab', 'La racha cuenta los días obligatorios seguidos. Los opcionales suman si los hacés y no la cortan si no.'));
      return box.replaceChildren(...nodos);
    }
    const vacioListo = (txt) => box.replaceChildren(el('p', 'vacio listo-txt grande', txt));
    if (vista === 'idea' || vista === 'pro') {
      const lista = conAmbito(vista === 'idea' ? otr.ideas : otr.pro).filter(coincide);
      if (!lista.length) return vacioListo(busca ? 'Nada coincide con "' + busca + '".' : vista === 'idea' ? 'Ninguna idea anotada todavía.' : 'No hay nada programado para los próximos días.');
      const abiertos = lista.filter((x) => !x.hecho), cerrados = lista.filter((x) => x.hecho);
      if (vista === 'idea') abiertos.sort(cmpMan);
      return box.replaceChildren(...abiertos.map((x) => (vista === 'idea' ? movible(x, 'idea') : x.crear())), ...(cerrados.length ? [el('p', 'sep-hechas', '✓ Hecho hoy · ' + cerrados.length), ...cerrados.map((x) => x.crear())] : []));
    }
    const lista = conAmbito(ent).filter((x) => (vista === 'hoy' || x.tipo === vista) && coincide(x));
    const abiertos = lista.filter((x) => !x.hecho).sort((a, b) => a.grupo - b.grupo || cmpMan(a, b) || (b.imp ? 1 : 0) - (a.imp ? 1 : 0) || (a.orden < b.orden ? -1 : 1));
    const hechas = lista.filter((x) => x.hecho);
    const nodos = [];
    // Modo BES con "Todo": lo de BES va primero, en su propio grupo
    const besPrimero = verBes() && ambito === 'todo' && vista === 'hoy';
    const deBes = besPrimero ? abiertos.filter((x) => x.ambito === 'bes') : [];
    if (deBes.length) {
      const cab = el('p', 'grupo g-bes');
      cab.append(el('span', null, 'BES'), el('b', null, String(deBes.length)));
      nodos.push(cab, ...deBes.map((x) => movible(x, 'gbes')));
    }
    GRUPOS.forEach(([titulo, cls], i) => {
      const grupo = abiertos.filter((x) => x.grupo === i && !(besPrimero && x.ambito === 'bes'));
      if (!grupo.length) return;
      const cab = el('p', 'grupo ' + cls);
      cab.append(el('span', null, titulo), el('b', null, String(grupo.length)));
      nodos.push(cab, ...grupo.map((x) => movible(x, 'g' + i)));
    });
    if (!abiertos.length) {
      const g = gdatos();
      nodos.push(el('p', 'vacio listo-txt grande', busca ? 'Nada pendiente que coincida con "' + busca + '".' : vista === 'mail' && !g ? 'Los mails se cargan todas las mañanas a las 6:40.' : hechas.length ? '¡Todo hecho! ✓' : 'Nada por acá ✓'));
    }
    if (hechas.length) {
      const det = el('details', 'hechas');
      const sum = el('summary', 'sep-hechas', '✓ Hecho hoy · ' + hechas.length);
      det.append(sum, ...hechas.map((x) => x.crear()));
      det.open = abiertoHechas;
      det.addEventListener('toggle', () => { abiertoHechas = det.open; });
      nodos.push(det);
    }
    if (vista === 'mail') {
      const leer = conAmbito(otr.leerMails).filter(coincide);
      if (leer.length) nodos.push(el('p', 'grupo g-libre', 'Solo para leer'), ...leer.map((x) => x.crear()));
    }
    box.replaceChildren(...nodos);
  };
  let abiertoHechas = false;

  const dibujarDerecha = (otr) => {
    const g = gdatos();
    const hh = habHoy();
    $('hab-panel').hidden = !hh.length || vista === 'hab';
    { const t = $('hab-panel').querySelector('h3'); if (t && t.firstChild && t.firstChild.nodeType === 3) t.firstChild.textContent = fecha === hoyPY() ? 'Hábitos de hoy' : 'Hábitos del ' + Number(fecha.slice(8, 10)) + '/' + Number(fecha.slice(5, 7)); }
    $('hab-panel').classList.toggle('listo', hh.length > 0 && hh.filter((h) => h.toca === 'si').every(habHecho));
    if (hh.length) $('hab-mini').replaceChildren(...hh.map((h) => itemHab(h, false)));
    const ag = g ? g.agenda || [] : null;
    if (!ag) vacio($('agenda'), fecha === hoyPY() ? 'Se carga todas las mañanas a las 6:40.' : 'La agenda solo se carga para hoy.');
    else if (!ag.length) vacio($('agenda'), 'Nada en el calendario para hoy.');
    else {
      const ya = ahoraHM();
      $('agenda').replaceChildren(...ag.map((e) => {
        const it = item(e.titulo || 'Sin título', e.lugar || null, null, e.url);
        it.prepend(el('span', 'hora', e.hora || 'Todo el día'));
        if (e.hora && e.hora < ya) it.classList.add('pasado');
        return it;
      }));
    }
    const pro = conAmbito(otr.pro);
    if (!pro.length) vacio($('proximos'), 'Nada programado.');
    else $('proximos').replaceChildren(...pro.slice(0, 5).map((x) => x.crear()));
    const ideas = conAmbito(otr.ideas).filter((x) => !x.hecho);
    if (!ideas.length) vacio($('ideas-mini'), 'Ninguna anotada todavía.');
    else $('ideas-mini').replaceChildren(...ideas.slice(0, 5).map((x) => item(x.texto.trim(), x.ambito === 'bes' ? etiqueta('idea', 'bes') : null)));
    $('ver-ideas').hidden = ideas.length <= 5;
    $('ver-pro').hidden = pro.length <= 5;
  };

  const aplicarBes = () => {
    document.body.classList.toggle('modo-bes', verBes());
    $('seg-amb').hidden = !verBes();
    if (!verBes() && (vista === 'fac' || vista === 'deu')) vista = 'hoy';
    guardarPref('mi-dia-ver-bes', verBes() ? '1' : '0');
    document.querySelectorAll('#seg-amb button').forEach((b) => { const on = b.dataset.amb === ambito; b.classList.toggle('activo', on); b.setAttribute('aria-pressed', on); });
    if (datos) dibujar();
  };

  // ---- Progreso del día y racha (respeta el interruptor de BES, no los filtros) ----
  const tareas = () => [...entradas().filter((x) => verBes() || x.ambito !== 'bes'),
    ...habitos().filter((h) => h.toca === 'si' || (h.toca === 'opcional' && habHecho(h))).map((h) => ({tipo: 'hab', hecho: habHecho(h)}))];
  const mensaje = (h, t) => {
    if (!t) return 'Nada pendiente por hoy. Pedile a Claude que te anote algo 😎';
    if (h === t) return '¡Día completo! Todo lo de hoy está hecho 🎉';
    const f = t - h;
    if (!h) return 'Arrancá por la primera de la lista 💪';
    if (h / t < 0.5) return 'Buen arranque ⚡ Te ' + (f === 1 ? 'falta 1' : 'faltan ' + f) + '.';
    return '¡Ya casi! Te ' + (f === 1 ? 'falta solo 1' : 'faltan ' + f) + ' 🔥';
  };
  let completoAntes = null;
  const dibujarStats = () => {
    const ts = tareas();
    const t = ts.length, h = ts.filter((x) => x.hecho).length;
    const pct = t ? Math.round((h / t) * 100) : 100;
    const racha = (datos && datos.racha) || 0;
    const box = $('stats');
    box.classList.toggle('completo', t > 0 && h === t);
    const top = el('div', 'prog-top');
    const num = el('div', 'prog-num');
    num.append(el('b', null, String(h)), el('span', 'de', '/' + t), el('span', 'pct', pct + '%'));
    const rachaEl = el('div', 'racha' + (racha ? '' : ' cero'));
    rachaEl.append(el('b', null, '🔥 ' + racha), el('span', null, racha === 1 ? 'día seguido' : 'días seguidos'));
    top.append(num, rachaEl);
    const barra = el('div', 'barra');
    const fill = el('i');
    fill.style.width = pct + '%';
    barra.append(fill);
    box.replaceChildren(top, barra, el('p', 'prog-msg', mensaje(h, t)));
    const completo = t > 0 && h === t;
    if (completo && completoAntes === false) {
      const r = box.getBoundingClientRect();
      for (let i = 0; i < 4; i++) setTimeout(() => chispas(r.left + r.width * (0.2 + 0.2 * i), r.top + 30, 26, 140), i * 140);
    }
    completoAntes = completo;
  };

  let redibujarLuego = false;
  const dibujar = () => {
    if (arrastre && arrastre.activo) { redibujarLuego = true; return; }
    const g = gdatos();
    $('fecha-larga').textContent = new Intl.DateTimeFormat('es', {timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long'}).format(new Date(fecha + 'T12:00:00Z'));
    pintarSelector();
    const h = Number(new Intl.DateTimeFormat('en-GB', {timeZone: ZONA, hour: '2-digit', hour12: false}).format(new Date()));
    $('saludo').textContent = (h < 12 ? 'Buen día' : h < 19 ? 'Buenas tardes' : 'Buenas noches') + ', Lucho';
    $('resumen').hidden = !(g && g.resumen) || vista !== 'hoy';
    if (g && g.resumen) $('resumen').textContent = g.resumen;
    const ent = entradas();
    const otr = otras();
    dibujarVistas(ent, otr);
    dibujarCentro(ent, otr);
    dibujarDerecha(otr);
    dibujarStats();
    const gen = datos && datos.google && datos.google.generado_at ? 'Mails y agenda de las ' + hora(datos.google.generado_at) : 'Mails y agenda: se cargan a las 6:40';
    $('estado').textContent = gen + (actualizado ? ' · Actualizado a las ' + hora(actualizado) : '');
  };

  // ---- Selector de fechas: ver lo de otro día (‹ › o tocando la fecha) ----
  const pintarSelector = () => {
    const hoy = hoyPY();
    const otro = fecha !== hoy;
    $('f-hoy').hidden = !otro;
    $('fsel').classList.toggle('otro', otro);
    $('fsel').classList.toggle('futuro', fecha > hoy);
    $('f-input').value = fecha;
    document.body.classList.toggle('otro-dia', otro);
  };
  const irA = (f) => {
    if (!f || !/^\d{4}-\d{2}-\d{2}$/.test(f)) return;
    fechaSel = f === hoyPY() ? null : f;
    fecha = f;
    $('fecha-larga').textContent = '…';
    try { if (navigator.vibrate) navigator.vibrate(8); } catch (e) { /* nada */ }
    cargar();
  };
  $('f-ant').addEventListener('click', () => irA(sumarDias(fecha, -1)));
  $('f-sig').addEventListener('click', () => irA(sumarDias(fecha, 1)));
  $('f-hoy').addEventListener('click', () => irA(hoyPY()));
  $('f-input').addEventListener('change', () => irA($('f-input').value));
  $('fecha-larga').addEventListener('click', (ev) => {
    const i = $('f-input');
    ev.preventDefault();
    try { if (i.showPicker) { i.showPicker(); return; } } catch (e) { /* sigue abajo */ }
    i.focus(); i.click();
  });

  let pedidoN = 0;
  const cargar = async () => {
    if (fechaSel === hoyPY()) fechaSel = null;
    fecha = fechaSel || hoyPY();
    if (window.miDiaFecha !== fecha) {
      window.miDiaFecha = fecha; // lo leen hábitos, comidas y minutos
      document.dispatchEvent(new CustomEvent('mi-dia-fecha', {detail: fecha}));
    }
    const n = ++pedidoN;
    const [{data, error}, orden] = await Promise.all([sb.rpc('mi_dia_hoy', {p_fecha: fecha}), sb.rpc('mi_dia_orden_leer')]);
    if (n !== pedidoN) return; // ya se pidió otro día
    if (!orden.error && orden.data) ordenMan = orden.data;
    if (error) {
      if (/sin_acceso/.test(error.message || '')) return mostrar('sinacceso');
      alertar('No se pudo cargar: ' + error.message);
      return;
    }
    datos = data || {};
    hechos = new Set(datos.hechos || []);
    actualizado = new Date();
    dibujar();
  };

  // ---- Mover tarjetas: mantener apretado y arrastrar (celu, tablet y compu) ----
  // La tarjeta se levanta y sigue al dedo; las demás se corren con animación para abrirle lugar.
  const ESPERA = 350; // ms apretado antes de poder mover
  const SUAVE = 'transform .26s cubic-bezier(.2,.8,.2,1)';
  let arrastre = null;
  let ultimoToque = 0;
  const listaEl = $('lista');
  const hermanos = (it) => [...listaEl.querySelectorAll('.item.movible')].filter((e) => e.dataset.grupo === it.dataset.grupo);
  // Vibración cortita: Android con vibrate; iPhone (iOS 18+) con el truco del interruptor nativo
  let hapticoIOS = null;
  const vibrar = (fuerte) => {
    try { if (navigator.vibrate) { navigator.vibrate(fuerte ? 18 : 8); return; } } catch (e) { /* nada */ }
    try {
      if (!hapticoIOS) {
        const lab = document.createElement('label');
        const sw = document.createElement('input');
        sw.type = 'checkbox';
        sw.setAttribute('switch', '');
        lab.append(sw);
        lab.style.display = 'none';
        lab.setAttribute('aria-hidden', 'true');
        document.head.append(lab);
        hapticoIOS = lab;
      }
      hapticoIOS.click();
    } catch (e) { /* sin vibración */ }
  };
  const empezar = (ev, x, y) => {
    const it = ev.target.closest && ev.target.closest('.item.movible');
    if (!it || !listaEl.contains(it) || arrastre) return;
    if (ev.target.closest('input,button,a,label,summary,select,textarea,.adj-tira')) return;
    if (hermanos(it).length < 2) return;
    it.classList.add('presionando');
    arrastre = {it, x0: x, y0: y, x, y, activo: false, timer: setTimeout(activar, ESPERA)};
  };
  function activar() {
    if (!arrastre) return;
    const a = arrastre, it = a.it;
    a.activo = true;
    a.lista = hermanos(it);
    a.ini = a.lista.indexOf(it);
    a.pos = a.ini;
    a.alto = it.offsetHeight;
    a.scroll0 = window.scrollY;
    // centros originales de cada tarjeta (en coordenadas de la página)
    a.centros = a.lista.map((e) => { const r = e.getBoundingClientRect(); return r.top + window.scrollY + r.height / 2; });
    a.antes = a.lista.map((e) => e.dataset.clave).join('|');
    a.lista.forEach((e) => { if (e !== it) e.style.transition = SUAVE; });
    it.classList.remove('presionando');
    it.classList.add('arrastrando');
    // se levanta con un pequeño rebote
    it.style.transition = 'transform .22s cubic-bezier(.34,1.56,.64,1), box-shadow .22s ease';
    it.style.transform = 'translate3d(0,0,0) scale(1.035)';
    setTimeout(() => { if (arrastre === a) it.style.transition = 'box-shadow .22s ease'; }, 220);
    document.body.classList.add('ordenando');
    vibrar(true);
    try { const sel = window.getSelection(); if (sel) sel.removeAllRanges(); } catch (e) { /* nada */ }
    bucle();
  }
  // Dónde caería según la posición del dedo, y correr las demás para abrir el hueco
  const pintarArrastre = () => {
    const a = arrastre;
    const dy = a.y - a.y0 + (window.scrollY - a.scroll0);
    const dx = (a.x - a.x0) * 0.12; // apenas acompaña de costado, como las apps nativas
    a.it.style.transform = 'translate3d(' + dx + 'px,' + dy + 'px,0) scale(1.035)';
    const centro = a.centros[a.ini] + dy;
    let pos = a.ini;
    a.lista.forEach((e, i) => {
      if (i === a.ini) return;
      let corr = 0;
      if (i > a.ini && centro > a.centros[i]) { corr = -a.alto; pos++; }
      else if (i < a.ini && centro < a.centros[i]) { corr = a.alto; pos--; }
      const t = corr ? 'translate3d(0,' + corr + 'px,0)' : '';
      if (e.style.transform !== t) e.style.transform = t;
    });
    if (pos !== a.pos) { a.pos = pos; vibrar(false); }
  };
  // Si llevás la tarjeta cerca del borde de la pantalla, la lista se desplaza sola
  function bucle() {
    if (!arrastre || !arrastre.activo) return;
    const y = arrastre.y, borde = 90, h = window.innerHeight;
    // solo si ya moviste el dedo hacia ese borde (así no se desplaza apenas la levantás)
    const subiendo = arrastre.y0 - y > 30, bajando = y - arrastre.y0 > 30;
    const v = y < borde && subiendo ? -Math.ceil((borde - y) / 5) : y > h - borde && bajando ? Math.ceil((y - (h - borde)) / 5) : 0;
    if (v) { window.scrollBy(0, v); pintarArrastre(); }
    requestAnimationFrame(bucle);
  }
  let cuadro = 0;
  const mover = (ev, x, y) => {
    if (!arrastre) return;
    if (!arrastre.activo) { if (Math.hypot(x - arrastre.x0, y - arrastre.y0) > 10) terminar(false); return; }
    if (ev.type === 'touchmove' && !ev.cancelable) { terminar(false); return; }
    ev.preventDefault();
    arrastre.x = x;
    arrastre.y = y;
    if (!cuadro) cuadro = requestAnimationFrame(() => { cuadro = 0; if (arrastre && arrastre.activo) pintarArrastre(); });
  };
  const limpiar = (lista) => lista.forEach((e) => { e.style.transition = 'none'; e.style.transform = ''; });
  const terminar = (guardar) => {
    if (!arrastre) return;
    const a = arrastre;
    clearTimeout(a.timer);
    arrastre = null;
    a.it.classList.remove('presionando');
    document.body.classList.remove('ordenando');
    if (!a.activo) { if (redibujarLuego) { redibujarLuego = false; setTimeout(dibujar, 0); } return; }
    if (cuadro) { cancelAnimationFrame(cuadro); cuadro = 0; }
    if (guardar) { arrastre = a; pintarArrastre(); arrastre = null; } // tomar la última posición del dedo
    const destino = guardar ? a.pos : a.ini;
    // cuánto tiene que bajar o subir la tarjeta para caer justo en su lugar
    let fin = 0;
    if (destino > a.ini) for (let i = a.ini + 1; i <= destino; i++) fin += a.lista[i].offsetHeight;
    else for (let i = destino; i < a.ini; i++) fin -= a.lista[i].offsetHeight;
    if (destino === a.ini) a.lista.forEach((e) => { if (e !== a.it) e.style.transform = ''; });
    a.it.style.transition = 'transform .3s cubic-bezier(.2,.9,.25,1.12), box-shadow .3s ease';
    a.it.style.transform = 'translate3d(0,' + fin + 'px,0) scale(1)';
    a.it.classList.remove('arrastrando');
    a.it.classList.add('aterrizando');
    vibrar(false);
    // que el clic de soltar no abra ni marque nada
    const frenarClic = (e) => { e.stopPropagation(); e.preventDefault(); };
    document.addEventListener('click', frenarClic, true);
    setTimeout(() => document.removeEventListener('click', frenarClic, true), 60);
    setTimeout(() => {
      // acomodar el orden real en la página sin que se note el salto
      limpiar(a.lista);
      if (destino !== a.ini) {
        const otros = a.lista.filter((e) => e !== a.it);
        if (destino >= otros.length) otros[otros.length - 1].after(a.it); else otros[destino].before(a.it);
      }
      a.it.classList.remove('aterrizando');
      a.it.classList.add('soltada');
      setTimeout(() => a.it.classList.remove('soltada'), 500);
      requestAnimationFrame(() => a.lista.forEach((e) => { e.style.transition = ''; }));
      const claves = hermanos(a.it).map((e) => e.dataset.clave);
      if (guardar && claves.join('|') !== a.antes) guardarOrden(claves);
      if (redibujarLuego) { redibujarLuego = false; setTimeout(dibujar, 0); }
    }, 310);
  };
  const guardarOrden = async (claves) => {
    const usadas = claves.map((c) => ordenMan[c]).filter((v) => v != null).sort((a, b) => a - b);
    const distintas = new Set(usadas).size === usadas.length;
    const pos = usadas.length === claves.length && distintas ? usadas : claves.map((_, i) => (usadas.length ? usadas[0] : 1000) + i);
    const items = claves.map((c, i) => ({clave: c, pos: pos[i]}));
    items.forEach((x) => { ordenMan[x.clave] = x.pos; });
    const {error} = await sb.rpc('mi_dia_orden_guardar', {p_items: items});
    if (error) alertar('No se pudo guardar el orden: ' + error.message);
  };
  // Táctil (celu y tablet)
  listaEl.addEventListener('touchstart', (ev) => { ultimoToque = Date.now(); if (ev.touches.length === 1) empezar(ev, ev.touches[0].clientX, ev.touches[0].clientY); else terminar(false); }, {passive: true});
  document.addEventListener('touchmove', (ev) => { if (arrastre) mover(ev, ev.touches[0].clientX, ev.touches[0].clientY); }, {passive: false});
  document.addEventListener('touchend', () => { ultimoToque = Date.now(); terminar(true); });
  document.addEventListener('touchcancel', () => terminar(false));
  // Mouse (compu)
  listaEl.addEventListener('mousedown', (ev) => { if (ev.button !== 0 || Date.now() - ultimoToque < 800) return; empezar(ev, ev.clientX, ev.clientY); });
  document.addEventListener('mousemove', (ev) => { if (arrastre) mover(ev, ev.clientX, ev.clientY); });
  document.addEventListener('mouseup', () => terminar(true));
  // Que el mantener apretado no abra el menú del sistema ni seleccione texto
  listaEl.addEventListener('contextmenu', (ev) => { if (arrastre) ev.preventDefault(); });
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && arrastre && arrastre.activo) terminar(false); });

  // ---- Historial de un día ----
  const ayer = () => sumarDias(hoyPY(), -1);
  const dibujarHist = (box, lista, vacioTxt, sub) => {
    if (!lista.length) return vacio(box, vacioTxt);
    box.replaceChildren(...lista.map((x) => {
      const it = item(x.texto, [sub(x)]);
      it.classList.add(x.ambito === 'bes' ? 'de-bes' : 'de-personal');
      return it;
    }));
  };
  const tipoTxt = (t) => (t === 'recordatorio' ? 'Recordatorio' : t === 'idea' ? 'Idea' : 'Pendiente');
  const ambTxt = (a) => (a === 'bes' ? ' · BES' : '');
  const cargarHist = async () => {
    if (!$('hist-fecha').value) $('hist-fecha').value = ayer();
    $('hist-fecha').max = hoyPY();
    const f = $('hist-fecha').value;
    $('hist-titulo').textContent = 'Historial del ' + diaSemana(f) + ' ' + diaMes(f);
    $('hist-t-sin').textContent = f === hoyPY() ? 'Todavía sin hacer' : 'Quedó sin hacer';
    const {data, error} = await sb.rpc('mi_dia_historial', {p_fecha: f});
    if (error) { vacio($('hist-hechas'), 'No se pudo cargar: ' + error.message); return; }
    const d = data || {};
    const filtro = (l) => (l || []).filter((x) => ambOk(x.ambito));
    dibujarHist($('hist-hechas'), filtro(d.hechas), 'Nada marcado como hecho.', (x) => tipoTxt(x.tipo) + ambTxt(x.ambito) + (x.hora ? ' · a las ' + x.hora : '') + (x.repite ? ' · 🔁' : ''));
    dibujarHist($('hist-sin'), filtro(d.sin_hacer), 'No quedó nada sin hacer.', (x) => tipoTxt(x.tipo) + ambTxt(x.ambito) + (x.repite ? ' · 🔁' : (x.desde < f ? ' · arrastrado desde el ' + diaMes(x.desde) : '')));
    dibujarHist($('hist-desc'), filtro(d.descartadas), 'Nada descartado.', (x) => tipoTxt(x.tipo) + ambTxt(x.ambito) + (x.hora ? ' · a las ' + x.hora : ''));
  };
  $('hist-fecha').addEventListener('change', cargarHist);

  // ---- Reloj e interruptor de BES ----
  const tic = () => { $('hora-grande').textContent = new Intl.DateTimeFormat('es', {timeZone: ZONA, hour: '2-digit', minute: '2-digit', hour12: false}).format(new Date()); };
  tic();
  setInterval(tic, 15 * 1000);
  try { if (localStorage.getItem('mi-dia-ver-bes') === '0') $('ver-bes').checked = false; } catch (e) { /* sin almacenamiento */ }
  $('ver-bes').addEventListener('change', aplicarBes);
  document.querySelectorAll('#seg-amb button').forEach((b) => b.addEventListener('click', () => { ambito = b.dataset.amb; guardarPref('mi-dia-ambito', ambito); aplicarBes(); }));
  $('buscar').addEventListener('input', () => { busca = $('buscar').value.trim().toLowerCase(); if (datos) dibujar(); });
  $('ver-ideas').addEventListener('click', () => { vista = 'idea'; guardarPref('mi-dia-vista', 'idea'); dibujar(); });
  $('ver-pro').addEventListener('click', () => { vista = 'pro'; guardarPref('mi-dia-vista', 'pro'); dibujar(); });
  document.addEventListener('keydown', (ev) => { if (ev.key === '/' && document.activeElement.tagName !== 'INPUT') { ev.preventDefault(); $('buscar').focus(); } });
  aplicarBes();


  // ---- Avisos push (iPhone: la app tiene que estar agregada a la pantalla de inicio, iOS 16.4+) ----
  const VAPID = 'BOjxPIWvSqhunBgk2lo2MayT-1x6xovLoSUgGoeKht-HVZzJlO7SUYzdUJEzum8wgJBX6Q2QWVbga1lBh-wnY3g';
  const b64aBytes = (b) => { const p = '='.repeat((4 - (b.length % 4)) % 4); const r = atob((b + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(r, (c) => c.charCodeAt(0)); };
  const esIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const instalada = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const pushPosible = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  let swReg = null;
  const pintarAvisos = (on) => {
    const b = $('btn-avisos');
    b.classList.toggle('activo', on);
    b.textContent = on ? '🔔 Avisos ✓' : '🔔 Avisos';
    b.title = on ? 'Avisos activados en este dispositivo. Tocá para mandar uno de prueba.' : 'Activar avisos en este dispositivo';
  };
  const revisarAvisos = async () => {
    if (!pushPosible) return pintarAvisos(false);
    try {
      swReg = await navigator.serviceWorker.register('sw.js');
      const sub = await swReg.pushManager.getSubscription();
      pintarAvisos(!!sub && Notification.permission === 'granted');
      if (sub && Notification.permission === 'granted') guardarSub(sub);
    } catch (e) { pintarAvisos(false); }
  };
  const guardarSub = async (sub) => {
    const j = sub.toJSON();
    const {error} = await sb.rpc('mi_dia_push_alta', {p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth, p_ua: navigator.userAgent});
    return error;
  };
  $('btn-avisos').addEventListener('click', async () => {
    if (!pushPosible || (esIOS && !instalada)) {
      alertar(esIOS ? 'Para recibir avisos en el iPhone: en Safari tocá Compartir → "Agregar a inicio", abrí Mi día desde ese ícono y tocá 🔔 Avisos.' : 'Este navegador no permite avisos.');
      $('estado').scrollIntoView({behavior: 'smooth', block: 'center'});
      return;
    }
    try {
      if (!swReg) swReg = await navigator.serviceWorker.register('sw.js');
      let sub = await swReg.pushManager.getSubscription();
      if (sub && Notification.permission === 'granted') {
        const {error} = await sb.rpc('mi_dia_push_prueba');
        alertar(error ? 'No se pudo mandar la prueba: ' + error.message : 'Te mandé un aviso de prueba 🔔');
        return;
      }
      const permiso = await Notification.requestPermission();
      if (permiso !== 'granted') { alertar('No diste permiso para avisos. Se puede activar en Ajustes → Notificaciones → Mi día.'); return; }
      sub = await swReg.pushManager.subscribe({userVisibleOnly: true, applicationServerKey: b64aBytes(VAPID)});
      const error = await guardarSub(sub);
      if (error) { alertar('No se pudo guardar la suscripción: ' + error.message); return; }
      pintarAvisos(true);
      const {error: e2} = await sb.rpc('mi_dia_push_prueba');
      alertar(e2 ? 'Avisos activados.' : 'Avisos activados. Te mandé uno de prueba 🔔');
    } catch (e) { alertar('No se pudieron activar los avisos: ' + (e.message || e)); }
  });

  // ---- Login ----
  const mostrar = (cual) => {
    $('cargando-inicial').hidden = true;
    ['login', 'enviado', 'sinacceso', 'tablero'].forEach((p) => { $('p-' + p).hidden = p !== cual; });
  };
  let arrancado = false;
  const entrar = (session) => {
    $('usuario-2').textContent = session.user.email || '';
    mostrar('tablero');
    if (arrancado) return;
    arrancado = true;
    cargar();
    revisarAvisos();
    setInterval(() => { if (!document.hidden) cargar(); }, 5 * 60 * 1000);
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && actualizado && Date.now() - actualizado > 60 * 1000) cargar();
    });
  };
  let emailPendiente = '';
  $('form-login').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const email = $('email').value.trim().toLowerCase();
    const btn = $('btn-login');
    $('login-error').hidden = true;
    btn.disabled = true; btn.textContent = 'Enviando…';
    const {error} = await sb.auth.signInWithOtp({email, options: {emailRedirectTo: location.origin + location.pathname, shouldCreateUser: true}});
    btn.disabled = false; btn.textContent = 'Enviarme el código';
    if (error) {
      $('login-error').textContent = /rate|limit|seconds/i.test(error.message) ? 'Esperá un minuto antes de pedir otro código.' : 'No se pudo enviar el código: ' + error.message;
      $('login-error').hidden = false;
      return;
    }
    emailPendiente = email;
    $('enviado-a').textContent = email;
    $('codigo').value = '';
    $('codigo-error').hidden = true;
    mostrar('enviado');
    $('codigo').focus();
  });
  $('form-codigo').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const btn = $('btn-codigo');
    $('codigo-error').hidden = true;
    btn.disabled = true; btn.textContent = 'Entrando…';
    const {error} = await sb.auth.verifyOtp({email: emailPendiente, token: $('codigo').value.replace(/\D/g, ''), type: 'email'});
    btn.disabled = false; btn.textContent = 'Entrar';
    if (error) {
      $('codigo-error').textContent = /expired|invalid/i.test(error.message) ? 'El código no es válido o ya venció. Pedí uno nuevo.' : 'No se pudo entrar: ' + error.message;
      $('codigo-error').hidden = false;
    }
  });
  $('otro-email').addEventListener('click', () => mostrar('login'));
  $('recargar').addEventListener('click', () => cargar());
  document.querySelectorAll('[data-salir]').forEach((b) => b.addEventListener('click', async () => { await sb.auth.signOut(); location.replace(location.pathname); }));
  sb.auth.onAuthStateChange((evento, session) => {
    if (session && (evento === 'SIGNED_IN' || evento === 'INITIAL_SESSION')) {
      if (/access_token=/.test(location.hash)) history.replaceState(null, '', location.pathname);
      setTimeout(() => entrar(session), 0);
    } else if (!session) {
      mostrar('login');
    }
  });
})();
