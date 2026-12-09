// Faltantes: diferencias entre la app de repartos y RH (clave faltantes_rh_diferencias de la captura de caja).
// Sirve para Jarvis BES y para Mi día. Solo aparece si hay diferencias y solo para Lucho (lo filtra la base).
(function () {
  const sb = window.supabase.createClient('https://xdwfnfsxnuvwwoxzwqne.supabase.co',
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inhkd2ZuZnN4bnV2d3dveHp3cW5lIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTg1NDQwMTUsImV4cCI6MjA3NDEyMDAxNX0.fBhtfAEEhd5FbfmE4aziLH-1zoHDmVPJWWZ5Lr-d4Mk',
    {auth: {persistSession: true, autoRefreshToken: false, detectSessionInUrl: false}});
  const enJarvis = !!document.getElementById('dash-root');
  const CASOS = {
    falta_en_rh: 'Vigente en la app y RH no lo tiene',
    falta_en_app: 'Vigente en RH y no se cargó desde la app',
    anulado_solo_en_app: 'Anulado en la app, RH lo sigue teniendo vigente',
    importe_distinto: 'Mismo movimiento, distinto importe',
    sin_numero_rh: 'Vigente en la app sin número de movimiento de RH',
  };
  const gs = new Intl.NumberFormat('es-PY', {maximumFractionDigits: 0});
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const pick = (x, ks) => { for (const k of ks) if (x[k] != null && x[k] !== '') return x[k]; return null; };
  const fechaCorta = (f) => { const m = String(f).match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? m[3] + '/' + m[2] : String(f); };
  const plata = (v) => (isFinite(Number(v)) ? 'Gs ' + gs.format(Number(v)) : String(v));

  const normalizar = (d) => {
    const out = {casos: {}, sin: [], info: ''};
    if (d == null) return out;
    if (typeof d === 'string') { try { d = JSON.parse(d); } catch (e) { return out; } }
    const lista = Array.isArray(d) ? d : Array.isArray(d.diferencias) ? d.diferencias : Array.isArray(d.items) ? d.items : null;
    if (lista) lista.forEach((x) => {
      const t = x && (x.tipo || x.caso || x.motivo);
      if (t === 'sin_consultar') out.sin.push(x);
      else if (t) (out.casos[t] = out.casos[t] || []).push(x);
    });
    if (!Array.isArray(d)) {
      const fuente = d.casos && typeof d.casos === 'object' && !Array.isArray(d.casos) ? d.casos : d;
      Object.keys(CASOS).forEach((k) => { if (Array.isArray(fuente[k]) && fuente[k].length) out.casos[k] = (out.casos[k] || []).concat(fuente[k]); });
      if (Array.isArray(d.sin_consultar)) out.sin = out.sin.concat(d.sin_consultar);
      const r = [];
      if (d.desde && d.hasta) r.push('Del ' + fechaCorta(d.desde) + ' al ' + fechaCorta(d.hasta));
      if (d.empleados_revisados != null) r.push((Array.isArray(d.empleados_revisados) ? d.empleados_revisados.length : d.empleados_revisados) + ' empleados revisados');
      out.info = r.join(' · ');
    }
    return out;
  };

  const nombreDe = (x) => (typeof x !== 'object' || !x ? String(x) : String(pick(x, ['empleado_nombre', 'empleado', 'nombre', 'funcionario', 'chofer', 'deudor']) || 'Sin nombre'));
  const detalleDe = (x, caso) => {
    if (typeof x !== 'object' || !x) return '';
    const partes = [];
    const rep = pick(x, ['cod_reparto', 'reparto']);
    if (rep != null) partes.push('reparto ' + rep);
    const f = pick(x, ['fecha', 'fecha_movimiento', 'fecha_faltante']);
    if (f) partes.push(fechaCorta(f));
    const app = pick(x, ['importe_app', 'importe', 'monto']);
    const rh = pick(x, ['importe_rh']);
    if (caso === 'importe_distinto' && (app != null || rh != null)) partes.push('app ' + (app != null ? plata(app) : '—') + ' · RH ' + (rh != null ? plata(rh) : '—'));
    else if (app != null) partes.push(plata(app));
    else if (rh != null) partes.push(plata(rh));
    const nro = pick(x, ['cod_movimiento', 'nro_movimiento_rh', 'numero_rh']);
    if (nro != null) partes.push('mov. ' + nro);
    const mot = x.motivo ? String(x.motivo) : '';
    const det = x.detalle ? String(x.detalle) : '';
    if (mot) partes.push(mot);
    if (det && det !== mot) partes.push(det);
    return partes.join(' · ');
  };

  // Lista de casos dentro de un contenedor
  const cuerpo = (n, claseFila, claseDet) => {
    const caja = el('div');
    Object.keys(CASOS).concat(Object.keys(n.casos).filter((k) => !CASOS[k])).forEach((k) => {
      const items = n.casos[k];
      if (!items || !items.length) return;
      const g = el('div', 'rh-grupo');
      g.append(el('b', 'rh-caso', (CASOS[k] || k) + ' (' + items.length + ')'));
      items.forEach((x) => {
        const f = el('div', claseFila);
        f.append(el('span', null, nombreDe(x)));
        const d = detalleDe(x, k);
        if (d) f.append(el('small', claseDet, d));
        g.append(f);
      });
      caja.append(g);
    });
    if (n.sin.length) {
      caja.append(el('p', 'rh-sin', 'RH no contestó por: ' + n.sin.map((x) => nombreDe(x) + (x && x.motivo ? ' (' + x.motivo + ')' : '')).join(', ') + '. No se dan por buenos.'));
    }
    return caja;
  };

  const estilo = () => {
    if (document.getElementById('rh-estilo')) return;
    const s = document.createElement('style');
    s.id = 'rh-estilo';
    s.textContent = enJarvis
      ? '.rh-panel{margin-bottom:14px}.rh-grupo{display:flex;flex-direction:column;gap:6px;margin:10px 0}.rh-caso{font-size:14px}.rh-fila{display:flex;flex-direction:column;gap:1px;padding:6px 0;border-bottom:1px solid rgba(0,0,0,.08)}.rh-fila small{opacity:.75}.rh-sin{font-size:13px;opacity:.8;margin:8px 0 0}' +
        '.tf-filtros{display:flex;flex-direction:column;gap:6px;margin:6px 0 14px;padding:10px 12px;border:1px solid rgba(0,0,0,.08);border-radius:10px;background:rgba(45,53,134,.03)}' +
        '.tf-chips{display:flex;flex-wrap:wrap;gap:6px}.tf-dias{display:flex;flex-wrap:wrap;align-items:center;gap:8px}' +
        '.tf-chip{min-height:34px;padding:4px 10px;border:1px solid rgba(45,53,134,.3);border-radius:999px;background:#fff;color:#2d3586;font:inherit;font-size:13px;cursor:pointer;touch-action:manipulation}' +
        '.tf-chip[aria-pressed=true]{background:#2d3586;color:#fff;border-color:#2d3586}.tf-chip:disabled,.tf-dias input:disabled{opacity:.45;cursor:not-allowed}'
      : '.rh-card{--rh:var(--rojo,#ff5f7e);position:relative;display:flex;flex-direction:column;gap:6px;padding:14px 16px 14px 18px;border:1px solid rgba(255,95,126,.5);background:linear-gradient(160deg,rgba(255,95,126,.12),rgba(124,92,255,.05));color:var(--fg);cursor:pointer;clip-path:polygon(0 0,calc(100% - 12px) 0,100% 12px,100% 100%,12px 100%,0 calc(100% - 12px));animation:rh-late 2.6s ease-in-out infinite;touch-action:manipulation;-webkit-tap-highlight-color:transparent}' +
        '.rh-card::before{content:"";position:absolute;left:0;top:0;width:3px;height:100%;background:var(--rh);box-shadow:0 0 12px var(--rh)}' +
        '@keyframes rh-late{50%{box-shadow:0 0 22px rgba(255,95,126,.35)}}' +
        '.rh-cab{display:flex;justify-content:space-between;gap:10px;font-family:var(--mono);font-size:11px;letter-spacing:.18em;color:var(--rh);font-weight:700}' +
        '.rh-cab span:last-child::after{content:" ▾"}.rh-card.abierta .rh-cab span:last-child::after{content:" ▴"}' +
        '.rh-num{font-family:var(--mono);font-size:30px;font-weight:700;color:var(--rh);text-shadow:0 0 16px var(--rh);line-height:1.05}' +
        '.rh-num small{font-size:13px;color:var(--fg);text-shadow:none;font-weight:400;margin-left:8px}' +
        '.rh-det{display:none;flex-direction:column;gap:4px;font-size:13px}.rh-card.abierta .rh-det{display:flex}' +
        '.rh-grupo{display:flex;flex-direction:column;gap:4px;margin-top:8px;padding-top:8px;border-top:1px dashed var(--line2)}' +
        '.rh-caso{font-family:var(--mono);font-size:11.5px;color:var(--rh)}.rh-fila{display:flex;flex-direction:column}.rh-fila small{font-family:var(--mono);font-size:11px;color:var(--mut)}' +
        '.rh-sin{margin:8px 0 0;font-size:12px;color:var(--mut)}' +
        '@media (prefers-reduced-motion:reduce){.rh-card{animation:none}}';
    document.head.append(s);
  };

  let ultimo = null;
  let abierta = false;

  const pintarJarvis = (n, total, al) => {
    const res = document.getElementById('resumen');
    if (!res) return;
    let p = document.getElementById('rh-panel');
    if (!total && !n.sin.length) { if (p) p.remove(); return; }
    const nuevo = el('div', 'jb-panel jb-nota jb-mal rh-panel');
    nuevo.id = 'rh-panel';
    nuevo.append(el('h2', 'jb-h2 jb-mal', total ? 'Faltantes: ' + total + ' diferencia' + (total === 1 ? '' : 's') + ' con RH' : 'Faltantes: RH no contestó por algunos empleados'));
    nuevo.append(el('p', 'jb-ayuda', (n.info ? n.info + '. ' : '') + 'Faltantes del mes en curso, de empleados con faltante cargado en la app en los últimos 90 días. Captura de caja del ' + fechaCorta(al || '') + '.'));
    nuevo.append(cuerpo(n, 'rh-fila', null));
    if (p) p.replaceWith(nuevo); else res.prepend(nuevo);
  };

  const pintarMiDia = (n, total) => {
    const der = document.querySelector('#p-tablero .der');
    if (!der) return;
    const vieja = der.querySelector('.rh-card');
    const bes = document.getElementById('ver-bes');
    if ((!total && !n.sin.length) || (bes && !bes.checked)) { if (vieja) vieja.remove(); return; }
    const c = el('section', 'rh-card' + (abierta ? ' abierta' : ''));
    c.setAttribute('role', 'button');
    c.tabIndex = 0;
    const cab = el('div', 'rh-cab');
    cab.append(el('span', null, 'BES · FALTANTES VS RH'), el('span', null, 'VER'));
    const num = el('div', 'rh-num', String(total));
    num.append(el('small', null, total === 1 ? 'diferencia' : 'diferencias'));
    const det = el('div', 'rh-det');
    if (n.info) det.append(el('small', 'rh-sin', n.info));
    det.append(cuerpo(n, 'rh-fila', null));
    c.append(cab, num, det);
    const alternar = () => { abierta = c.classList.toggle('abierta'); };
    c.onclick = alternar;
    c.onkeydown = (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); alternar(); } };
    if (vieja) vieja.replaceWith(c);
    else { const pl = der.querySelector('.pl-card'); if (pl) pl.after(c); else der.prepend(c); }
  };

  const pintar = () => {
    if (!ultimo) return;
    estilo();
    const n = normalizar(ultimo.datos);
    const total = Object.values(n.casos).reduce((a, l) => a + l.length, 0);
    if (enJarvis) pintarJarvis(n, total, ultimo.fecha); else pintarMiDia(n, total);
  };

  const cargar = async () => {
    const {data, error} = await sb.rpc('bes_faltantes_rh');
    if (error) return;
    ultimo = data || {datos: null};
    pintar();
  };

  // Jarvis: las anulaciones pendientes ahora son solo las pedidas el día anterior (como en Mi día)
  if (enJarvis) {
    const ayuda = document.querySelector('#caja-anulaciones > p.jb-ayuda');
    if (ayuda) ayuda.textContent = 'Facturas de Retornables con anulación pedida por el chofer el día anterior (los lunes, también las del sábado) y todavía sin resolver, según la última captura de caja de este día. «Para revisar» son las que quedaron anuladas en Bes Entregas pero no en Infinita, las rechazadas y las que no se pudieron verificar en Infinita.';
  }


  // ---- Jarvis, pestaña Caja: transferencias de los repartos (clave transferencias_repartos) ----
  // Filtros: uno o varios repartos, y un rango de días (si la app manda el detalle por día en repartos[].por_dia).
  const gsJb = (v) => 'Gs. ' + gs.format(Math.round(Number(v) || 0));
  const ESTADOS = [
    ['sin_cargar', 'Sin comprobante cargado'],
    ['por_aprobar', 'Por aprobar'],
    ['rechazadas', 'Rechazadas'],
    ['aprobadas', 'Aprobadas'],
    ['aprobadas_en_fecha', 'Aprobadas este día'],
  ];
  const cant = (r, k) => Number((r && r[k] && r[k].cantidad) || 0);
  const tf = {datos: null, fecha: null, reps: new Set(), desde: '', hasta: ''};
  let transfPedido = 0;

  // Detalle por día de un reparto: acepta "dias" o "por_dia", y cada estado como
  // {cantidad, monto}, como campos sueltos (sin_cargar_cantidad) o en cantidades/montos.
  const diasDe = (r) => (Array.isArray(r.dias) ? r.dias : Array.isArray(r.por_dia) ? r.por_dia : null);
  const valorDia = (d, k) => {
    if (d[k] && typeof d[k] === 'object') return {cantidad: Number(d[k].cantidad) || 0, monto: Number(d[k].monto) || 0};
    if (d[k + '_cantidad'] != null || d[k + '_monto'] != null) return {cantidad: Number(d[k + '_cantidad']) || 0, monto: Number(d[k + '_monto']) || 0};
    if (d.cantidades || d.montos) return {cantidad: Number((d.cantidades || {})[k]) || 0, monto: Number((d.montos || {})[k]) || 0};
    if (typeof d[k] === 'number') return {cantidad: d[k], monto: 0};
    return {cantidad: 0, monto: 0};
  };
  const fechaDia = (d) => String(d.fecha || d.dia || '').slice(0, 10);

  // Suma los estados de un reparto (o de sus días dentro del rango)
  const sumarRep = (r) => {
    const out = {cod_reparto: r.cod_reparto, linea: r.linea};
    const lista = diasDe(r);
    const dias = lista && (tf.desde || tf.hasta)
      ? lista.filter((d) => { const f = fechaDia(d); return (!tf.desde || f >= tf.desde) && (!tf.hasta || f <= tf.hasta); }) : null;
    ESTADOS.forEach(([k]) => {
      if (!dias) { out[k] = r[k] || {}; return; }
      const vals = dias.map((d) => ({f: fechaDia(d), v: valorDia(d, k)}));
      const fechas = vals.filter((x) => x.v.cantidad).map((x) => x.f).sort();
      out[k] = {
        cantidad: vals.reduce((a, x) => a + x.v.cantidad, 0),
        monto: vals.reduce((a, x) => a + x.v.monto, 0),
        desde: fechas[0] || null,
      };
    });
    return out;
  };

  const renderTransf = () => {
    const res = document.getElementById('tf-resultado');
    if (!res) return;
    const t = tf.datos;
    const todos = Array.isArray(t.repartos) ? t.repartos : [];
    const reps = todos.filter((r) => !tf.reps.size || tf.reps.has(String(r.cod_reparto))).map(sumarRep);
    const tot = {};
    ESTADOS.forEach(([k]) => {
      const desdes = reps.map((r) => r[k] && r[k].desde).filter(Boolean).sort();
      tot[k] = {cantidad: reps.reduce((a, r) => a + cant(r, k), 0), monto: reps.reduce((a, r) => a + Number((r[k] && r[k].monto) || 0), 0), desde: desdes[0] || null};
    });
    res.replaceChildren();
    const stats = el('div', 'jb-stats');
    ESTADOS.forEach(([k, nombre]) => {
      if (k === 'aprobadas_en_fecha' && (tf.desde || tf.hasta)) return;
      const x = tot[k];
      const st = el('div', 'jb-stat');
      st.append(el('span', 'jb-k', nombre), el('b', 'jb-v', gs.format(x.cantidad)),
        el('span', 'jb-k', gsJb(x.monto) + (x.desde && k !== 'aprobadas_en_fecha' ? ' · la más vieja del ' + fechaCorta(x.desde) : '')));
      stats.append(st);
    });
    res.append(stats);
    const filtro = [];
    if (tf.reps.size) filtro.push(tf.reps.size === 1 ? 'reparto R' + [...tf.reps][0] : tf.reps.size + ' repartos');
    if (tf.desde && tf.hasta) filtro.push(tf.desde === tf.hasta ? 'el ' + fechaCorta(tf.desde) : 'del ' + fechaCorta(tf.desde) + ' al ' + fechaCorta(tf.hasta));
    else if (tf.desde) filtro.push('desde el ' + fechaCorta(tf.desde));
    else if (tf.hasta) filtro.push('hasta el ' + fechaCorta(tf.hasta));
    res.append(el('p', 'jb-ayuda', (filtro.length ? 'Filtrado: ' + filtro.join(', ') + '. ' : '') + 'Solo repartos de circuito completo, sin lo archivado' + (t.desde ? ', desde el ' + fechaCorta(t.desde) : '') + '. «Aprobadas» incluye validadas y contabilizadas. Las anuladas no cuentan.'));
    const top = (k, n) => reps.filter((r) => cant(r, k) > 0).sort((a, b) => cant(b, k) - cant(a, k)).slice(0, n);
    const lista = (titulo, filas, k) => {
      if (!filas.length || reps.length < 3) return;
      res.append(el('h3', 'jb-h3', titulo));
      res.append(el('p', 'jb-ayuda', filas.map((r) => 'R' + r.cod_reparto + ' (' + cant(r, k) + ')').join(' · ')));
    };
    lista('Más por aprobar', top('por_aprobar', 7), 'por_aprobar');
    lista('Casi no cargan comprobantes', top('sin_cargar', 7), 'sin_cargar');
    if (!reps.length) return;
    const d = el('details', 'jb-rep');
    if (tf.reps.size) d.open = true;
    const sum = el('summary', 'jb-rep-cab');
    const id = el('span', 'jb-rep-id');
    id.append(el('span', 'jb-rep-num', tf.reps.size ? 'Repartos elegidos' : 'Todos los repartos'), el('span', 'jb-rep-chofer', reps.length + ' repartos'));
    sum.append(id, el('span', 'jb-rep-chofer', 'Ver'));
    const cuerpoT = el('div', 'jb-rep-cuerpo');
    const envT = el('div', 'jb-tabla-caja');
    const tabla = el('table', 'jb-tabla');
    const thead = el('thead');
    const trh = el('tr');
    trh.append(el('th', null, 'Reparto'));
    const cols = ESTADOS.filter(([k]) => !(k === 'aprobadas_en_fecha' && (tf.desde || tf.hasta)));
    cols.forEach(([k]) => trh.append(el('th', 'jb-num', {sin_cargar: 'Sin cargar', por_aprobar: 'Por aprobar', rechazadas: 'Rechazadas', aprobadas: 'Aprobadas', aprobadas_en_fecha: 'Aprob. este día'}[k])));
    thead.append(trh);
    const tbody = el('tbody');
    reps.slice().sort((a, b) => cant(b, 'por_aprobar') - cant(a, 'por_aprobar') || cant(b, 'sin_cargar') - cant(a, 'sin_cargar')).forEach((r) => {
      const tr = el('tr');
      tr.append(el('td', null, 'R' + r.cod_reparto + (r.linea ? ' · ' + r.linea : '')));
      cols.forEach(([k]) => {
        const x = r[k] || {};
        const td = el('td', 'jb-num', gs.format(Number(x.cantidad) || 0));
        if (x.monto) td.title = gsJb(x.monto) + (x.desde ? ' · desde ' + fechaCorta(x.desde) : '');
        tr.append(td);
      });
      tbody.append(tr);
    });
    tabla.append(thead, tbody);
    envT.append(tabla);
    cuerpoT.append(envT, el('p', 'jb-ayuda', 'Cantidad de transferencias. Pasá el mouse por un número para ver el monto y la fecha de la más vieja.'));
    d.append(sum, cuerpoT);
    res.append(d);
  };

  const filtrosTransf = () => {
    const t = tf.datos;
    const todos = (Array.isArray(t.repartos) ? t.repartos : []).map((r) => String(r.cod_reparto)).sort((a, b) => Number(a) - Number(b) || a.localeCompare(b));
    // si un reparto elegido ya no está, se saca del filtro
    [...tf.reps].forEach((c) => { if (!todos.includes(c)) tf.reps.delete(c); });
    const caja = el('div', 'tf-filtros');
    caja.append(el('span', 'jb-k', 'Repartos'));
    const chips = el('div', 'tf-chips');
    const btnTodos = el('button', 'tf-chip', 'Todos');
    btnTodos.type = 'button';
    btnTodos.setAttribute('aria-pressed', tf.reps.size ? 'false' : 'true');
    btnTodos.onclick = () => { tf.reps.clear(); filtrosTransf(); renderTransf(); };
    chips.append(btnTodos);
    todos.forEach((c) => {
      const b = el('button', 'tf-chip', 'R' + c);
      b.type = 'button';
      b.setAttribute('aria-pressed', tf.reps.has(c) ? 'true' : 'false');
      b.onclick = () => { if (tf.reps.has(c)) tf.reps.delete(c); else tf.reps.add(c); filtrosTransf(); renderTransf(); };
      chips.append(b);
    });
    caja.append(chips);
    const hayDias = (t.repartos || []).some((r) => !!diasDe(r));
    caja.append(el('span', 'jb-k', 'Días'));
    const dias = el('div', 'tf-dias');
    const inp = (valor, al, etiqueta) => {
      const i = el('input', 'jb-date');
      i.type = 'date';
      i.value = valor;
      i.disabled = !hayDias;
      i.setAttribute('aria-label', etiqueta);
      i.onchange = () => { al(i.value); renderTransf(); };
      return i;
    };
    const limpiar = el('button', 'tf-chip', 'Todos los días');
    limpiar.type = 'button';
    limpiar.disabled = !hayDias;
    limpiar.setAttribute('aria-pressed', tf.desde || tf.hasta ? 'false' : 'true');
    limpiar.onclick = () => { tf.desde = ''; tf.hasta = ''; filtrosTransf(); renderTransf(); };
    dias.append(el('span', null, 'Del'), inp(tf.desde, (v) => { tf.desde = v; }, 'Desde'), el('span', null, 'al'), inp(tf.hasta, (v) => { tf.hasta = v; }, 'Hasta'), limpiar);
    caja.append(dias);
    if (!hayDias) caja.append(el('p', 'jb-ayuda', 'Para filtrar por día falta que la app de repartos mande el detalle por día de cada reparto.'));
    const viejo = document.querySelector('#caja-transferencias .tf-filtros');
    if (viejo) viejo.replaceWith(caja); else document.getElementById('tf-resultado').before(caja);
  };

  const pintarTransf = (t, fecha) => {
    const caja = document.getElementById('caja');
    if (!caja) return;
    estilo();
    let p = document.getElementById('caja-transferencias');
    if (!p) {
      p = el('div', 'jb-panel');
      p.id = 'caja-transferencias';
      const ref = document.getElementById('caja-repartos');
      if (ref) ref.before(p); else caja.append(p);
    }
    p.replaceChildren(el('h2', 'jb-h2', 'Transferencias de los repartos · circuito completo'));
    if (!t || !t.totales) {
      p.append(el('p', 'jb-ayuda', 'Todavía no hay datos de transferencias para el ' + fechaCorta(fecha) + '.'));
      return;
    }
    tf.datos = t;
    tf.fecha = fecha;
    const res = el('div');
    res.id = 'tf-resultado';
    p.append(res);
    filtrosTransf();
    renderTransf();
  };
  const cargarTransf = async () => {
    if (!enJarvis || !window.dash) return;
    const fecha = (window.dash.params() || {}).fecha;
    if (!fecha) return;
    const yo = ++transfPedido;
    const {data, error} = await sb.rpc('bes_transferencias', {p_fecha: fecha});
    if (yo !== transfPedido || error) return;
    pintarTransf(data && data.datos, fecha);
  };
  let ultimaFechaTransf = null;
  if (enJarvis && window.dash) window.dash.onData(() => {
    const f = (window.dash.params() || {}).fecha;
    if (f !== ultimaFechaTransf || !document.getElementById('caja-transferencias')) { ultimaFechaTransf = f; cargarTransf(); }
  });

  sb.auth.onAuthStateChange((ev, s) => { if (s) setTimeout(cargar, 300); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) cargar(); });
  document.addEventListener('change', (ev) => { if (ev.target && ev.target.id === 'ver-bes') setTimeout(pintar, 0); });
  if (enJarvis && window.dash) window.dash.onData(() => { if (!document.getElementById('rh-panel')) pintar(); });
  setInterval(() => { if (!document.hidden) { cargar(); cargarTransf(); } }, 5 * 60 * 1000);
  sb.auth.getSession().then(({data}) => { if (data && data.session) cargar(); });
})();
