// Mi día: imágenes adjuntas a las notas (pendientes, ideas, recordatorios).
// Se carga justo después de privado.js (lo inserta él) y antes de imagenes.js y app.js:
// lee la respuesta de mi_dia_hoy (ya sin lo privado) y le agrega a cada nota sus fotos y un botón 📎.
// Las fotos van al bucket privado "mi-dia-adjuntos" de Supabase; la lista vive en mi_dia_notas.adjuntos.
(function () {
  const URL_SB = 'https://xdwfnfsxnuvwwoxzwqne.supabase.co';
  const ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inhkd2ZuZnN4bnV2d3dveHp3cW5lIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTg1NDQwMTUsImV4cCI6MjA3NDEyMDAxNX0.fBhtfAEEhd5FbfmE4aziLH-1zoHDmVPJWWZ5Lr-d4Mk';
  const BUCKET = 'mi-dia-adjuntos';

  // ---- estilos ----
  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = 'adjuntos.css?v=1';
  document.head.appendChild(css);

  let cli = null;
  const sb = () => {
    if (!cli && window.supabase) {
      cli = window.supabase.createClient(URL_SB, ANON, {auth: {persistSession: true, autoRefreshToken: false, detectSessionInUrl: false}});
    }
    return cli;
  };

  const notas = new Map(); // texto -> {id, adjuntos: [{path, nombre, at}]}
  const firmadas = new Map(); // path -> {url, hasta}
  const juntar = (d) => {
    notas.clear();
    const n = (d && d.notas) || {};
    ['recordatorios', 'proximos', 'repetidos', 'pendientes', 'ideas'].forEach((k) => (n[k] || []).forEach((x) => {
      if (x && x.id != null && typeof x.texto === 'string') notas.set(x.texto.trim(), {id: x.id, adjuntos: Array.isArray(x.adjuntos) ? x.adjuntos : []});
    }));
  };

  const urlDe = async (path) => {
    const f = firmadas.get(path);
    if (f && f.hasta > Date.now()) return f.url;
    const c = sb();
    if (!c) return null;
    const {data, error} = await c.storage.from(BUCKET).createSignedUrl(path, 3600);
    if (error || !data) return null;
    firmadas.set(path, {url: data.signedUrl, hasta: Date.now() + 50 * 60 * 1000});
    return data.signedUrl;
  };

  // ---- achicar fotos grandes antes de subir (más rápido desde el celu) ----
  const achicar = (file) => new Promise((ok) => {
    if (!/^image\/(png|jpeg|webp)$/.test(file.type) || file.size < 1.5 * 1024 * 1024) return ok(file);
    const img = new Image();
    const u = URL.createObjectURL(file);
    img.onload = () => {
      const max = 2200;
      const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
      const cv = document.createElement('canvas');
      cv.width = Math.round(img.naturalWidth * k);
      cv.height = Math.round(img.naturalHeight * k);
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
      URL.revokeObjectURL(u);
      cv.toBlob((b) => ok(b && b.size < file.size ? new File([b], file.name.replace(/\.\w+$/, '') + '.jpg', {type: 'image/jpeg'}) : file), 'image/jpeg', 0.85);
    };
    img.onerror = () => { URL.revokeObjectURL(u); ok(file); };
    img.src = u;
  });

  const extDe = (f) => {
    const m = /\.(\w{2,5})$/.exec(f.name || '');
    if (m) return m[1].toLowerCase();
    return ({'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif', 'image/heic': 'heic'})[f.type] || 'jpg';
  };

  const festejo = (nodo) => {
    nodo.classList.remove('adj-ok');
    void nodo.offsetWidth;
    nodo.classList.add('adj-ok');
    try { if (navigator.vibrate) navigator.vibrate([15, 30, 15]); } catch (e) { /* nada */ }
  };

  const subir = async (texto, files, it) => {
    const n = notas.get(texto);
    const c = sb();
    if (!n || !c || !files.length) return;
    const tira = it.querySelector('.adj-tira');
    if (tira) tira.classList.add('adj-subiendo');
    try {
      for (const f0 of files) {
        if (!/^image\//.test(f0.type)) continue;
        const f = await achicar(f0);
        const path = 'notas/' + n.id + '/' + Date.now() + '-' + Math.random().toString(36).slice(2, 7) + '.' + extDe(f);
        const up = await c.storage.from(BUCKET).upload(path, f, {contentType: f.type || 'image/jpeg', upsert: false});
        if (up.error) throw up.error;
        const r = await c.rpc('mi_dia_adjuntar', {p_id: n.id, p_path: path, p_nombre: f0.name || null});
        if (r.error) throw r.error;
        n.adjuntos = Array.isArray(r.data) ? r.data : n.adjuntos.concat([{path: path, nombre: f0.name}]);
      }
      pintarItem(it, texto, true);
      festejo(it);
    } catch (e) {
      console.warn('[adjuntos]', e);
      if (tira) { tira.classList.add('adj-error'); setTimeout(() => tira.classList.remove('adj-error'), 2500); }
    } finally {
      const t2 = it.querySelector('.adj-tira');
      if (t2) t2.classList.remove('adj-subiendo');
    }
  };

  const quitar = async (texto, path) => {
    const n = notas.get(texto);
    const c = sb();
    if (!n || !c) return false;
    const r = await c.rpc('mi_dia_quitar_adjunto', {p_id: n.id, p_path: path});
    if (r.error) { console.warn('[adjuntos]', r.error); return false; }
    n.adjuntos = Array.isArray(r.data) ? r.data : n.adjuntos.filter((a) => a.path !== path);
    c.storage.from(BUCKET).remove([path]).catch(() => {});
    return true;
  };

  // ---- visor a pantalla completa ----
  let visor = null;
  const cerrarVisor = () => { if (visor) { visor.remove(); visor = null; document.removeEventListener('keydown', teclaVisor); } };
  const teclaVisor = (e) => {
    if (!visor) return;
    if (e.key === 'Escape') cerrarVisor();
    if (e.key === 'ArrowRight') visor.dataset.mover = '1';
    if (e.key === 'ArrowLeft') visor.dataset.mover = '-1';
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') visor.dispatchEvent(new Event('mover'));
  };
  const abrirVisor = (texto, idx) => {
    cerrarVisor();
    const n = notas.get(texto);
    if (!n || !n.adjuntos.length) return;
    let i = Math.max(0, Math.min(idx, n.adjuntos.length - 1));
    visor = document.createElement('div');
    visor.className = 'adj-visor';
    visor.innerHTML = '<div class="adj-v-top"><span class="adj-v-tit"></span><span class="adj-v-n"></span>' +
      '<button type="button" class="adj-v-btn adj-v-abrir" title="Abrir en otra pestaña">↗</button>' +
      '<button type="button" class="adj-v-btn adj-v-borrar" title="Quitar imagen">🗑</button>' +
      '<button type="button" class="adj-v-btn adj-v-cerrar" title="Cerrar">✕</button></div>' +
      '<button type="button" class="adj-v-nav adj-v-prev" aria-label="Anterior">‹</button>' +
      '<img class="adj-v-img" alt="">' +
      '<button type="button" class="adj-v-nav adj-v-sig" aria-label="Siguiente">›</button>';
    visor.querySelector('.adj-v-tit').textContent = texto;
    const img = visor.querySelector('.adj-v-img');
    const borrar = visor.querySelector('.adj-v-borrar');
    const mostrar = async () => {
      const lista = notas.get(texto).adjuntos;
      if (!lista.length) { cerrarVisor(); return; }
      i = (i + lista.length) % lista.length;
      visor.querySelector('.adj-v-n').textContent = lista.length > 1 ? (i + 1) + ' / ' + lista.length : '';
      visor.classList.toggle('adj-v-una', lista.length < 2);
      borrar.textContent = '🗑'; borrar.classList.remove('adj-v-seguro');
      img.classList.add('adj-v-cargando');
      const u = await urlDe(lista[i].path);
      if (u) { img.src = u; img.onload = () => img.classList.remove('adj-v-cargando'); }
    };
    visor.addEventListener('mover', () => { i += Number(visor.dataset.mover || 1); mostrar(); });
    visor.querySelector('.adj-v-prev').addEventListener('click', (e) => { e.stopPropagation(); i -= 1; mostrar(); });
    visor.querySelector('.adj-v-sig').addEventListener('click', (e) => { e.stopPropagation(); i += 1; mostrar(); });
    visor.querySelector('.adj-v-cerrar').addEventListener('click', cerrarVisor);
    visor.querySelector('.adj-v-abrir').addEventListener('click', (e) => { e.stopPropagation(); if (img.src) window.open(img.src, '_blank', 'noopener'); });
    borrar.addEventListener('click', async (e) => {
      e.stopPropagation();
      // dos toques para borrar (sin ventanitas de confirmación)
      if (!borrar.classList.contains('adj-v-seguro')) { borrar.classList.add('adj-v-seguro'); borrar.textContent = '¿Quitar?'; return; }
      const lista = notas.get(texto).adjuntos;
      const ok = await quitar(texto, lista[i].path);
      if (ok) { programar(true); mostrar(); }
    });
    visor.addEventListener('click', (e) => { if (e.target === visor) cerrarVisor(); });
    let x0 = null;
    visor.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, {passive: true});
    visor.addEventListener('touchend', (e) => {
      if (x0 == null) return;
      const dx = e.changedTouches[0].clientX - x0; x0 = null;
      if (Math.abs(dx) > 50) { i += dx < 0 ? 1 : -1; mostrar(); }
    });
    document.addEventListener('keydown', teclaVisor);
    document.body.appendChild(visor);
    mostrar();
  };

  // ---- dentro de cada nota ----
  const frenar = (e) => e.stopPropagation();
  const pintarItem = (it, texto, forzar) => {
    const n = notas.get(texto);
    const c = it.querySelector('.item-c');
    if (!n || !c) return;
    const clave = n.id + ':' + n.adjuntos.map((a) => a.path).join('|');
    let tira = it.querySelector('.adj-tira');
    if (tira && tira.dataset.clave === clave && !forzar) return;
    if (!tira) {
      tira = document.createElement('div');
      tira.className = 'adj-tira';
      ['click', 'pointerdown', 'pointerup', 'mousedown', 'touchstart'].forEach((ev) => tira.addEventListener(ev, frenar));
      c.append(tira);
      // soltar una imagen arriba de la nota (compu)
      it.addEventListener('dragover', (e) => { if (e.dataTransfer && [...e.dataTransfer.types].includes('Files')) { e.preventDefault(); it.classList.add('adj-soltar'); } });
      it.addEventListener('dragleave', () => it.classList.remove('adj-soltar'));
      it.addEventListener('drop', (e) => {
        if (!e.dataTransfer || !e.dataTransfer.files.length) return;
        e.preventDefault(); it.classList.remove('adj-soltar');
        subir(it.dataset.adjTexto, [...e.dataTransfer.files], it);
      });
    }
    it.dataset.adjTexto = texto;
    tira.dataset.clave = clave;
    tira.textContent = '';
    n.adjuntos.forEach((a, idx) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'adj-mini adj-v-cargando';
      b.title = a.nombre || 'Imagen adjunta';
      const im = document.createElement('img');
      im.alt = '';
      im.decoding = 'async';
      im.loading = 'lazy';
      b.append(im);
      b.addEventListener('click', () => abrirVisor(texto, idx));
      tira.append(b);
      urlDe(a.path).then((u) => { if (u) { im.src = u; im.onload = () => b.classList.remove('adj-v-cargando'); } });
    });
    const mas = document.createElement('label');
    mas.className = 'adj-mas' + (n.adjuntos.length ? '' : ' adj-mas-solo');
    mas.title = 'Adjuntar imagen';
    mas.innerHTML = '<span aria-hidden="true">📎</span><span class="adj-mas-tx">' + (n.adjuntos.length ? '+' : 'Imagen') + '</span>';
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = 'image/*';
    inp.multiple = true;
    inp.hidden = true;
    inp.addEventListener('change', () => { const fs = [...inp.files]; inp.value = ''; subir(texto, fs, it); });
    mas.append(inp);
    tira.append(mas);
    tira.classList.toggle('adj-con', n.adjuntos.length > 0);
  };

  let pendiente = false;
  let forzarTodo = false;
  const pintar = () => {
    pendiente = false;
    const f = forzarTodo; forzarTodo = false;
    if (!notas.size) return;
    document.querySelectorAll('.item').forEach((it) => {
      const t = it.querySelector('.item-t');
      if (!t) return;
      const texto = (t.textContent || '').trim();
      if (notas.has(texto)) pintarItem(it, texto, f);
    });
  };
  function programar(forzar) { if (forzar === true) forzarTodo = true; if (!pendiente) { pendiente = true; requestAnimationFrame(pintar); } }

  const fetchPrevio = window.fetch.bind(window);
  window.fetch = async function (input, init) {
    const res = await fetchPrevio(input, init);
    try {
      const url = typeof input === 'string' ? input : (input && input.url) || '';
      if (res.ok && /\/rest\/v1\/rpc\/mi_dia_hoy/.test(url)) {
        res.clone().json().then((d) => { juntar(d); programar(true); }).catch(() => {});
      }
    } catch (e) { /* sigue sin adjuntos */ }
    return res;
  };

  const observar = () => new MutationObserver(() => programar()).observe(document.body, {childList: true, subtree: true});
  if (document.body) observar(); else document.addEventListener('DOMContentLoaded', observar);
})();
