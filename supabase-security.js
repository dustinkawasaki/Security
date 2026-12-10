/* VEXORA Security – Supabase Auth + owner-scoped device registry.
   The publishable key is intentionally public. Never put a Supabase secret/service-role key here.
   This module does not transmit camera media and does not claim E2EE. */
(() => {
  'use strict';
  const CONFIG = Object.freeze({
    url: 'https://chrnvowlgjqfwnbzycir.supabase.co',
    publishableKey: 'sb_publishable_IgtGFJYcccTISYb4t2CHPw_4FskQh2H',
    sessionKey: 'vexora.security.supabase.session.v1'
  });
  const encoder = new TextEncoder();
  const readSession = () => {
    try {
      const value = sessionStorage.getItem(CONFIG.sessionKey);
      return value ? JSON.parse(value) : null;
    } catch { return null; }
  };
  let session = readSession();

  function saveSession(value) {
    session = value || null;
    try {
      if (session?.access_token) sessionStorage.setItem(CONFIG.sessionKey, JSON.stringify(session));
      else sessionStorage.removeItem(CONFIG.sessionKey);
    } catch { throw new Error('Die Sitzung konnte nicht sicher im Sitzungsspeicher abgelegt werden.'); }
  }
  async function request(path, options = {}, retry = true) {
    const method = String(options.method || "GET").toUpperCase();
    if (!window.VexoraSecurityNetworkPolicy?.isAllowedRequest(path, method, CONFIG.url)) {
      throw new Error("Die Security-Anfrage wurde durch die lokale API-Freigabe blockiert.");
    }
    const target = new URL(path, CONFIG.url);
    const headers = new Headers(options.headers || {});
    headers.set('apikey', CONFIG.publishableKey);
    headers.set('Content-Type', 'application/json');
    if (session?.access_token) headers.set('Authorization', 'Bearer ' + session.access_token);
    const response = await fetch(target.toString(), {
      ...options, headers, cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer'
    });
    if (response.status === 401 && retry && session?.refresh_token && !path.includes('/auth/v1/token')) {
      const refreshed = await request('/auth/v1/token?grant_type=refresh_token', {
        method: 'POST', body: JSON.stringify({ refresh_token: session.refresh_token })
      }, false);
      if (refreshed?.access_token) {
        saveSession(refreshed);
        return request(path, options, false);
      }
    }
    const raw = await response.text();
    let data = {};
    try { data = raw ? JSON.parse(raw) : {}; } catch { data = { message: raw }; }
    if (!response.ok) {
      const message = data.msg || data.message || data.error_description || data.error || ('HTTP ' + response.status);
      throw new Error(String(message).slice(0, 240));
    }
    return data;
  }
  async function signUp(email, password) {
    const data = await request('/auth/v1/signup', { method: 'POST', body: JSON.stringify({ email, password }) }, false);
    if (data.access_token) saveSession(data);
    return data;
  }
  async function signIn(email, password) {
    const data = await request('/auth/v1/token?grant_type=password', { method: 'POST', body: JSON.stringify({ email, password }) }, false);
    if (!data.access_token || !data.user?.id) throw new Error('Anmeldung lieferte keine gültige Sitzung.');
    saveSession(data);
    return data.user;
  }
  async function verifyCredentials(email, password) {
    const data = await request('/auth/v1/token?grant_type=password', { method: 'POST', body: JSON.stringify({ email, password }) }, false);
    if (!data.user?.id) throw new Error('Kontoprüfung lieferte keine gültige Benutzeridentität.');
    return { id: data.user.id, email: data.user.email || email };
  }
  async function signOut() {
    try { if (session?.access_token) await request('/auth/v1/logout', { method: 'POST', body: '{}' }, false); }
    finally { saveSession(null); }
  }
  async function getUser() {
    if (!session?.access_token) return null;
    try { return await request('/auth/v1/user', { method: 'GET' }); }
    catch (error) { if (error instanceof TypeError) throw new Error('Supabase ist momentan nicht erreichbar. Deine gespeicherte Sitzung bleibt erhalten; prüfe deine Internetverbindung und versuche es erneut.'); saveSession(null); return null; }
  }
  async function rpc(name, args) {
    if (!session?.access_token) throw new Error('Bitte zuerst anmelden.');
    return request('/rest/v1/rpc/' + encodeURIComponent(name), { method: 'POST', body: JSON.stringify(args) });
  }
  async function listDevices() {
    if (!session?.access_token) return [];
    const rows = await request('/rest/v1/security_devices?select=id,label,fingerprint,status,created_at,last_seen_at,revoked_at&order=created_at.desc', { method: 'GET' });
    return Array.isArray(rows) ? rows : [];
  }
  async function registerDevice(label, identityPackage) {
    const pkg = typeof identityPackage === 'string' ? JSON.parse(identityPackage) : identityPackage;
    if (!pkg || pkg.version !== 1 || typeof pkg.fingerprint !== 'string') throw new Error('Ungültige lokale Geräteidentität.');
    const fingerprint = pkg.fingerprint.replace(/[^a-fA-F0-9]/g, '').toUpperCase();
    if (!/^[A-F0-9]{64}$/.test(fingerprint)) throw new Error('Ungültiger SHA-256-Fingerprint.');
    return rpc('security_register_device', {
      p_label: String(label || 'VEXORA Browser').trim().slice(0, 80),
      p_public_key: pkg,
      p_fingerprint: fingerprint
    });
  }
  async function approveDevice(id) { return rpc('security_approve_device', { p_device_id: id }); }
  function getAccessToken() { return session?.access_token || null; }
  async function listAIMemory() {
    if (!session?.access_token) return [];
    const rows = await request('/rest/v1/vexora_ai_memory?select=id,memory_type,content,source,review_status,created_at&order=created_at.desc&limit=100', { method: 'GET' });
    return Array.isArray(rows) ? rows : [];
  }
  async function saveAIMemory(content, memoryType = 'note') {
    if (!session?.access_token) return false;
    const user = await getUser();
    if (!user?.id) throw new Error('Bitte zuerst anmelden.');
    const text = String(content || '').trim().slice(0, 2000);
    if (!text) throw new Error('Die Notiz ist leer.');
    return request('/rest/v1/vexora_ai_memory', {
      method: 'POST',
      headers: { 'Prefer': 'return=minimal' },
      body: JSON.stringify({ user_id: user.id, memory_type: ['preference','fact','instruction','note'].includes(memoryType) ? memoryType : 'note', content: text, source: 'explicit-user-entry', review_status: 'draft' })
    });
  }
  async function deleteAIMemory(id) {
    if (!session?.access_token) throw new Error('Bitte zuerst anmelden.');
    if (!/^[0-9a-f-]{36}$/i.test(String(id || ''))) throw new Error('Ungültige Notiz-ID.');
    return request('/rest/v1/vexora_ai_memory?id=eq.' + encodeURIComponent(id), { method: 'DELETE' });
  }
  async function revokeDevice(id) { return rpc('security_revoke_device', { p_device_id: id }); }

  window.VexoraSupabaseSecurity = Object.freeze({
    configured: true,
    getUser, signUp, signIn, verifyCredentials, signOut, listDevices, registerDevice, approveDevice, revokeDevice, getAccessToken, listAIMemory, saveAIMemory, deleteAIMemory
  });
})();