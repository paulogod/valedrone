/**
 * ValeDrone RPG & D&D 5.5 — Integração Login Gmail + Google Drive + Sincronização em Nuvem da Mesa
 *
 * Responsável por:
 * 1. Login via Gmail (OAuth 2.0 Google Drive + sincronização em nuvem instantânea por conta Gmail).
 * 2. Armazenamento e sincronização de todas as fichas na pasta "ValeDrone RPG - Fichas D&D 5.5"
 *    do Google Drive de cada conta e entre dispositivos diferentes.
 * 3. Vínculo em tempo real entre /dnd (Fichas dos Jogadores) e /rpg (Painel do Mestre).
 */
(function () {
  'use strict';

  const AUTH_STORAGE_KEY = 'vd_google_auth';
  const CLIENT_ID_STORAGE_KEY = 'vd_google_client_id';
  const DEFAULT_GOOGLE_CLIENT_ID = '1056341849762-b2mul1a0f4ingn9bhinnpao7enon2i7n.apps.googleusercontent.com';
  const FOLDER_CACHE_PREFIX = 'vd_gdrive_folder_';
  const DRIVE_FOLDER_NAME = 'ValeDrone RPG - Fichas D&D 5.5';
  const SCOPES = 'https://www.googleapis.com/auth/drive.file openid email profile';
  const CLOUD_RELAY_BASE = 'https://ntfy.sh';
  // Chave secreta da conta (gerada no 1º login com Google e guardada no Drive):
  // dá nome aos canais da conta no relay, que antes vinham só do e-mail.
  const ACCOUNT_KEY_PREFIX = 'vd_conta_chave_';
  const LOGIN_HINT_KEY = 'vd_google_login_hint';
  const TOKEN_MARGEM_MS = 45000;

  // O antigo "entrar só com e-mail" (mode 'cloud') não confirmava a conta:
  // quem digitasse o e-mail de outra pessoa via as fichas dela. Esse login
  // deixa de valer; o e-mail fica só como sugestão para o login com Google.
  (function migrarLoginSoComEmail() {
    try {
      const raw = localStorage.getItem(AUTH_STORAGE_KEY);
      if (!raw) return;
      const p = JSON.parse(raw);
      if (p && p.mode === 'cloud') {
        if (p.user && p.user.email) localStorage.setItem(LOGIN_HINT_KEY, String(p.user.email));
        localStorage.removeItem(AUTH_STORAGE_KEY);
      }
    } catch (e) { /* ignore */ }
  })();

  function escHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => (
      { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
    ));
  }

  const authBroadcast = typeof BroadcastChannel !== 'undefined'
    ? new BroadcastChannel('vd_google_auth_channel')
    : null;

  function getClientId() {
    try {
      const saved = localStorage.getItem(CLIENT_ID_STORAGE_KEY);
      if (saved && saved.trim()) return saved.trim();
    } catch (e) { /* ignore */ }
    const fromConfig = window.CONFIG && window.CONFIG.GOOGLE_CLIENT_ID;
    if (fromConfig && fromConfig !== '__GOOGLE_CLIENT_ID__' && fromConfig.trim() !== '') {
      return fromConfig.trim();
    }
    return DEFAULT_GOOGLE_CLIENT_ID;
  }

  function setClientId(clientId) {
    const clean = String(clientId || '').trim();
    try {
      if (clean) localStorage.setItem(CLIENT_ID_STORAGE_KEY, clean);
      else localStorage.removeItem(CLIENT_ID_STORAGE_KEY);
    } catch (e) { /* ignore */ }
  }

  function hasClientId() {
    return !!getClientId();
  }

  function getAuthState() {
    try {
      const raw = localStorage.getItem(AUTH_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || !parsed.user || !parsed.user.email) return null;
      if (parsed.mode === 'cloud') return null;
      return parsed;
    } catch (e) {
      return null;
    }
  }

  function isTokenValid(auth) {
    if (!auth || auth.mode === 'cloud') return false;
    if (!auth.accessToken || !auth.expiresAt) return false;
    return Date.now() < (auth.expiresAt - TOKEN_MARGEM_MS);
  }

  function hasDriveToken() {
    return isTokenValid(getAuthState());
  }

  /**
   * Conta Google confirmada neste aparelho. Continua valendo depois que o
   * token de 1 h vence: as fichas seguem sincronizando pelo relay (com a
   * chave da conta já guardada) e o Drive pede só "Reconectar".
   */
  function isLoggedIn() {
    return !!getAuthState();
  }

  /** Conta conhecida, mas o acesso ao Drive venceu: falta um clique em Reconectar */
  function precisaReconectar() {
    return isLoggedIn() && !hasDriveToken();
  }

  // Avisa a página quando o token vence, para trocar o botão por "Reconectar"
  let _timerTokenVence = null;
  function agendarAvisoTokenVencido() {
    clearTimeout(_timerTokenVence);
    const auth = getAuthState();
    if (!isTokenValid(auth)) return;
    const ms = auth.expiresAt - TOKEN_MARGEM_MS - Date.now() + 1000;
    _timerTokenVence = setTimeout(() => {
      window.dispatchEvent(new CustomEvent('vd-google-token-vencido'));
    }, Math.min(ms, 2147483000));
  }

  /** O Google recusou o token (401) antes da hora: trata como vencido */
  function marcarTokenVencido() {
    const auth = getAuthState();
    if (!auth || !auth.expiresAt) return;
    auth.expiresAt = 0;
    try { localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(auth)); } catch (e) {}
    clearTimeout(_timerTokenVence);
    window.dispatchEvent(new CustomEvent('vd-google-token-vencido'));
  }

  function getUser() {
    const auth = getAuthState();
    return auth && auth.user ? auth.user : null;
  }

  function saveAuthState(auth) {
    try {
      if (auth) localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(auth));
      else localStorage.removeItem(AUTH_STORAGE_KEY);
    } catch (e) { /* ignore */ }
    agendarAvisoTokenVencido();
    window.dispatchEvent(new CustomEvent('vd-google-auth-changed', { detail: auth }));
  }

  agendarAvisoTokenVencido();

  window.addEventListener('storage', (ev) => {
    if (ev.key === AUTH_STORAGE_KEY) {
      agendarAvisoTokenVencido();
      // Outra aba só marcou o token como vencido (mesma conta): basta trocar o botão
      let antes = null;
      try { antes = ev.oldValue ? JSON.parse(ev.oldValue) : null; } catch (e) {}
      const agora = getAuthState();
      const mesmaConta = antes && agora && antes.user && antes.user.email === agora.user.email;
      if (mesmaConta && !isTokenValid(agora) && antes.accessToken === agora.accessToken) {
        window.dispatchEvent(new CustomEvent('vd-google-token-vencido'));
        return;
      }
      window.dispatchEvent(new CustomEvent('vd-google-auth-changed', { detail: agora }));
    }
  });

  if (authBroadcast) {
    authBroadcast.addEventListener('message', (ev) => {
      if (ev.data && ev.data.type === 'vd-google-oauth-success' && ev.data.auth) {
        saveAuthState(ev.data.auth);
      }
    });
  }

  // ==================== COMPACTAÇÃO & NUVEM EM TEMPO REAL ====================

  async function sha256Short(str) {
    const clean = String(str || '').toLowerCase().trim();
    if (window.crypto && window.crypto.subtle) {
      const buf = new TextEncoder().encode('valedrone_salt_' + clean);
      const digest = await window.crypto.subtle.digest('SHA-256', buf);
      return Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 22);
    }
    let h = 2166136261;
    for (let i = 0; i < clean.length; i++) {
      h ^= clean.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return 'h' + (h >>> 0).toString(16);
  }

  function uint8ToBase64(bytes) {
    let binary = '';
    const len = bytes.byteLength;
    for (let i = 0; i < len; i++) binary += String.fromCharCode(bytes[i]);
    return btoa(binary);
  }

  function base64ToUint8(b64) {
    const binary = atob(b64);
    const len = binary.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
  }

  async function compressJson(obj) {
    const jsonStr = JSON.stringify(obj);
    if (typeof CompressionStream !== 'undefined') {
      try {
        const stream = new Blob([jsonStr]).stream().pipeThrough(new CompressionStream('gzip'));
        const buf = await new Response(stream).arrayBuffer();
        return 'gz:' + uint8ToBase64(new Uint8Array(buf));
      } catch (e) { /* fallback */ }
    }
    return 'raw:' + uint8ToBase64(new TextEncoder().encode(jsonStr));
  }

  async function decompressJson(str) {
    if (!str || typeof str !== 'string') return null;
    if (str.startsWith('gz:') && typeof DecompressionStream !== 'undefined') {
      const bytes = base64ToUint8(str.slice(3));
      const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
      const txt = await new Response(stream).text();
      return JSON.parse(txt);
    }
    if (str.startsWith('raw:')) {
      const bytes = base64ToUint8(str.slice(4));
      const txt = new TextDecoder().decode(bytes);
      return JSON.parse(txt);
    }
    return JSON.parse(str);
  }

  /**
   * Remove textos automáticos e imagens em Base64 da ficha que o recalculateCharacter()
   * reconstrói sozinho, mantendo o pacote compactado abaixo de 3.8KB (limite inline do ntfy.sh).
   */
  function compactCharacterForCloud(charObj) {
    const copy = JSON.parse(JSON.stringify(charObj));
    delete copy.portrait;
    delete copy.avatar;
    delete copy.image;
    if (copy.bio && typeof copy.bio === 'object') {
      delete copy.bio.portrait;
      delete copy.bio.avatar;
      delete copy.bio.image;
      delete copy.bio.appearanceImg;
    }
    if (Array.isArray(copy.hpLog) && copy.hpLog.length > 10) {
      copy.hpLog = copy.hpLog.slice(-10);
    }
    if (copy.sheet && typeof copy.sheet === 'object') {
      delete copy.sheet.portrait;
      if (!copy.sheet.classFeaturesEdited) delete copy.sheet.classFeatures;
      if (!copy.sheet.speciesTraitsEdited) delete copy.sheet.speciesTraits;
      if (!copy.sheet.featsEdited) delete copy.sheet.feats;
      if (Array.isArray(copy.sheet.spellRows)) {
        copy.sheet.spellRows = copy.sheet.spellRows.filter(r => r && (r.edited || !r.srcId));
      }
    }
    return copy;
  }

  /**
   * Versão enxuta de emergência caso a ficha tenha muitos textos longos/notas e
   * passe do limite inline de 4KB do relay de nuvem (ntfy.sh).
   */
  function compactCharacterUltra(charObj) {
    const base = compactCharacterForCloud(charObj);
    delete base.hpLog;
    delete base.bio;
    if (base.sheet && typeof base.sheet === 'object') {
      delete base.sheet.backstory;
      delete base.sheet.notes;
      delete base.sheet.classFeatures;
      delete base.sheet.speciesTraits;
      delete base.sheet.feats;
      delete base.sheet.spellRows;
      delete base.sheet.equipment;
    }
    if (typeof base.inventory === 'string' && base.inventory.length > 400) {
      base.inventory = base.inventory.slice(0, 400);
    }
    return base;
  }

  /**
   * O que o Mestre pode mudar na ficha de um jogador pelo /rpg: só a vida.
   * Mandar a ficha inteira fazia a cópia do Mestre (às vezes de uma sessão
   * antiga, nível 4) passar por cima da ficha mais nova do jogador.
   */
  function extrairPacoteDoMestre(dados) {
    if (!dados || typeof dados !== 'object') return null;
    const p = {};
    if (dados.currentHp !== undefined && dados.currentHp !== null) p.currentHp = +dados.currentHp;
    if (dados.tempHp !== undefined && dados.tempHp !== null) p.tempHp = +dados.tempHp || 0;
    if (dados.deathSaves && typeof dados.deathSaves === 'object') p.deathSaves = Object.assign({}, dados.deathSaves);
    return Object.keys(p).length ? p : null;
  }

  /*
   * O relay (ntfy.sh) limita requisições por IP: ~60 de uma vez e depois uma
   * a cada 5–10 s. Numa mesa, todos no mesmo Wi-Fi contam como um só IP —
   * consultar a cada 8 s em cada aparelho estourava o limite em minutos e,
   * daí em diante, envios e leituras falhavam em silêncio (fichas
   * "desatualizadas" e "offline"). Agora: assinatura (uma conexão aberta que
   * recebe as novidades) em vez de consulta repetida, e uma pausa respeitada
   * quando o relay pede para esperar (HTTP 429).
   */
  const _relay = { bloqueadoAte: 0, falhas: 0, ultimoErro: '' };

  function avisarEstadoNuvem() {
    window.dispatchEvent(new CustomEvent('vd-nuvem-estado', { detail: estadoNuvem() }));
  }

  function estadoNuvem() {
    const espera = Math.max(0, _relay.bloqueadoAte - Date.now());
    return { ok: !espera && !_relay.falhas, esperaMs: espera, falhas: _relay.falhas, ultimoErro: _relay.ultimoErro };
  }

  function registrarFalhaRelay(res, err) {
    _relay.falhas++;
    if (res && res.status === 429) {
      const ra = parseInt(res.headers.get('Retry-After'), 10);
      _relay.bloqueadoAte = Date.now() + (ra > 0 ? ra * 1000 : 60000);
      _relay.ultimoErro = 'limite de envios do serviço de nuvem (429)';
    } else {
      _relay.bloqueadoAte = Date.now() + Math.min(120000, 5000 * _relay.falhas);
      _relay.ultimoErro = res ? `HTTP ${res.status}` : String((err && err.message) || err || 'sem conexão');
    }
    avisarEstadoNuvem();
  }

  function registrarSucessoRelay() {
    if (!_relay.falhas && !_relay.bloqueadoAte) return;
    _relay.falhas = 0;
    _relay.bloqueadoAte = 0;
    _relay.ultimoErro = '';
    avisarEstadoNuvem();
  }

  async function relayFetch(url, opcoes) {
    const espera = _relay.bloqueadoAte - Date.now();
    if (espera > 0) throw new Error(`Nuvem ocupada; nova tentativa em ${Math.ceil(espera / 1000)} s.`);
    let res;
    try {
      res = await fetch(url, opcoes);
    } catch (err) {
      registrarFalhaRelay(null, err);
      throw err;
    }
    if (!res.ok) {
      registrarFalhaRelay(res);
      throw new Error('Falha ao sincronizar na nuvem (' + res.status + ').');
    }
    registrarSucessoRelay();
    return res;
  }

  async function publishCloudTopic(topic, envelope) {
    let packed = await compressJson(envelope);
    // O ntfy.sh converte mensagens > 4096 bytes em anexo (que pode falhar por CORS/expiração).
    // Se passar de 3800 bytes e for envelope de ficha, reduz para a versão enxuta.
    if (packed.length > 3800 && envelope && envelope.data && typeof envelope.data === 'object') {
      const leanEnvelope = Object.assign({}, envelope, {
        data: compactCharacterUltra(envelope.data)
      });
      const leanPacked = await compressJson(leanEnvelope);
      if (leanPacked.length < packed.length) packed = leanPacked;
    }
    await relayFetch(`${CLOUD_RELAY_BASE}/${encodeURIComponent(topic)}`, {
      method: 'POST',
      body: packed
    });
    return true;
  }

  /** Uma mensagem do relay (da consulta ou da assinatura) → envelope, ou null */
  async function decodificarMensagem(ev) {
    if (!ev || ev.event !== 'message') return null;
    let payloadStr = ev.message || '';
    // Se o pacote foi grande e o ntfy guardou como anexo, baixa o anexo
    if ((!payloadStr || (!payloadStr.startsWith('gz:') && !payloadStr.startsWith('raw:'))) && ev.attachment && ev.attachment.url) {
      try {
        const attRes = await fetch(ev.attachment.url);
        if (attRes.ok) payloadStr = (await attRes.text()).trim();
      } catch (e) {}
    }
    if (payloadStr && (payloadStr.startsWith('gz:') || payloadStr.startsWith('raw:') || payloadStr.startsWith('{'))) {
      return decompressJson(payloadStr);
    }
    return null;
  }

  async function pollCloudTopic(topic) {
    const url = `${CLOUD_RELAY_BASE}/${encodeURIComponent(topic)}/json?poll=1&since=all`;
    const res = await relayFetch(url);
    const text = await res.text();
    const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
    const items = [];
    for (const line of lines) {
      try {
        const ev = JSON.parse(line);
        const decoded = await decodificarMensagem(ev);
        if (decoded) {
          items.push({
            time: ev.time ? new Date(ev.time * 1000).toISOString() : new Date().toISOString(),
            envelope: decoded
          });
        }
      } catch (e) { /* ignora mensagem malformada */ }
    }
    return items;
  }

  /**
   * Assina um canal: uma conexão aberta (SSE) que chama `aoReceber(envelope)`
   * a cada mensagem nova. Conta como UMA requisição, em vez de uma a cada
   * consulta. Se cair, volta sozinha, esperando mais a cada falha.
   * Devolve a função que encerra a assinatura.
   */
  function assinarCanal(topic, aoReceber) {
    let es = null, parado = false, timer = null, tentativas = 0;
    const abrir = () => {
      if (parado || typeof EventSource === 'undefined') return;
      const espera = _relay.bloqueadoAte - Date.now();
      if (espera > 0) { timer = setTimeout(abrir, espera + 1000); return; }
      es = new EventSource(`${CLOUD_RELAY_BASE}/${encodeURIComponent(topic)}/sse`);
      es.onopen = () => { tentativas = 0; registrarSucessoRelay(); };
      es.onmessage = async (msg) => {
        try {
          const ev = JSON.parse(msg.data);
          const env = await decodificarMensagem(ev);
          if (env) aoReceber(env, ev);
        } catch (e) {}
      };
      es.onerror = () => {
        // Erro de HTTP (429, 5xx) fecha de vez; queda de rede o navegador reabre
        if (es && es.readyState === EventSource.CLOSED) {
          es = null;
          tentativas++;
          timer = setTimeout(abrir, Math.min(300000, 15000 * tentativas));
        }
      };
    };
    abrir();
    return () => {
      parado = true;
      clearTimeout(timer);
      if (es) es.close();
      es = null;
    };
  }

  // ==================== CHAVE SECRETA DA CONTA ====================
  //
  // Os canais da conta no relay (fichas: vd_usr_, mesas do Mestre: vd_mestre_)
  // usam uma chave aleatória guardada num arquivo da pasta do Drive. Só quem
  // entrou com o Google chega a ela; antes bastava saber o e-mail.

  const _chaveConferida = new Set();
  let _chavePromise = null;

  function chaveNoAparelho(email) {
    try { return localStorage.getItem(ACCOUNT_KEY_PREFIX + email) || ''; } catch (e) { return ''; }
  }

  function gerarChave() {
    const b = new Uint8Array(16);
    window.crypto.getRandomValues(b);
    return Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
  }

  /** A chave mais antiga do Drive (se dois aparelhos criarem juntos, vale a primeira) */
  async function lerChaveDoDrive() {
    const q = "appProperties has { key='vdType' and value='conta_chave' } and trashed = false";
    const res = await driveFetch(`https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(q)}&fields=files(id)&orderBy=createdTime&pageSize=1`);
    if (!res.ok) throw new Error('Não foi possível procurar a chave da conta (' + res.status + ').');
    const d = await res.json();
    const f = d.files && d.files[0];
    if (!f) return '';
    const media = await driveFetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(f.id)}?alt=media`);
    if (!media.ok) throw new Error('Não foi possível ler a chave da conta (' + media.status + ').');
    const j = await media.json();
    return j && /^[a-f0-9]{32}$/.test(j.chave) ? j.chave : '';
  }

  async function criarChaveNoDrive() {
    const folderId = await ensureFolder();
    const boundary = '-------vd_chave_' + Date.now().toString(36);
    const body = buildMultipartBody(
      {
        name: 'ValeDrone - chave da conta (nao apague).json',
        mimeType: 'application/json',
        parents: [folderId],
        appProperties: { vdType: 'conta_chave' }
      },
      { chave: gerarChave(), criadaEm: new Date().toISOString() },
      boundary
    );
    const res = await driveFetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id', {
      method: 'POST', headers: { 'Content-Type': `multipart/related; boundary=${boundary}` }, body
    });
    if (!res.ok) throw new Error('Não foi possível criar a chave da conta (' + res.status + ').');
    return lerChaveDoDrive();
  }

  /**
   * Chave da conta logada: a do aparelho, conferida no Drive uma vez por
   * página enquanto houver token. Sem token e sem chave guardada → ''
   * (os canais da conta ficam parados até o próximo login com Google).
   */
  async function chaveDaConta() {
    const user = getUser();
    const email = user && user.email;
    if (!email) return '';
    const local = chaveNoAparelho(email);
    if (!hasDriveToken() || _chaveConferida.has(email)) return local;
    if (!_chavePromise) {
      _chavePromise = (async () => {
        try {
          const chave = (await lerChaveDoDrive()) || (await criarChaveNoDrive());
          if (chave) {
            try { localStorage.setItem(ACCOUNT_KEY_PREFIX + email, chave); } catch (e) {}
            _chaveConferida.add(email);
            return chave;
          }
        } catch (e) {
          console.warn('Aviso ao obter a chave da conta:', e);
        }
        return local;
      })().finally(() => { _chavePromise = null; });
    }
    return _chavePromise;
  }

  /** Nome do canal da conta (ex.: 'vd_usr_' + chave), ou '' se não há chave */
  async function canalDaConta(prefixo) {
    const chave = await chaveDaConta();
    return chave ? prefixo + chave : '';
  }

  async function assinarFicha(charId, aoReceber) {
    if (!charId) return () => {};
    return assinarCanal('vd_chr_' + (await sha256Short(String(charId))), aoReceber);
  }

  function assinarMesa(mesaId, aoReceber) {
    if (!mesaId) return () => {};
    return assinarCanal('vd_mesa_' + String(mesaId).replace(/[^a-zA-Z0-9_-]/g, ''), aoReceber);
  }

  // ==================== LOGIN OAUTH GOOGLE DRIVE + FALLBACK ====================

  function getRedirectUri() {
    const origin = window.location.origin;
    const path = window.location.pathname || '/';
    if (path.startsWith('/dnd')) return origin + '/dnd/';
    if (path.startsWith('/rpg')) return origin + '/rpg/';
    return origin;
  }

  async function fetchUserInfo(accessToken) {
    const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${accessToken}` }
    });
    if (!res.ok) throw new Error('Falha ao obter dados da conta Google.');
    return res.json();
  }

  async function finalizeTokenLogin(accessToken, expiresInSec) {
    const prevAuth = getAuthState();
    const expiresIn = Number(expiresInSec || 3599);
    const expiresAt = Date.now() + expiresIn * 1000;
    let user = (prevAuth && prevAuth.user) || { email: '', name: 'Usuário Google', picture: '' };
    try {
      const info = await fetchUserInfo(accessToken);
      user = {
        email: (info.email || '').toLowerCase().trim(),
        name: info.name || info.given_name || info.email || 'Jogador',
        picture: info.picture || '',
        sub: info.sub || ''
      };
    } catch (err) {
      console.warn('Aviso ao ler perfil Google:', err);
    }
    const newState = { mode: 'oauth', accessToken, expiresAt, user };
    if (user.email) {
      try { localStorage.setItem(LOGIN_HINT_KEY, user.email); } catch (e) {}
    }
    saveAuthState(newState);
    return newState;
  }

  // Captura o token no retorno do redirecionamento OAuth (#access_token=...)
  (function handleOAuthHashCallback() {
    const hash = window.location.hash || '';
    if (!hash || (!hash.includes('access_token=') && !hash.includes('error='))) return;
    const params = new URLSearchParams(hash.replace(/^#/, ''));
    const accessToken = params.get('access_token');
    const error = params.get('error');
    const expiresIn = params.get('expires_in');
    const isPopup = window.name === 'vd_google_oauth_popup' || !!(window.opener && window.opener !== window);

    try {
      history.replaceState(null, document.title, window.location.pathname + window.location.search);
    } catch (e) {}

    if (error) {
      if (authBroadcast) {
        try { authBroadcast.postMessage({ type: 'vd-google-oauth-error', error }); } catch (e) {}
      }
      if (window.opener && window.opener !== window) {
        try { window.opener.postMessage({ type: 'vd-google-oauth-error', error }, window.location.origin); } catch (e) {}
      }
      if (isPopup) {
        setTimeout(() => { try { window.close(); } catch (e) {} }, 100);
      }
      return;
    }

    if (accessToken) {
      finalizeTokenLogin(accessToken, expiresIn).then((newState) => {
        if (authBroadcast) {
          try { authBroadcast.postMessage({ type: 'vd-google-oauth-success', auth: newState }); } catch (e) {}
        }
        if (window.opener && window.opener !== window) {
          try { window.opener.postMessage({ type: 'vd-google-oauth-success', auth: newState }, window.location.origin); } catch (e) {}
        }
        if (isPopup) {
          setTimeout(() => { try { window.close(); } catch (e) {} }, 150);
        }
      });
    }
  })();

  function startGoogleOAuthPopup(options = {}) {
    const clientId = getClientId();
    const prevAuth = getAuthState();
    let hintSalvo = '';
    try { hintSalvo = localStorage.getItem(LOGIN_HINT_KEY) || ''; } catch (e) {}
    const hintEmail = (options.loginHint || (prevAuth && prevAuth.user && prevAuth.user.email) || hintSalvo) || '';
    // Reconectar a mesma conta não precisa escolher conta de novo: costuma ser um clique
    const prompt = options.reconectar ? '' : (options.prompt || 'select_account');
    const redirectUri = getRedirectUri();

    const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    authUrl.searchParams.set('client_id', clientId);
    authUrl.searchParams.set('redirect_uri', redirectUri);
    authUrl.searchParams.set('response_type', 'token');
    authUrl.searchParams.set('scope', SCOPES);
    authUrl.searchParams.set('include_granted_scopes', 'true');
    if (prompt) authUrl.searchParams.set('prompt', prompt);
    if (hintEmail) authUrl.searchParams.set('login_hint', hintEmail);

    const w = 520;
    const h = 640;
    const left = Math.max(0, Math.round(window.screenX + (window.outerWidth - w) / 2));
    const top = Math.max(0, Math.round(window.screenY + (window.outerHeight - h) / 2));
    const popup = window.open(
      authUrl.toString(),
      'vd_google_oauth_popup',
      `width=${w},height=${h},left=${left},top=${top},menubar=no,toolbar=no,location=yes,status=no,resizable=yes,scrollbars=yes`
    );

    if (!popup) {
      window.location.href = authUrl.toString();
      return new Promise(() => {});
    }

    return new Promise((resolve, reject) => {
      let finished = false;
      const cleanup = () => {
        finished = true;
        window.removeEventListener('message', onMessage);
        window.removeEventListener('storage', onStorage);
        if (authBroadcast) authBroadcast.removeEventListener('message', onBroadcast);
        clearInterval(checkClosedTimer);
      };

      const onSuccess = (authObj) => {
        if (finished) return;
        cleanup();
        saveAuthState(authObj);
        try { popup.close(); } catch (e) {}
        resolve(authObj);
      };

      const onMessage = (ev) => {
        if (ev.origin !== window.location.origin) return;
        const data = ev.data;
        if (!data || typeof data !== 'object') return;
        if (data.type === 'vd-google-oauth-success' && data.auth) onSuccess(data.auth);
        else if (data.type === 'vd-google-oauth-error') {
          cleanup();
          reject(new Error('Erro no OAuth Google: ' + (data.error || 'acesso negado')));
        }
      };

      const onBroadcast = (ev) => {
        const data = ev.data;
        if (!data || typeof data !== 'object') return;
        if (data.type === 'vd-google-oauth-success' && data.auth) onSuccess(data.auth);
        else if (data.type === 'vd-google-oauth-error') {
          cleanup();
          reject(new Error('Erro no OAuth Google: ' + (data.error || 'acesso negado')));
        }
      };

      const onStorage = (ev) => {
        if (ev.key === AUTH_STORAGE_KEY && ev.newValue) {
          const st = getAuthState();
          if (isTokenValid(st)) onSuccess(st);
        }
      };

      window.addEventListener('message', onMessage);
      window.addEventListener('storage', onStorage);
      if (authBroadcast) authBroadcast.addEventListener('message', onBroadcast);

      const checkClosedTimer = setInterval(() => {
        if (finished) return;
        const st = getAuthState();
        if (st && st.mode === 'oauth' && isTokenValid(st) && (!prevAuth || st.expiresAt !== prevAuth.expiresAt)) {
          onSuccess(st);
          return;
        }
        try {
          if (popup.closed) {
            cleanup();
            const finalSt = getAuthState();
            if (isTokenValid(finalSt)) resolve(finalSt);
            else reject(new Error('Janela de login fechada.'));
          }
        } catch (e) {}
      }, 500);
    });
  }

  async function login(options = {}) {
    if (options && options.silent && hasDriveToken()) {
      return getAuthState();
    }
    // Conta já conhecida com o token vencido: reconecta a mesma conta.
    // Para trocar de conta, a pessoa sai primeiro.
    const opts = precisaReconectar() ? Object.assign({}, options, { reconectar: true }) : options;
    try {
      return await startGoogleOAuthPopup(opts);
    } catch (oauthErr) {
      if (oauthErr && /fechada/i.test(oauthErr.message)) {
        throw oauthErr;
      }
      return abrirModalErroLogin(opts, oauthErr);
    }
  }

  function reconectar() {
    return login({ reconectar: true });
  }

  /**
   * O login com Google falhou: mostra o motivo e um botão para tentar de novo
   * (o clique permite abrir a janela do Google). Não há mais login só com e-mail.
   */
  function abrirModalErroLogin(options = {}, oauthErr = null) {
    return new Promise((resolve, reject) => {
      let overlay = document.getElementById('vdLoginModal');
      if (overlay) overlay.remove();

      overlay = document.createElement('div');
      overlay.id = 'vdLoginModal';
      overlay.style.cssText = 'position:fixed;inset:0;background:rgba(2,6,23,0.85);backdrop-filter:blur(5px);display:flex;align-items:center;justify-content:center;z-index:99999;padding:1rem;font-family:Inter,Outfit,sans-serif;';

      // Mensagem de erro pode vir do endereço da página (#error=...): sempre escapada
      const motivo = oauthErr && oauthErr.message ? escHtml(oauthErr.message) : '';
      overlay.innerHTML = `
        <div style="background:#111827;border:1px solid #4c1d95;border-radius:16px;max-width:460px;width:100%;padding:1.5rem;color:#f8fafc;box-shadow:0 20px 50px rgba(0,0,0,0.7);">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.75rem;">
            <h3 style="margin:0;font-size:1.15rem;color:#f3e8ff;display:flex;align-items:center;gap:0.5rem;">
              🎲 Entrar com Google
            </h3>
            <button type="button" id="vdLgClose" aria-label="Fechar" style="background:none;border:none;color:#94a3b8;font-size:1.3rem;cursor:pointer;">✕</button>
          </div>
          <p style="font-size:0.85rem;color:#cbd5e1;margin:0 0 0.75rem;">Não foi possível concluir o login com o Google.</p>
          <p id="vdLgErro" style="font-size:0.8rem;color:#fca5a5;margin:0 0 0.9rem;"${motivo ? '' : ' hidden'}>${motivo}</p>
          <button type="button" id="vdLgOAuthBtn" style="width:100%;padding:0.7rem 1rem;border-radius:8px;border:none;background:linear-gradient(135deg,#2563eb,#7c3aed);color:#fff;font-weight:700;cursor:pointer;font-size:0.9rem;display:flex;align-items:center;justify-content:center;gap:0.5rem;">
            🔑 Tentar de novo
          </button>
          <p style="font-size:0.75rem;color:#94a3b8;margin:0.75rem 0 0;">Suas fichas continuam salvas neste aparelho enquanto isso.</p>
        </div>
      `;

      document.body.appendChild(overlay);

      overlay.querySelector('#vdLgClose').onclick = () => {
        overlay.remove();
        reject(new Error('Login cancelado.'));
      };

      overlay.querySelector('#vdLgOAuthBtn').onclick = async () => {
        try {
          const st = await startGoogleOAuthPopup(options);
          overlay.remove();
          resolve(st);
        } catch (err) {
          const p = overlay.querySelector('#vdLgErro');
          p.textContent = err && err.message ? err.message : 'Erro ao autenticar no Google.';
          p.hidden = false;
        }
      };
    });
  }

  function logout() {
    const user = getUser();
    if (user && user.email) {
      try { localStorage.removeItem(ACCOUNT_KEY_PREFIX + user.email); } catch (e) {}
      _chaveConferida.delete(user.email);
    }
    clearTimeout(_timerTokenVence);
    saveAuthState(null);
  }

  async function ensureValidToken(options = {}) {
    const auth = getAuthState();
    if (isTokenValid(auth)) return auth.accessToken;
    if (options.interactive) {
      const refreshed = await login(options);
      return refreshed.accessToken;
    }
    throw new Error(isLoggedIn() ? 'Reconecte sua conta Google.' : 'Faça login com sua conta Google primeiro.');
  }

  async function driveFetch(url, options = {}) {
    if (!hasDriveToken()) throw new Error('Sem token OAuth do Google Drive.');
    const auth = getAuthState();
    const headers = Object.assign({}, options.headers || {}, {
      Authorization: `Bearer ${auth.accessToken}`
    });
    const res = await fetch(url, Object.assign({}, options, { headers }));
    if (res.status === 401) marcarTokenVencido();
    return res;
  }

  // ==================== OPERAÇÕES GOOGLE DRIVE + NUVEM ====================

  async function ensureFolder() {
    const user = getUser();
    const cacheKey = FOLDER_CACHE_PREFIX + ((user && user.email) || 'default');
    try {
      const cachedId = localStorage.getItem(cacheKey);
      if (cachedId) {
        const check = await driveFetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(cachedId)}?fields=id,trashed`);
        if (check.ok) {
          const meta = await check.json();
          if (meta && meta.id && !meta.trashed) return meta.id;
        }
      }
    } catch (e) {}

    const q = "mimeType = 'application/vnd.google-apps.folder' and appProperties has { key='vdFolder' and value='fichas_dnd55' } and trashed = false";
    const searchUrl = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(q)}&fields=files(id,name)&pageSize=5`;
    const searchRes = await driveFetch(searchUrl);
    if (searchRes.ok) {
      const data = await searchRes.json();
      if (data.files && data.files.length > 0) {
        const folderId = data.files[0].id;
        try { localStorage.setItem(cacheKey, folderId); } catch (e) {}
        return folderId;
      }
    }

    const createRes = await driveFetch('https://www.googleapis.com/drive/v3/files?fields=id,name', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=UTF-8' },
      body: JSON.stringify({
        name: DRIVE_FOLDER_NAME,
        mimeType: 'application/vnd.google-apps.folder',
        appProperties: { vdFolder: 'fichas_dnd55' }
      })
    });
    if (!createRes.ok) {
      const errText = await createRes.text();
      throw new Error('Não foi possível criar pasta no Google Drive: ' + errText);
    }
    const folder = await createRes.json();
    try { localStorage.setItem(cacheKey, folder.id); } catch (e) {}
    return folder.id;
  }

  function buildMultipartBody(metadata, jsonObject, boundary) {
    const metaPart = JSON.stringify(metadata);
    const mediaPart = typeof jsonObject === 'string' ? jsonObject : JSON.stringify(jsonObject, null, 2);
    return (
      `--${boundary}\r\n` +
      `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
      `${metaPart}\r\n` +
      `--${boundary}\r\n` +
      `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
      `${mediaPart}\r\n` +
      `--${boundary}--`
    );
  }

  function safeProp(val, maxBytes = 80) {
    return String(val || '').trim().slice(0, maxBytes);
  }

  /**
   * Extrai a lista única de todas as mesas às quais uma ficha pertence
   * (suporta múltiplas mesas simultâneas em `mesasVinculadas` + legado `mesaVinculada`).
   */
  function extractMesasFromCharacter(characterObj, extraMesa = null) {
    const map = new Map();
    const add = (m) => {
      if (!m || !m.mesaId) return;
      const id = String(m.mesaId).trim();
      if (!id) return;
      const prev = map.get(id) || {};
      map.set(id, {
        mesaId: id,
        mestreEmail: String(m.mestreEmail || prev.mestreEmail || '').toLowerCase().trim(),
        nomeMesa: String(m.nomeMesa || prev.nomeMesa || 'Mesa do Mestre').trim(),
        driveFileId: m.driveFileId || prev.driveFileId || characterObj?.driveFileId || null,
        vinculadaEm: m.vinculadaEm || prev.vinculadaEm || new Date().toISOString()
      });
    };
    if (characterObj && Array.isArray(characterObj.mesasVinculadas)) {
      characterObj.mesasVinculadas.forEach(add);
    }
    if (characterObj && characterObj.mesaVinculada && characterObj.mesaVinculada.mesaId) {
      add(characterObj.mesaVinculada);
    }
    if (extraMesa && extraMesa.mesaId) {
      add(extraMesa);
    }
    return Array.from(map.values());
  }

  async function findDriveFileByCharId(charId) {
    if (!charId || !hasDriveToken()) return null;
    const cleanId = safeProp(charId, 50).replace(/'/g, "\\'");
    const q = `appProperties has { key='vdCharId' and value='${cleanId}' } and trashed = false`;
    const url = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(q)}&fields=files(id,name,modifiedTime,appProperties)&pageSize=5`;
    const res = await driveFetch(url);
    if (!res.ok) return null;
    const data = await res.json();
    return (data.files && data.files[0]) || null;
  }

  /**
   * Salva a ficha do jogador no Google Drive da conta E no canal de nuvem da conta/mesas
   * para garantir carregamento instantâneo em qualquer outro dispositivo e em todas as mesas vinculadas.
   */
  async function saveSheetToDrive(characterObj, options = {}) {
    if (!characterObj || !characterObj.id) throw new Error('Ficha inválida.');
    const user = getUser();
    const userEmail = ((user && user.email) || '').toLowerCase().trim();
    const donoAnterior = String(characterObj.driveOwnerEmail || '').toLowerCase().trim();
    const porMestre = options.updatedBy === 'mestre';
    // O Mestre incluindo a ficha de um jogador na mesa não vira dono dela: a
    // ficha não vai para o Drive nem para o canal da conta do Mestre.
    const souDono = !donoAnterior || donoAnterior === userEmail;
    const ownerEmail = (porMestre && !souDono ? donoAnterior : (userEmail || donoAnterior));
    const gravarNaConta = !porMestre || souDono;
    const nowIso = new Date().toISOString();
    const quemSalvou = porMestre ? 'mestre' : 'jogador';

    const extraMesa = options.mesaId
      ? { mesaId: options.mesaId, mestreEmail: options.mestreEmail || '', nomeMesa: options.nomeMesa || 'Mesa do Mestre' }
      : null;
    const todasMesas = extractMesasFromCharacter(characterObj, extraMesa);
    characterObj.mesasVinculadas = todasMesas;
    characterObj.mesaVinculada = todasMesas.length > 0 ? todasMesas[todasMesas.length - 1] : null;

    const mesaIdProp = safeProp(todasMesas.map(m => m.mesaId).join(','), 75);
    const mestreEmailProp = safeProp(
      (options.mestreEmail || (characterObj.mesaVinculada && characterObj.mesaVinculada.mestreEmail) || ''),
      75
    ).toLowerCase();

    let finalMeta = null;
    let nuvemFalhou = false;

    // 1. Grava o arquivo completo no Google Drive (se autenticado via OAuth)
    if (hasDriveToken() && gravarNaConta) {
      try {
        const charName = (characterObj.name || '').trim() || 'Personagem Sem Nome';
        const level1 = +characterObj.level1 || 1;
        const level2 = characterObj.class2 && characterObj.class2 !== 'none' ? (+characterObj.level2 || 0) : 0;
        const fileName = `${charName} - Nível ${level1 + level2}.dnd55.json`.replace(/[\\/:*?"<>|]+/g, '-');
        const appProperties = {
          vdType: 'ficha_dnd55',
          vdCharId: safeProp(characterObj.id, 50),
          vdMesa: mesaIdProp,
          vdMestre: mestreEmailProp,
          vdBy: safeProp(options.updatedBy || 'jogador', 15)
        };

        let existingDriveId = (characterObj.driveFileId && !String(characterObj.driveFileId).startsWith('cloud_'))
          ? characterObj.driveFileId
          : null;
        if (!existingDriveId) {
          const found = await findDriveFileByCharId(characterObj.id);
          if (found) existingDriveId = found.id;
        }

        const fullPayload = Object.assign({}, characterObj, {
          driveUpdatedAt: nowIso,
          driveOwnerEmail: ownerEmail,
          driveLastUpdatedBy: quemSalvou
        });
        const boundary = '-------vd_boundary_' + Date.now().toString(36);

        if (existingDriveId) {
          const body = buildMultipartBody({ name: fileName, appProperties }, fullPayload, boundary);
          const res = await driveFetch(
            `https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(existingDriveId)}?uploadType=multipart&fields=id,name,modifiedTime,appProperties`,
            { method: 'PATCH', headers: { 'Content-Type': `multipart/related; boundary=${boundary}` }, body }
          );
          if (res.ok) finalMeta = await res.json();
        }
        if (!finalMeta) {
          const folderId = await ensureFolder();
          const body = buildMultipartBody({ name: fileName, mimeType: 'application/json', parents: [folderId], appProperties }, fullPayload, boundary);
          const res = await driveFetch(
            'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,modifiedTime,appProperties',
            { method: 'POST', headers: { 'Content-Type': `multipart/related; boundary=${boundary}` }, body }
          );
          if (res.ok) {
            finalMeta = await res.json();
            if (finalMeta && finalMeta.id && todasMesas.length > 0) {
              shareSheetWithMaster(finalMeta.id).catch(() => {});
            }
          }
        }
      } catch (err) {
        console.warn('Aviso ao gravar no Google Drive OAuth:', err);
      }
    }

    const effectiveFileId = (finalMeta && finalMeta.id) || characterObj.driveFileId || `cloud_${characterObj.id}`;
    const effectiveMtime = (finalMeta && finalMeta.modifiedTime) || nowIso;

    characterObj.mesasVinculadas = todasMesas.map(m => Object.assign({}, m, { driveFileId: effectiveFileId }));
    if (characterObj.mesaVinculada) characterObj.mesaVinculada.driveFileId = effectiveFileId;

    const compactCopy = Object.assign({}, compactCharacterForCloud(characterObj), {
      driveFileId: effectiveFileId,
      driveUpdatedAt: effectiveMtime,
      driveModifiedTime: effectiveMtime,
      driveOwnerEmail: ownerEmail,
      driveLastUpdatedBy: quemSalvou,
      mesasVinculadas: characterObj.mesasVinculadas,
      mesaVinculada: characterObj.mesaVinculada
    });

    // 2. Publica também no canal de nuvem da conta Gmail (garante sincronia entre PC e celular mesmo se um deles estiver só no modo rápido)
    // Só no canal da conta logada, e só se a ficha é dela
    const userTopic = (gravarNaConta && souDono) ? await canalDaConta('vd_usr_') : '';
    if (userTopic) {
      try {
        await publishCloudTopic(userTopic, {
          t: 'sheet_save',
          updatedBy: quemSalvou,
          charId: characterObj.id,
          fileId: effectiveFileId,
          modifiedTime: effectiveMtime,
          ownerEmail,
          data: compactCopy
        });
      } catch (err) {
        nuvemFalhou = true;
        console.warn('Aviso ao publicar no canal da conta na nuvem:', err);
      }
    }

    // 3. Se vinculada a uma ou mais Mesas, publica no canal de TODAS as Mesas vinculadas em tempo real
    for (const m of todasMesas) {
      if (!m || !m.mesaId) continue;
      try {
        const mesaTopic = 'vd_mesa_' + String(m.mesaId).replace(/[^a-zA-Z0-9_-]/g, '');
        await publishCloudTopic(mesaTopic, {
          t: 'mesa_sheet',
          mesaId: m.mesaId,
          mestreEmail: m.mestreEmail || '',
          charId: characterObj.id,
          fileId: effectiveFileId,
          modifiedTime: effectiveMtime,
          updatedBy: options.updatedBy || 'jogador',
          ownerEmail,
          data: compactCopy
        });
      } catch (err) {
        nuvemFalhou = true;
        console.warn('Aviso ao publicar no canal da mesa:', m.mesaId, err);
      }
    }

    // `nuvemFalhou`: quem chamou deve tentar de novo mais tarde (ver /dnd)
    if (finalMeta) return Object.assign({}, finalMeta, { nuvemFalhou });
    return {
      id: effectiveFileId,
      name: `${characterObj.name || 'Ficha'}.dnd55.json`,
      modifiedTime: effectiveMtime,
      appProperties: {
        vdType: 'ficha_dnd55',
        vdCharId: String(characterObj.id),
        vdMesa: mesaIdProp,
        vdMestre: mestreEmailProp
      },
      nuvemFalhou
    };
  }

  /**
   * Remove o vínculo de uma ficha com uma mesa específica sem afetar outras mesas às quais ela pertença.
   */
  async function unlinkSheetFromMesa(characterObj, mesaId, options = {}) {
    if (!mesaId) return;
    const cleanMesaId = String(mesaId).trim();
    const charId = characterObj && characterObj.id ? String(characterObj.id) : '';
    const byMaster = !!(options && options.byMaster);
    const user = getUser();
    const userEmail = ((user && user.email) || '').toLowerCase().trim();
    const donoAnterior = String((characterObj && characterObj.driveOwnerEmail) || '').toLowerCase().trim();
    const souDono = !donoAnterior || donoAnterior === userEmail;

    // Ficha sendo excluída ou removida pelo Mestre sem ser dono dela:
    // só avisa a mesa (mesa_unlink), sem gravar cópia da ficha na conta do Mestre.
    if (characterObj && !characterObj._excluindo && (!byMaster || souDono)) {
      const restantes = extractMesasFromCharacter(characterObj).filter(m => m.mesaId !== cleanMesaId);
      characterObj.mesasVinculadas = restantes;
      characterObj.mesaVinculada = restantes.length > 0 ? restantes[restantes.length - 1] : null;
      try {
        await saveSheetToDrive(characterObj, { updatedBy: byMaster ? 'mestre' : 'jogador' });
      } catch (e) {}
    }
    if (charId) {
      try {
        const mesaTopic = 'vd_mesa_' + cleanMesaId.replace(/[^a-zA-Z0-9_-]/g, '');
        await publishCloudTopic(mesaTopic, {
          t: 'mesa_unlink',
          mesaId: cleanMesaId,
          charId,
          modifiedTime: new Date().toISOString()
        });
      } catch (e) {}
    }
  }

  async function shareSheetWithMaster(fileId) {
    if (!hasDriveToken() || !fileId || String(fileId).startsWith('cloud_')) return;
    try {
      await driveFetch(
        `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}/permissions`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json; charset=UTF-8' },
          body: JSON.stringify({ role: 'writer', type: 'anyone' })
        }
      );
    } catch (e) {}
  }

  const _cloudFilesCache = new Map();

  /**
   * Lista todas as fichas da conta logada (buscando tanto no Google Drive quanto no canal da conta na nuvem).
   */
  async function listMySheets() {
    const user = getUser();
    const resultsMap = new Map();
    const excluidas = {};

    // 1. Busca no Google Drive (se autenticado via OAuth)
    if (hasDriveToken()) {
      try {
        const q = "(appProperties has { key='vdType' and value='ficha_dnd55' } or name contains '.dnd55.json') and trashed = false";
        const url = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(q)}&fields=files(id,name,modifiedTime,appProperties)&pageSize=100`;
        const res = await driveFetch(url);
        if (res.ok) {
          const d = await res.json();
          (d.files || []).forEach(f => {
            const cid = (f.appProperties && f.appProperties.vdCharId) || f.id;
            resultsMap.set(cid, f);
          });
        }
      } catch (e) {
        console.warn('Aviso ao listar arquivos do Google Drive:', e);
      }
    }

    // 2. Busca também no canal de nuvem da conta Gmail (sincroniza entre dispositivos)
    const userTopic = await canalDaConta('vd_usr_');
    if (user && user.email && userTopic) {
      try {
        const items = await pollCloudTopic(userTopic);
        items.forEach(({ time, envelope }) => {
          if (!envelope || !envelope.charId) return;
          const cid = String(envelope.charId);
          if (envelope.t === 'sheet_delete') {
            resultsMap.delete(cid);
            excluidas[cid] = envelope.modifiedTime || time;
            return;
          }
          if (!envelope.data) return;
          // Cópia enviada pelo Mestre (versões antigas do /rpg mandavam a ficha
          // inteira para a conta do jogador): não é a ficha do jogador.
          if (envelope.updatedBy === 'mestre' || (!envelope.updatedBy && envelope.data.driveLastUpdatedBy === 'mestre')) return;
          // Excluída depois desta gravação: não volta.
          const apagadaEm = excluidas[cid];
          if (apagadaEm && !(String(envelope.data.editadoEm || '') > apagadaEm)) return;
          if (apagadaEm) delete excluidas[cid];
          const fid = envelope.fileId || `cloud_${cid}`;
          const mtime = envelope.modifiedTime || time;
          const cloudMeta = {
            id: fid,
            name: `${envelope.data.name || 'Ficha'}.dnd55.json`,
            modifiedTime: mtime,
            appProperties: { vdType: 'ficha_dnd55', vdCharId: cid },
            owners: [{ emailAddress: envelope.ownerEmail || user.email }]
          };
          _cloudFilesCache.set(fid, { meta: cloudMeta, data: envelope.data });

          const existing = resultsMap.get(cid);
          if (!existing || (mtime && existing.modifiedTime && mtime > existing.modifiedTime)) {
            resultsMap.set(cid, cloudMeta);
          }
        });
      } catch (e) {
        console.warn('Aviso ao listar fichas da nuvem:', e);
      }
    }

    const lista = Array.from(resultsMap.values());
    // { charId: quando foi excluída } — para os outros aparelhos tirarem a
    // ficha da lista local também, em vez de reenviá-la.
    lista.excluidas = excluidas;
    return lista;
  }

  async function listMesaSheets(mesaId) {
    if (!mesaId) return [];
    const cleanMesaId = String(mesaId).trim();
    const resultsMap = new Map();
    const unlinkedMap = new Map();
    const mesaTopic = 'vd_mesa_' + cleanMesaId.replace(/[^a-zA-Z0-9_-]/g, '');

    try {
      const items = await pollCloudTopic(mesaTopic);
      items.forEach(({ time, envelope }) => {
        if (!envelope || !envelope.charId) return;
        const cid = String(envelope.charId);
        const mtime = envelope.modifiedTime || time;
        if (envelope.t === 'mesa_unlink') {
          resultsMap.delete(cid);
          unlinkedMap.set(cid, mtime);
          return;
        }
        if (!envelope.data) return;
        // Uma cópia que o Mestre publicou não substitui a que o jogador enviou:
        // a do jogador é a ficha de verdade (nível, magias, itens).
        const anterior = resultsMap.get(cid);
        if (envelope.updatedBy === 'mestre' && anterior && anterior.appProperties && anterior.appProperties.vdBy === 'jogador') return;
        unlinkedMap.delete(cid);
        const fid = envelope.fileId || `cloud_${cid}`;
        const meta = {
          id: fid,
          name: `${envelope.data.name || 'Ficha'}.dnd55.json`,
          modifiedTime: mtime,
          appProperties: {
            vdType: 'ficha_dnd55',
            vdCharId: cid,
            vdMesa: cleanMesaId,
            vdBy: envelope.updatedBy || 'jogador'
          },
          owners: [{ emailAddress: envelope.ownerEmail || envelope.data.driveOwnerEmail || '' }]
        };
        _cloudFilesCache.set(fid, { meta, data: envelope.data });
        resultsMap.set(cid, meta);
      });
    } catch (e) {
      console.warn('Aviso ao ler canal da mesa na nuvem:', e);
    }

    // Se o Mestre está autenticado no Google Drive, busca também fichas do Drive cujos metadados incluem esta mesa
    if (hasDriveToken()) {
      try {
        const q = "appProperties has { key='vdType' and value='ficha_dnd55' } and trashed = false";
        const url = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(q)}&fields=files(id,name,modifiedTime,appProperties,owners(displayName,emailAddress))&pageSize=100`;
        const res = await driveFetch(url);
        if (res.ok) {
          const d = await res.json();
          (d.files || []).forEach(f => {
            const props = f.appProperties || {};
            const mesasStr = String(props.vdMesa || '');
            const mesasArr = mesasStr.split(',').map(s => s.trim()).filter(Boolean);
            if (!mesasArr.includes(cleanMesaId)) return;
            const cid = props.vdCharId || f.id;
            const unlinkTime = unlinkedMap.get(cid);
            if (unlinkTime && f.modifiedTime && f.modifiedTime <= unlinkTime) return;
            const existing = resultsMap.get(cid);
            if (!existing || (f.modifiedTime && existing.modifiedTime && f.modifiedTime > existing.modifiedTime)) {
              resultsMap.set(cid, f);
            }
          });
        }
      } catch (e) {}
    }

    return Array.from(resultsMap.values());
  }

  async function getFileMeta(fileId, options = {}) {
    if (!fileId) throw new Error('fileId ausente.');
    const charId = String(fileId).replace(/^cloud_/, '');
    if (!options.skipPatch) {
      try {
        const charTopic = 'vd_chr_' + (await sha256Short(charId));
        const items = await pollCloudTopic(charTopic);
        if (items.length > 0) {
          const last = items[items.length - 1];
          const env = last.envelope;
          // Este canal só traz o que o Mestre mudou. Versões antigas do /rpg
          // mandavam a ficha inteira ("master_update"): dela vale só a vida,
          // e ela não entra no cache como se fosse a ficha.
          const pacote = env && (env.patch || extrairPacoteDoMestre(env.data));
          if (pacote) {
            return {
              id: fileId,
              modifiedTime: env.modifiedTime || last.time,
              trashed: false,
              appProperties: { vdType: 'ficha_dnd55', vdCharId: charId, vdBy: 'mestre' },
              patch: pacote
            };
          }
        }
      } catch (e) {}
    }

    if (hasDriveToken() && !String(fileId).startsWith('cloud_')) {
      try {
        const res = await driveFetch(
          `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?fields=id,name,modifiedTime,appProperties,trashed,owners(displayName,emailAddress)`
        );
        if (res.ok) return res.json();
      } catch (e) {}
    }

    if (_cloudFilesCache.has(fileId)) {
      return _cloudFilesCache.get(fileId).meta;
    }

    return { id: fileId, modifiedTime: null, trashed: false };
  }

  async function getFileJson(fileId, options = {}) {
    if (options.forceDrive && hasDriveToken() && !String(fileId).startsWith('cloud_')) {
      try {
        const [metaRes, mediaRes] = await Promise.all([
          driveFetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?fields=id,name,modifiedTime,appProperties,trashed,owners(displayName,emailAddress)`),
          driveFetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`)
        ]);
        if (metaRes.ok && mediaRes.ok) {
          const meta = await metaRes.json();
          const data = await mediaRes.json();
          _cloudFilesCache.set(fileId, { meta, data });
          return { meta, data };
        }
      } catch (e) {}
    }
    if (_cloudFilesCache.has(fileId)) {
      const cached = _cloudFilesCache.get(fileId);
      if (hasDriveToken() && !String(fileId).startsWith('cloud_')) {
        try {
          const metaRes = await driveFetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?fields=id,name,modifiedTime,appProperties,trashed,owners(displayName,emailAddress)`);
          if (metaRes.ok) {
            const driveMeta = await metaRes.json();
            if (driveMeta.modifiedTime && (!cached.meta.modifiedTime || driveMeta.modifiedTime > cached.meta.modifiedTime)) {
              const mediaRes = await driveFetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`);
              if (mediaRes.ok) {
                const data = await mediaRes.json();
                return { meta: driveMeta, data };
              }
            }
          }
        } catch (e) {}
      }
      return cached;
    }
    if (hasDriveToken() && !String(fileId).startsWith('cloud_')) {
      try {
        const [metaRes, mediaRes] = await Promise.all([
          driveFetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?fields=id,name,modifiedTime,appProperties,trashed,owners(displayName,emailAddress)`),
          driveFetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`)
        ]);
        if (metaRes.ok && mediaRes.ok) {
          const meta = await metaRes.json();
          const data = await mediaRes.json();
          return { meta, data };
        }
      } catch (e) {}
    }
    await getFileMeta(fileId);
    if (_cloudFilesCache.has(fileId)) return _cloudFilesCache.get(fileId);
    throw new Error('Não foi possível baixar a ficha.');
  }

  /**
   * O Mestre mudou a vida de um personagem no /rpg (dano, cura, temporários,
   * testes contra a morte). Vai só esse pacote, nunca a ficha inteira: a cópia
   * que o Mestre guarda pode ser antiga e passaria por cima da do jogador.
   */
  async function updateLinkedSheetAsMaster(fileId, jsonDados, mesaId) {
    if (!jsonDados) throw new Error('Dados ausentes.');
    const nowIso = new Date().toISOString();
    const charId = String(jsonDados.id || fileId || '').replace(/^cloud_/, '');
    const fid = fileId || `cloud_${charId}`;
    const pacote = extrairPacoteDoMestre(jsonDados);
    if (!pacote) return { id: fid, modifiedTime: null };

    // 1. No Drive (quando o Mestre tem acesso ao arquivo): lê a versão de lá,
    //    troca só a vida e grava de volta. O resto da ficha não é tocado.
    if (hasDriveToken() && fid && !String(fid).startsWith('cloud_')) {
      try {
        const mediaRes = await driveFetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fid)}?alt=media`);
        if (mediaRes.ok) {
          const atual = await mediaRes.json();
          if (atual && String(atual.id || '') === charId) {
            const boundary = '-------vd_mestre_' + Date.now().toString(36);
            const body = buildMultipartBody({}, Object.assign(atual, pacote, { driveHpPeloMestreEm: nowIso }), boundary);
            await driveFetch(
              `https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(fid)}?uploadType=multipart&fields=id,modifiedTime`,
              { method: 'PATCH', headers: { 'Content-Type': `multipart/related; boundary=${boundary}` }, body }
            );
          }
        }
      } catch (e) {}
    }

    // 2. Canal individual da ficha: a tela do jogador aplica só a vida.
    if (charId) {
      try {
        const charTopic = 'vd_chr_' + (await sha256Short(charId));
        await publishCloudTopic(charTopic, {
          t: 'master_hp',
          charId,
          fileId: fid,
          mesaId: mesaId || '',
          modifiedTime: nowIso,
          updatedBy: 'mestre',
          patch: pacote
        });
      } catch (e) {}
    }

    return { id: fid, modifiedTime: nowIso, patch: pacote };
  }

  /**
   * Republica uma ficha já salva apenas nos canais das mesas às quais ela está vinculada.
   * Útil para renovar a presença da ficha no relay (que expira após ~12h) sem regravar no Drive.
   */
  async function republishSheetToMesas(characterObj, updatedBy = 'jogador') {
    if (!characterObj || !characterObj.id) return false;
    const todasMesas = extractMesasFromCharacter(characterObj);
    if (!todasMesas.length) return false;
    const user = getUser();
    const ownerEmail = String(characterObj.driveOwnerEmail || (user && user.email) || '').toLowerCase().trim();
    const effectiveFileId = characterObj.driveFileId || `cloud_${characterObj.id}`;
    const effectiveMtime = characterObj.driveModifiedTime || characterObj.driveUpdatedAt || characterObj.editadoEm || new Date().toISOString();
    const compactCopy = Object.assign({}, compactCharacterForCloud(characterObj), {
      driveFileId: effectiveFileId,
      driveUpdatedAt: effectiveMtime,
      driveModifiedTime: effectiveMtime,
      driveOwnerEmail: ownerEmail,
      driveLastUpdatedBy: updatedBy,
      mesasVinculadas: todasMesas,
      mesaVinculada: todasMesas[todasMesas.length - 1]
    });
    let ok = true;
    for (const m of todasMesas) {
      if (!m || !m.mesaId) continue;
      try {
        const mesaTopic = 'vd_mesa_' + String(m.mesaId).replace(/[^a-zA-Z0-9_-]/g, '');
        await publishCloudTopic(mesaTopic, {
          t: 'mesa_sheet',
          mesaId: m.mesaId,
          mestreEmail: m.mestreEmail || '',
          charId: characterObj.id,
          fileId: effectiveFileId,
          modifiedTime: effectiveMtime,
          updatedBy,
          ownerEmail,
          data: compactCopy
        });
      } catch (err) {
        ok = false;
        console.warn('Aviso ao republicar ficha no canal da mesa:', m.mesaId, err);
      }
    }
    return ok;
  }

  async function deleteFile(fileId, charId = '') {
    if (!fileId) return;
    _cloudFilesCache.delete(fileId);
    const user = getUser();
    const cid = charId || String(fileId).replace(/^cloud_/, '');
    const userTopic = cid ? await canalDaConta('vd_usr_') : '';
    if (userTopic) {
      try {
        await publishCloudTopic(userTopic, {
          t: 'sheet_delete',
          charId: cid,
          fileId,
          modifiedTime: new Date().toISOString()
        });
      } catch (e) {}
    }
    if (hasDriveToken()) {
      // Todas as cópias desta ficha no Drive (pode haver mais de uma, de
      // aparelhos que criaram o arquivo antes de saber o id do outro).
      const ids = new Set();
      if (!String(fileId).startsWith('cloud_')) ids.add(fileId);
      if (cid) {
        try {
          const q = `appProperties has { key='vdCharId' and value='${safeProp(cid, 50).replace(/'/g, "\\'")}' } and trashed = false`;
          const res = await driveFetch(`https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(q)}&fields=files(id)&pageSize=20`);
          if (res.ok) ((await res.json()).files || []).forEach(f => ids.add(f.id));
        } catch (e) {}
      }
      for (const id of ids) {
        try {
          await driveFetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(id)}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json; charset=UTF-8' },
            body: JSON.stringify({ trashed: true })
          });
        } catch (e) {}
      }
    }
  }

  let _ultimoHashMesasMestre = '';

  async function saveMasterSessionToDrive(sessionPayload) {
    const user = getUser();
    if (!user || !user.email) return null;
    const nowIso = new Date().toISOString();
    const payload = Object.assign({}, sessionPayload, {
      savedAt: nowIso,
      mestreEmail: user.email
    });

    // 1. Grava sessão completa no Google Drive (se autenticado via OAuth)
    if (hasDriveToken()) {
      try {
        const folderId = await ensureFolder();
        const q = "appProperties has { key='vdType' and value='rpg_master_session' } and trashed = false";
        const searchRes = await driveFetch(`https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(q)}&fields=files(id,name,modifiedTime)&orderBy=modifiedTime%20desc&pageSize=5`);
        let existingId = null;
        if (searchRes.ok) {
          const d = await searchRes.json();
          if (d.files && d.files[0]) existingId = d.files[0].id;
        }
        const boundary = '-------vd_session_' + Date.now().toString(36);
        const fileName = 'RPG Master - Sessão e Mesa.json';
        const appProperties = { vdType: 'rpg_master_session' };
        if (existingId) {
          const body = buildMultipartBody({ name: fileName, appProperties }, payload, boundary);
          await driveFetch(`https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(existingId)}?uploadType=multipart&fields=id,modifiedTime`, {
            method: 'PATCH', headers: { 'Content-Type': `multipart/related; boundary=${boundary}` }, body
          });
        } else {
          const body = buildMultipartBody({ name: fileName, mimeType: 'application/json', parents: [folderId], appProperties }, payload, boundary);
          await driveFetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,modifiedTime', {
            method: 'POST', headers: { 'Content-Type': `multipart/related; boundary=${boundary}` }, body
          });
        }
      } catch (e) {
        console.warn('Aviso ao salvar sessão do Mestre no Drive:', e);
      }
    }

    // 2. Publica índice leve das mesas do Mestre na nuvem (funciona entre dispositivos e guia anônima)
    try {
      const mesasResumo = (Array.isArray(payload.mesas) ? payload.mesas : [])
        .filter(m => m && m.id)
        .map(m => ({ id: String(m.id).trim(), nome: String(m.nome || 'Mesa ValeDrone RPG').trim() }));
      if (payload.mesa && payload.mesa.id && !mesasResumo.some(m => m.id === payload.mesa.id)) {
        mesasResumo.push({ id: String(payload.mesa.id).trim(), nome: String(payload.mesa.nome || 'Mesa ValeDrone RPG').trim() });
      }
      const activeMesaId = (payload.mesa && payload.mesa.id) || (mesasResumo[0] && mesasResumo[0].id) || '';
      const assinatura = JSON.stringify({ activeMesaId, mesasResumo });
      const masterTopic = await canalDaConta('vd_mestre_');
      if (masterTopic && mesasResumo.length > 0 && assinatura !== _ultimoHashMesasMestre) {
        await publishCloudTopic(masterTopic, {
          t: 'master_mesas',
          savedAt: nowIso,
          mestreEmail: user.email,
          activeMesaId,
          mesas: mesasResumo
        });
        _ultimoHashMesasMestre = assinatura;
      }
    } catch (e) {
      console.warn('Aviso ao publicar índice de mesas do Mestre na nuvem:', e);
    }

    return { ok: true, savedAt: nowIso };
  }

  async function loadMasterSessionFromDrive() {
    const user = getUser();
    if (!user || !user.email) return null;

    let driveSession = null;
    let cloudIndex = null;

    // 1. Lê sessão completa do Google Drive
    if (hasDriveToken()) {
      try {
        const q = "appProperties has { key='vdType' and value='rpg_master_session' } and trashed = false";
        const searchRes = await driveFetch(`https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(q)}&fields=files(id,name,modifiedTime)&orderBy=modifiedTime%20desc&pageSize=5`);
        if (searchRes.ok) {
          const d = await searchRes.json();
          if (d.files && d.files[0]) {
            const mediaRes = await driveFetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(d.files[0].id)}?alt=media`);
            if (mediaRes.ok) {
              const parsed = await mediaRes.json();
              if (parsed && typeof parsed === 'object') {
                driveSession = parsed;
                if (!driveSession.savedAt && d.files[0].modifiedTime) {
                  driveSession.savedAt = d.files[0].modifiedTime;
                }
              }
            }
          }
        }
      } catch (e) {
        console.warn('Aviso ao carregar sessão do Mestre do Drive:', e);
      }
    }

    // 2. Lê índice de mesas do Mestre no canal de nuvem da conta
    try {
      const masterTopic = await canalDaConta('vd_mestre_');
      const items = masterTopic ? await pollCloudTopic(masterTopic) : [];
      for (let i = items.length - 1; i >= 0; i--) {
        const env = items[i] && items[i].envelope;
        if (env && env.t === 'master_mesas' && Array.isArray(env.mesas) && env.mesas.length > 0) {
          cloudIndex = env;
          break;
        }
      }
    } catch (e) {
      console.warn('Aviso ao carregar mesas do Mestre na nuvem:', e);
    }

    // 3. Fallback: se ainda não encontrou mesas salvas, procura mesas vinculadas às fichas no Drive
    const mesasDescobertas = [];
    if (!driveSession && !cloudIndex && hasDriveToken()) {
      try {
        const q = "appProperties has { key='vdType' and value='ficha_dnd55' } and trashed = false";
        const res = await driveFetch(`https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(q)}&fields=files(id,appProperties)&pageSize=50`);
        if (res.ok) {
          const d = await res.json();
          const idsVistos = new Set();
          (d.files || []).forEach(f => {
            const props = f.appProperties || {};
            const mestreProp = String(props.vdMestre || '').toLowerCase().trim();
            if (mestreProp && mestreProp !== user.email) return;
            String(props.vdMesa || '').split(',').map(s => s.trim()).filter(Boolean).forEach(mid => {
              if (!idsVistos.has(mid)) {
                idsVistos.add(mid);
                mesasDescobertas.push({ id: mid, nome: 'Mesa Recuperada (' + mid.slice(-4) + ')' });
              }
            });
          });
        }
      } catch (e) {}
    }

    if (!driveSession && !cloudIndex && mesasDescobertas.length === 0) return null;

    // Mescla todas as mesas encontradas preservando o conteúdo completo vindo do Drive
    const mapaMesas = new Map();
    const adicionarMesa = (m) => {
      if (!m || !m.id) return;
      const id = String(m.id).trim();
      if (!id) return;
      const prev = mapaMesas.get(id) || {};
      mapaMesas.set(id, Object.assign({
        id,
        nome: String(m.nome || prev.nome || 'Mesa ValeDrone RPG').trim(),
        fichas: Array.isArray(m.fichas) ? m.fichas : (prev.fichas || []),
        entities: Array.isArray(m.entities) ? m.entities : (prev.entities || []),
        notes: typeof m.notes === 'string' ? m.notes : (prev.notes || ''),
        currentTurn: m.currentTurn ?? prev.currentTurn ?? 0,
        round: m.round ?? prev.round ?? 1,
        turnoId: m.turnoId ?? prev.turnoId ?? null,
        registro: Array.isArray(m.registro) ? m.registro : (prev.registro || []),
        diario: Array.isArray(m.diario) ? m.diario : (prev.diario || [])
      }, prev, m));
    };

    if (driveSession) {
      if (Array.isArray(driveSession.mesas)) driveSession.mesas.forEach(adicionarMesa);
      if (driveSession.mesa && driveSession.mesa.id) {
        adicionarMesa(Object.assign({}, driveSession.mesa, {
          fichas: driveSession.fichas,
          entities: driveSession.entities,
          notes: driveSession.notes,
          currentTurn: driveSession.currentTurn,
          round: driveSession.round,
          turnoId: driveSession.turnoId,
          registro: driveSession.registro,
          diario: driveSession.diario
        }));
      }
    }
    if (cloudIndex && Array.isArray(cloudIndex.mesas)) {
      cloudIndex.mesas.forEach(adicionarMesa);
    }
    mesasDescobertas.forEach(adicionarMesa);

    const mesas = Array.from(mapaMesas.values());
    if (mesas.length === 0) return null;

    // Define qual mesa deve ficar ativa (a mais recentemente salva entre Drive e Cloud)
    let activeId = (driveSession && driveSession.mesa && driveSession.mesa.id) || '';
    if (cloudIndex && cloudIndex.activeMesaId) {
      const cloudMaisNovo = !driveSession || !driveSession.savedAt || (cloudIndex.savedAt && cloudIndex.savedAt >= driveSession.savedAt);
      if (cloudMaisNovo || !activeId) activeId = cloudIndex.activeMesaId;
    }
    const mesaAtivaObj = mapaMesas.get(activeId) || mesas[0];

    return Object.assign({}, driveSession || {}, {
      mesa: { id: mesaAtivaObj.id, nome: mesaAtivaObj.nome },
      mesas,
      fichas: mesaAtivaObj.fichas || (driveSession && driveSession.fichas) || [],
      entities: mesaAtivaObj.entities || (driveSession && driveSession.entities) || [],
      notes: mesaAtivaObj.notes ?? (driveSession && driveSession.notes) ?? '',
      currentTurn: mesaAtivaObj.currentTurn ?? 0,
      round: mesaAtivaObj.round ?? 1,
      turnoId: mesaAtivaObj.turnoId ?? null,
      registro: mesaAtivaObj.registro || [],
      diario: mesaAtivaObj.diario || [],
      savedAt: (driveSession && driveSession.savedAt) || (cloudIndex && cloudIndex.savedAt) || null
    });
  }

  function openClientIdModal() {
    return login();
  }

  window.VDGoogleDrive = {
    getClientId,
    setClientId,
    hasClientId,
    hasDriveToken,
    openClientIdModal,
    getAuthState,
    isLoggedIn,
    getUser,
    login,
    reconectar,
    precisaReconectar,
    logout,
    ensureValidToken,
    ensureFolder,
    extractMesasFromCharacter,
    saveSheetToDrive,
    republishSheetToMesas,
    unlinkSheetFromMesa,
    shareSheetWithMaster,
    listMySheets,
    listMesaSheets,
    getFileMeta,
    getFileJson,
    updateLinkedSheetAsMaster,
    deleteFile,
    saveMasterSessionToDrive,
    loadMasterSessionFromDrive,
    assinarFicha,
    assinarMesa,
    estadoNuvem
  };
})();
