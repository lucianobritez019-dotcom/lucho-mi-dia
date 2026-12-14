// Mi día: modo sin internet.
// - Guarda en el dispositivo la última respuesta de cada lectura (mi_dia_hoy, mi_dia_juego, etc.)
//   y la usa cuando no hay conexión.
// - Lo que se marca sin conexión (mi_dia_marcar, cerrar/descartar notas, orden) queda en una cola
//   en el dispositivo y se manda solo cuando vuelve internet. Mientras tanto, las lecturas ya
//   muestran esas marcas.
// - Si la sesión vence estando sin conexión, se sigue usando la guardada hasta que vuelva internet.
// Se carga justo después de supabase-js y antes de los demás scripts (los clientes toman el fetch al crearse).
(function () {
  const SB = 'https://xdwfnfsxnuvwwoxzwqne.supabase.co';
  const CLAVE_SESION = 'sb-xdwfnfsxnuvwwoxzwqne-auth-token';
  const PRE = 'midia-off:';
  const COLA = 'midia-off-cola';
  const ESCRITURAS = new Set(['mi_dia_marcar', 'mi_dia_nota_cerrar', 'mi_dia_nota_descartar', 'mi_dia_orden_guardar']);
  const SIN_CACHE = new Set(['mi_dia_push_alta', 'mi_dia_push_prueba', 'mi_dia_adjuntar', 'mi_dia_quitar_adjunto']);
  const MAX_ENTRADAS = 80;
  const fetchReal = window.fetch.bind(window);

  const ls = {
    get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => {
      try { localStorage.setItem(k, v); return true; } catch (e) {
        podar(MAX_ENTRADAS / 2);
        try { localStorage.setItem(k, v); return true; } catch (e2) { return false; }
      }
    },
    del: (k) => { try { localStorage.removeItem(k); } catch (e) { /* nada */ } },
  };
  const json = (t, def) => { try { return JSON.parse(t); } catch (e) { return def; } };

  // ---- Caché de lecturas ----
  const entradas = () => {
    const out = [];
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith(PRE)) { const v = json(localStorage.getItem(k), null); if (v) out.push({k, v}); }
      }
    } catch (e) { /* nada */ }
    return out;
  };
  const podar = (dejar) => {
    const todas = entradas().sort((a, b) => b.v.ts - a.v.ts);
    todas.slice(dejar).forEach((e) => ls.del(e.k));
  };
  const guardar = (clave, fn, texto) => {
    ls.set(PRE + clave, JSON.stringify({ts: Date.now(), fn, t: texto}));
    if (Math.random() < 0.1 && entradas().length > MAX_ENTRADAS) podar(MAX_ENTRADAS);
  };
  // La guardada para ese pedido; si es otro día sin guardar, la más nueva de la misma función
  // sin las marcas (que son de otro día).
  const buscar = (clave, fn) => {
    const v = json(ls.get(PRE + clave), null);
    if (v) return v.t;
    if (fn !== 'mi_dia_hoy' && fn !== 'mi_dia_juego') return null;
    const otra = entradas().filter((e) => e.v.fn === fn).sort((a, b) => b.v.ts - a.v.ts)[0];
    if (!otra) return null;
    const d = json(otra.v.t, null);
    if (d && typeof d === 'object' && Array.isArray(d.hechos)) d.hechos = [];
    return d ? JSON.stringify(d) : null;
  };

  // ---- Cola de lo marcado sin conexión ----
  const leerCola = () => json(ls.get(COLA), []) || [];
  const grabarCola = (c) => { if (c.length) ls.set(COLA, JSON.stringify(c)); else ls.del(COLA); };
  const encolar = (fn, path, cuerpo, headers) => {
    const c = leerCola();
    c.push({fn, path, cuerpo, apikey: headers.apikey || '', ts: Date.now()});
    grabarCola(c);
    pintar();
  };

  // Aplica lo que está en la cola sobre una lectura (así lo marcado sin conexión se ve marcado)
  const superponer = (fn, cuerpoPedido, texto) => {
    const cola = leerCola();
    if (!cola.length || (fn !== 'mi_dia_hoy' && fn !== 'mi_dia_juego' && fn !== 'mi_dia_orden_leer')) return texto;
    const d = json(texto, null);
    if (!d || typeof d !== 'object') return texto;
    const pedido = json(cuerpoPedido, {}) || {};
    cola.forEach((op) => {
      const a = json(op.cuerpo, {}) || {};
      if (op.fn === 'mi_dia_marcar' && Array.isArray(d.hechos) && a.p_fecha === pedido.p_fecha) {
        const s = new Set(d.hechos);
        if (a.p_hecho) s.add(a.p_clave); else s.delete(a.p_clave);
        d.hechos = [...s];
      } else if ((op.fn === 'mi_dia_nota_cerrar' || op.fn === 'mi_dia_nota_descartar') && d.notas) {
        const recorrer = (x) => {
          if (Array.isArray(x)) {
            for (let i = x.length - 1; i >= 0; i--) {
              const o = x[i];
              if (o && typeof o === 'object' && o.id != null && String(o.id) === String(a.p_id)) {
                if (op.fn === 'mi_dia_nota_descartar') x.splice(i, 1); else o.cerrada = !!a.p_cerrada;
              } else recorrer(o);
            }
          } else if (x && typeof x === 'object') Object.values(x).forEach(recorrer);
        };
        recorrer(d.notas);
      } else if (op.fn === 'mi_dia_orden_guardar' && fn === 'mi_dia_orden_leer' && Array.isArray(a.p_items)) {
        a.p_items.forEach((it) => { if (it && it.clave != null && it.pos != null) d[it.clave] = it.pos; });
      }
    });
    return JSON.stringify(d);
  };

  // ---- Estado: en línea / sin conexión / por enviar ----
  let sinConexion = false;
  let enviando = false;
  let badge = null;
  const pintar = () => {
    const n = leerCola().length;
    const off = sinConexion || (n > 0 && navigator.onLine === false);
    const txt = off ? (n ? 'SIN CONEXIÓN · ' + n + ' por enviar' : 'SIN CONEXIÓN') : n ? (enviando ? 'ENVIANDO ' + n + '…' : n + ' POR ENVIAR') : 'EN LÍNEA';
    const e = document.getElementById('estado-sistema');
    if (e) e.textContent = txt;
    const p = document.querySelector('.estado-linea .punto');
    if (p) p.classList.toggle('off', off || n > 0);
    if (!document.body) return;
    if (!badge) {
      badge = document.createElement('div');
      badge.className = 'off-badge';
      badge.setAttribute('role', 'status');
      document.body.append(badge);
    }
    badge.hidden = !(off || n > 0);
    badge.textContent = off ? (n ? '📴 Sin internet · ' + n + ' ' + (n === 1 ? 'marca guardada' : 'marcas guardadas') + ', se mandan al volver' : '📴 Sin internet · mostrando lo último guardado') : (enviando ? '⇡ Enviando lo que marcaste…' : '⇡ ' + n + ' por enviar');
  };
  const ponerEstado = (off) => { if (sinConexion !== off) { sinConexion = off; pintar(); if (!off) enviarCola(); } };

  // ---- Sesión ----
  const sesionGuardada = () => {
    const s = json(ls.get(CLAVE_SESION), null);
    return s && (s.currentSession || s);
  };
  const tokenVencido = (s) => !s || !s.expires_at || s.expires_at * 1000 < Date.now() + 30000;
  let sesionFingida = false;
  const renovarSesion = async () => {
    const c = window.miDiaSb;
    if (!c) return false;
    try { const {error} = await c.auth.refreshSession(); if (!error) { sesionFingida = false; return true; } } catch (e) { /* nada */ }
    return false;
  };

  // ---- Envío de la cola ----
  const enviarCola = async () => {
    if (enviando) return;
    let cola = leerCola();
    if (!cola.length) return;
    enviando = true;
    pintar();
    let enviados = 0;
    try {
      let s = sesionGuardada();
      if (sesionFingida || tokenVencido(s)) { await renovarSesion(); s = sesionGuardada(); }
      while (cola.length) {
        const op = cola[0];
        let r;
        try {
          r = await conTiempo(fetchReal(SB + op.path, {
            method: 'POST',
            headers: {'Content-Type': 'application/json', apikey: op.apikey, Authorization: 'Bearer ' + ((s && s.access_token) || op.apikey)},
            body: op.cuerpo,
          }), 12000);
        } catch (e) { ponerEstado(true); break; }
        if (r.status === 401) {
          if (await renovarSesion()) { s = sesionGuardada(); continue; }
          break;
        }
        // Enviado (o rechazado para siempre): se saca de la cola
        cola = leerCola().slice(1);
        grabarCola(cola);
        enviados++;
        sinConexion = false;
      }
    } finally {
      enviando = false;
      pintar();
    }
    if (enviados && !leerCola().length) {
      document.dispatchEvent(new CustomEvent('mi-dia-sincronizado', {detail: enviados}));
      const b = document.getElementById('recargar');
      if (b && !document.getElementById('p-tablero').hidden) b.click();
    }
  };

  const conTiempo = (p, ms) => new Promise((ok, mal) => {
    const t = setTimeout(() => mal(new TypeError('timeout')), ms);
    p.then((v) => { clearTimeout(t); ok(v); }, (e) => { clearTimeout(t); mal(e); });
  });
  const respuesta = (texto, status) => new Response(status === 204 ? null : texto, {
    status: status || 200,
    headers: {'Content-Type': 'application/json', 'X-Mi-Dia-Offline': '1'},
  });

  // ---- fetch envuelto ----
  window.fetch = async (input, init) => {
    const url = typeof input === 'string' ? input : input && input.url;
    if (!url || !url.startsWith(SB)) return fetchReal(input, init);
    const metodo = ((init && init.method) || (input && input.method) || 'GET').toUpperCase();
    const path = url.slice(SB.length);

    // Renovar la sesión sin conexión: se sigue con la guardada hasta que vuelva internet
    if (path.startsWith('/auth/v1/token') && /grant_type=refresh_token/.test(path)) {
      try {
        const r = await conTiempo(fetchReal(input, init), 10000);
        if (r.ok) { sesionFingida = false; ponerEstado(false); }
        return r;
      } catch (e) {
        const s = sesionGuardada();
        if (!s || !s.access_token || !s.user) throw e;
        sesionFingida = true;
        ponerEstado(true);
        const exp = Math.floor(Date.now() / 1000) + 600;
        return respuesta(JSON.stringify({access_token: s.access_token, token_type: 'bearer', expires_in: 600, expires_at: exp, refresh_token: s.refresh_token, user: s.user}));
      }
    }

    const m = path.match(/^\/rest\/v1\/rpc\/([a-z0-9_]+)/);
    const fn = m ? m[1] : null;
    const cuerpo = init && typeof init.body === 'string' ? init.body : '';
    const headers = {};
    try { new Headers((init && init.headers) || {}).forEach((v, k) => { headers[k.toLowerCase()] = v; }); } catch (e) { /* nada */ }

    // Escrituras: si no hay conexión (o ya hay cosas esperando), a la cola
    if (fn && ESCRITURAS.has(fn) && metodo === 'POST') {
      if (leerCola().length) { encolar(fn, path, cuerpo, headers); enviarCola(); return respuesta('', 204); }
      try {
        const r = await conTiempo(fetchReal(input, init), 10000);
        if (r.status === 401 && sesionFingida) { encolar(fn, path, cuerpo, headers); renovarSesion().then(enviarCola); return respuesta('', 204); }
        if (r.status >= 500) { encolar(fn, path, cuerpo, headers); return respuesta('', 204); }
        ponerEstado(false);
        return r;
      } catch (e) {
        encolar(fn, path, cuerpo, headers);
        ponerEstado(true);
        return respuesta('', 204);
      }
    }

    // Lecturas: red primero; si no hay, lo guardado (con lo de la cola encima)
    const cacheable = (fn && !SIN_CACHE.has(fn) && metodo === 'POST') || (path.startsWith('/rest/v1/') && metodo === 'GET');
    if (!cacheable) return fetchReal(input, init);
    const clave = path + '|' + cuerpo;
    const nombre = fn || 'get';
    try {
      const r = await conTiempo(fetchReal(input, init), 9000);
      if (r.ok) {
        const texto = await r.text();
        guardar(clave, nombre, texto);
        ponerEstado(false);
        if (leerCola().length) enviarCola();
        return new Response(superponer(nombre, cuerpo, texto), {status: r.status, statusText: r.statusText, headers: r.headers});
      }
      if (r.status === 401 && sesionFingida) {
        const g = buscar(clave, nombre);
        if (g != null) { renovarSesion(); return respuesta(superponer(nombre, cuerpo, g)); }
      }
      if (r.status >= 500) {
        const g = buscar(clave, nombre);
        if (g != null) return respuesta(superponer(nombre, cuerpo, g));
      }
      return r;
    } catch (e) {
      ponerEstado(true);
      const g = buscar(clave, nombre);
      if (g != null) return respuesta(superponer(nombre, cuerpo, g));
      throw e;
    }
  };

  window.addEventListener('online', () => { ponerEstado(false); setTimeout(enviarCola, 800); });
  window.addEventListener('offline', () => ponerEstado(true));
  document.addEventListener('visibilitychange', () => { if (!document.hidden && leerCola().length) enviarCola(); });
  setInterval(() => { if (leerCola().length) enviarCola(); }, 30000);
  document.addEventListener('DOMContentLoaded', () => { if (navigator.onLine === false) sinConexion = true; pintar(); setTimeout(enviarCola, 2500); });

  // Service worker: guarda la app para poder abrirla sin internet (y recibe los avisos push)
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => {}); });
  }

  window.miDiaOffline = {cola: leerCola, enviar: enviarCola, sinConexion: () => sinConexion};
})();
