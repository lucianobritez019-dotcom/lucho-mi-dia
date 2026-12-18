// Mi día: modo privado. Lo marcado como privado (hábitos y notas) queda oculto
// hasta que mantenés apretado "MI DÍA" arriba a la izquierda. Al cerrar la app se vuelve a ocultar.
// Tiene que cargarse ANTES que app.js: envuelve fetch para filtrar las respuestas de Supabase.
(function () {
  const CLAVE = 'midia-privado-visible';
  const visible = () => { try { return sessionStorage.getItem(CLAVE) === '1'; } catch (e) { return false; } };
  const fijar = (v) => { try { if (v) sessionStorage.setItem(CLAVE, '1'); else sessionStorage.removeItem(CLAVE); } catch (e) { /* sin storage */ } };

  const limpiar = (x) => {
    if (Array.isArray(x)) return x.filter((i) => !(i && typeof i === 'object' && i.privado === true)).map(limpiar);
    if (x && typeof x === 'object') { const o = {}; for (const k in x) o[k] = limpiar(x[k]); return o; }
    return x;
  };

  const fetchOriginal = window.fetch.bind(window);
  window.fetch = async function (input, init) {
    const res = await fetchOriginal(input, init);
    try {
      const url = typeof input === 'string' ? input : (input && input.url) || '';
      if (visible() || !/\/rest\/v1\/rpc\/mi_dia_/.test(url) || !res.ok) return res;
      const tipo = res.headers.get('content-type') || '';
      if (!tipo.includes('json')) return res;
      const datos = await res.clone().json();
      const h = new Headers(res.headers);
      h.delete('content-length'); h.delete('content-encoding');
      return new Response(JSON.stringify(limpiar(datos)), {status: res.status, statusText: res.statusText, headers: h});
    } catch (e) { return res; }
  };

  const pintar = () => {
    const marca = document.querySelector('.marca-app');
    if (!marca) return;
    let tag = document.getElementById('tag-privado');
    if (visible()) {
      if (!tag) {
        tag = document.createElement('button');
        tag.id = 'tag-privado';
        tag.type = 'button';
        tag.title = 'Ocultar lo privado';
        tag.textContent = '🔓';
        tag.style.cssText = 'margin-left:8px;background:none;border:1px solid rgba(255,255,255,.25);border-radius:999px;color:inherit;font-size:12px;padding:1px 7px;cursor:pointer;vertical-align:middle';
        tag.addEventListener('click', (ev) => { ev.stopPropagation(); cambiar(false); });
        marca.append(tag);
      }
    } else if (tag) tag.remove();
  };

  const cambiar = (v) => {
    fijar(v);
    try { if (navigator.vibrate) navigator.vibrate(v ? [20, 40, 20] : 15); } catch (e) { /* sin vibración */ }
    pintar();
    const r = document.getElementById('recargar');
    if (r) r.click();
  };

  const montar = () => {
    const marca = document.querySelector('.marca-app');
    if (!marca || marca.dataset.privListo) return;
    marca.dataset.privListo = '1';
    marca.style.userSelect = 'none';
    marca.style.webkitUserSelect = 'none';
    marca.style.webkitTouchCallout = 'none';
    let t = null, listo = false;
    const cortar = () => { if (t) { clearTimeout(t); t = null; } listo = false; };
    marca.addEventListener('pointerdown', () => { cortar(); t = setTimeout(() => { t = null; listo = true; try { if (navigator.vibrate) navigator.vibrate(12); } catch (e) { /* nada */ } }, 700); });
    // Se dispara al soltar (un toque real): así el iPhone deja pedir Face ID
    marca.addEventListener('pointerup', async () => {
      const ok = listo; cortar();
      if (!ok) return;
      if (!visible() && window.miDiaFaceId && !(await window.miDiaFaceId.pedir())) return;
      cambiar(!visible());
    });
    ['pointerleave', 'pointercancel'].forEach((ev) => marca.addEventListener(ev, cortar));
    marca.addEventListener('contextmenu', (ev) => ev.preventDefault());
    pintar();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', montar); else montar();
})();

// Carga los adjuntos de imágenes justo después (antes de imagenes.js y app.js).
document.write('<script src="adjuntos.js?v=1"><\/script>');
