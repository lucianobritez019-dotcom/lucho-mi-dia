// Mi día: Face ID (o Touch ID / Windows Hello) con WebAuthn, sin servidor.
// - Bloqueo al abrir la app y al volver después de un rato: pide Face ID para entrar.
// - window.miDiaFaceId.pedir() → Promise<boolean>: lo usan Plata y Juego antes de mostrarse.
// La primera vez en cada dispositivo registra una llave de acceso local (se guarda solo su id en localStorage).
// Ojo: cuida la pantalla (que nadie que agarre el celu o la compu abra la app); los datos siguen protegidos
// en Supabase por el login, como siempre.
(function () {
  const CLAVE = 'midia-faceid-cred';
  const VUELTA_MIN = 2; // minutos en segundo plano antes de volver a pedir Face ID
  const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const deB64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));
  const azar = (n) => crypto.getRandomValues(new Uint8Array(n));
  const leer = () => { try { return localStorage.getItem(CLAVE); } catch (e) { return null; } };
  const guardar = (v) => { try { if (v) localStorage.setItem(CLAVE, v); else localStorage.removeItem(CLAVE); } catch (e) { /* sin almacenamiento */ } };

  let soportado = null;
  const hay = async () => {
    if (soportado !== null) return soportado;
    try {
      soportado = !!(window.PublicKeyCredential && window.isSecureContext &&
        await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable());
    } catch (e) { soportado = false; }
    return soportado;
  };

  const registrar = async () => {
    const cred = await navigator.credentials.create({publicKey: {
      challenge: azar(32),
      rp: {name: 'Mi día', id: location.hostname},
      user: {id: azar(16), name: 'lucho', displayName: 'Lucho · Mi día'},
      pubKeyCredParams: [{type: 'public-key', alg: -7}, {type: 'public-key', alg: -257}],
      authenticatorSelection: {authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'preferred'},
      timeout: 60000,
    }});
    if (!cred) return false;
    guardar(b64(cred.rawId));
    return true;
  };
  const verificar = async (id) => {
    const r = await navigator.credentials.get({publicKey: {
      challenge: azar(32),
      rpId: location.hostname,
      allowCredentials: [{type: 'public-key', id: deB64(id), transports: ['internal']}],
      userVerification: 'required',
      timeout: 60000,
    }});
    return !!r;
  };

  // Pide Face ID. Tiene que llamarse desde un toque (el iPhone no deja pedirlo solo).
  let enCurso = null;
  const pedir = async () => {
    if (!(await hay())) return true; // dispositivo sin Face ID / huella: no bloquea
    if (enCurso) return enCurso;
    enCurso = (async () => {
      try {
        const id = leer();
        if (!id) return await registrar();
        return await verificar(id);
      } catch (e) {
        // La llave se borró del dispositivo: registrar de nuevo (también pide Face ID o el código del celu)
        if (e && (e.name === 'InvalidStateError' || e.name === 'NotFoundError')) { guardar(null); try { return await registrar(); } catch (e2) { return false; } }
        return false;
      } finally { setTimeout(() => { enCurso = null; }, 0); }
    })();
    return enCurso;
  };

  // ---- Bloqueo de la app ----
  const estilo = () => {
    if (document.getElementById('fi-estilo')) return;
    const s = document.createElement('style');
    s.id = 'fi-estilo';
    s.textContent =
      'html.bloqueado .env{visibility:hidden}' +
      '.fi-capa{position:fixed;inset:0;z-index:2147483000;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:22px;padding:24px;background:radial-gradient(circle at 50% 30%,#241a4a 0%,#08070f 70%);color:#f1eefc;text-align:center}' +
      '.fi-capa h1{margin:0;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:22px;letter-spacing:.4em;color:#a48cff;text-shadow:0 0 18px #7c5cff}' +
      '.fi-capa p{margin:0;max-width:320px;color:#a39cc4;font-size:14px;line-height:1.45}' +
      '.fi-btn{min-height:52px;min-width:240px;padding:0 24px;border:1px solid #7c5cff;background:linear-gradient(160deg,rgba(124,92,255,.35),rgba(45,226,196,.15));color:#f1eefc;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:14px;letter-spacing:.14em;cursor:pointer;box-shadow:0 0 22px rgba(124,92,255,.35)}' +
      '.fi-btn:active{transform:scale(.97)}' +
      '.fi-err{color:#ff8fa8!important;min-height:20px}' +
      '.fi-cara{width:76px;height:76px;color:#2de2c4;filter:drop-shadow(0 0 10px rgba(45,226,196,.6))}';
    document.head.append(s);
  };
  let capa = null;
  const desbloquear = () => {
    document.documentElement.classList.remove('bloqueado');
    if (capa) { capa.remove(); capa = null; }
  };
  const bloquear = async () => {
    if (!(await hay()) || !leer()) { desbloquear(); return; }
    estilo();
    document.documentElement.classList.add('bloqueado');
    if (capa) return;
    capa = document.createElement('div');
    capa.className = 'fi-capa';
    capa.setAttribute('role', 'dialog');
    capa.setAttribute('aria-modal', 'true');
    capa.setAttribute('aria-label', 'Mi día bloqueada');
    capa.innerHTML = '<svg class="fi-cara" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2"/><path d="M9 9.5v1M15 9.5v1M12 9.5v3.5h-1M9.5 16c1.5 1.2 3.5 1.2 5 0"/></svg>';
    const h = document.createElement('h1'); h.textContent = 'MI DÍA';
    const p = document.createElement('p'); p.textContent = 'Desbloqueá con Face ID para entrar.';
    const b = document.createElement('button'); b.type = 'button'; b.className = 'fi-btn'; b.textContent = 'DESBLOQUEAR';
    const err = document.createElement('p'); err.className = 'fi-err'; err.setAttribute('aria-live', 'polite');
    b.onclick = async () => {
      err.textContent = '';
      const ok = await pedir();
      if (ok) desbloquear(); else err.textContent = 'No se pudo verificar. Probá de nuevo.';
    };
    capa.append(h, p, b, err);
    document.body.append(capa);
    b.focus();
  };

  // Registro la primera vez: se ofrece en el primer toque dentro de la app (no bloquea hasta tener la llave)
  const ofrecerRegistro = async () => {
    if (leer() || !(await hay())) return;
    try { if (localStorage.getItem('midia-faceid-no') === '1') return; } catch (e) { /* nada */ }
    estilo();
    const aviso = document.createElement('div');
    aviso.style.cssText = 'position:fixed;left:50%;bottom:calc(18px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:2147482000;display:flex;gap:10px;align-items:center;flex-wrap:wrap;justify-content:center;padding:12px 14px;border:1px solid #7c5cff;background:rgba(18,15,34,.97);color:#f1eefc;font-size:13px;max-width:calc(100% - 24px);box-shadow:0 0 24px rgba(124,92,255,.4)';
    const t = document.createElement('span'); t.textContent = 'Activá Face ID para entrar a Mi día, Plata y Juego.';
    const si = document.createElement('button'); si.type = 'button'; si.className = 'fi-btn'; si.style.minWidth = '0'; si.style.minHeight = '40px'; si.textContent = 'ACTIVAR';
    const no = document.createElement('button'); no.type = 'button'; no.textContent = 'Ahora no';
    no.style.cssText = 'background:none;border:0;color:#a39cc4;font:inherit;cursor:pointer;min-height:40px';
    si.onclick = async () => { const ok = await pedir(); if (ok) { aviso.remove(); } else t.textContent = 'No se pudo activar. Probá de nuevo.'; };
    no.onclick = () => { try { localStorage.setItem('midia-faceid-no', '1'); } catch (e) { /* nada */ } aviso.remove(); };
    aviso.append(t, si, no);
    document.body.append(aviso);
  };

  let oculto = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) oculto = Date.now();
    else if (oculto && Date.now() - oculto > VUELTA_MIN * 60000) bloquear();
  });
  window.addEventListener('pageshow', (ev) => { if (ev.persisted) bloquear(); });

  window.miDiaFaceId = {pedir, hay, activo: () => !!leer()};
  const arrancar = () => { bloquear(); setTimeout(ofrecerRegistro, 2500); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arrancar); else arrancar();
})();
