/* VEXORA DEVICE CRYPTO – local cryptographic foundation.
 * This module is NOT a complete camera E2EE transport or pairing server.
 * Private ECDH keys are non-exportable and stored locally in IndexedDB.
 * Peer identity must be verified out-of-band by matching its SHA-256 fingerprint.
 */
(function (global) {
  'use strict';

  const DB_NAME = 'vexora-device-identity';
  const STORE = 'keys';
  const VERSION = 1;
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();

  function toBase64(bytes) {
    let binary = '';
    for (const byte of new Uint8Array(bytes)) binary += String.fromCharCode(byte);
    return btoa(binary);
  }
  function fromBase64(value) {
    const binary = atob(value);
    return Uint8Array.from(binary, ch => ch.charCodeAt(0));
  }
  function toHex(bytes) {
    return Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, '0')).join('');
  }
  function openDb() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, VERSION);
      request.onupgradeneeded = () => request.result.createObjectStore(STORE);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error('Identity storage unavailable'));
    });
  }
  async function dbRequest(mode, action) {
    const db = await openDb();
    try {
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE, mode);
        const request = action(tx.objectStore(STORE));
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error || new Error('Identity storage operation failed'));
        tx.onabort = () => reject(tx.error || new Error('Identity storage transaction aborted'));
      });
    } finally { db.close(); }
  }
  async function fingerprint(publicKey) {
    const digest = await crypto.subtle.digest('SHA-256', publicKey);
    return toHex(digest);
  }
  async function getExistingIdentity() {
    return dbRequest('readonly', store => store.get('identity'));
  }
  async function getIdentity() {
    let identity = await getExistingIdentity();
    if (identity) return identity;
    const pair = await crypto.subtle.generateKey(
      { name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveBits']
    );
    const publicKey = new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey));
    identity = {
      id: crypto.randomUUID(),
      privateKey: pair.privateKey,
      publicKey: toBase64(publicKey),
      fingerprint: await fingerprint(publicKey),
      createdAt: new Date().toISOString()
    };
    await dbRequest('readwrite', store => store.put(identity, 'identity'));
    return identity;
  }
  async function exportIdentity() {
    const identity = await getIdentity();
    return {
      version: 1,
      algorithm: 'ECDH-P256-HKDF-SHA256-AES-256-GCM',
      deviceId: identity.id,
      publicKey: identity.publicKey,
      fingerprint: identity.fingerprint
    };
  }
  async function inspectPeer(packageText) {
    const peer = typeof packageText === 'string' ? JSON.parse(packageText) : packageText;
    if (!peer || peer.version !== 1 ||
        peer.algorithm !== 'ECDH-P256-HKDF-SHA256-AES-256-GCM' ||
        typeof peer.deviceId !== 'string' || typeof peer.publicKey !== 'string') {
      throw new TypeError('Unsupported or invalid VEXORA device identity');
    }
    const raw = fromBase64(peer.publicKey);
    if (raw.length !== 65 || raw[0] !== 4) throw new TypeError('Invalid P-256 public key');
    const actual = await fingerprint(raw);
    if (actual !== peer.fingerprint) throw new Error('Public key fingerprint does not match package');
    return { ...peer, fingerprint: actual };
  }
  async function deriveSharedKey(peerPackage, expectedFingerprint) {
    const peer = await inspectPeer(peerPackage);
    const expected = String(expectedFingerprint || '').toLowerCase().replace(/[^a-f0-9]/g, '');
    if (expected.length !== 64 || expected !== peer.fingerprint) {
      throw new Error('Peer fingerprint was not independently verified. Pairing refused.');
    }
    const own = await getIdentity();
    if (peer.deviceId === own.id) throw new Error('Cannot pair a device with itself');
    const peerPublic = await crypto.subtle.importKey(
      'raw', fromBase64(peer.publicKey), { name: 'ECDH', namedCurve: 'P-256' }, false, []
    );
    const bits = await crypto.subtle.deriveBits({ name: 'ECDH', public: peerPublic }, own.privateKey, 256);
    const hkdfKey = await crypto.subtle.importKey('raw', bits, 'HKDF', false, ['deriveKey']);
    const ids = [own.id, peer.deviceId].sort();
    const salt = await crypto.subtle.digest('SHA-256', encoder.encode('VEXORA-PAIR-v1|' + ids.join('|')));
    const aesKey = await crypto.subtle.deriveKey(
      { name: 'HKDF', hash: 'SHA-256', salt, info: encoder.encode('VEXORA-DEVICE-SESSION-v1') },
      hkdfKey, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']
    );
    return { peer, aesKey };
  }
  async function encrypt(aesKey, value) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const aad = encoder.encode('VEXORA-MEDIA-PACKET-v1');
    const plaintext = encoder.encode(typeof value === 'string' ? value : JSON.stringify(value));
    const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: aad, tagLength: 128 }, aesKey, plaintext);
    return { version: 1, iv: toBase64(iv), ciphertext: toBase64(ciphertext) };
  }
  async function decrypt(aesKey, packet) {
    if (!packet || packet.version !== 1) throw new TypeError('Unsupported encrypted packet');
    const iv = fromBase64(packet.iv);
    if (iv.length !== 12) throw new TypeError('Invalid AES-GCM nonce');
    const aad = encoder.encode('VEXORA-MEDIA-PACKET-v1');
    const plaintext = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv, additionalData: aad, tagLength: 128 },
      aesKey, fromBase64(packet.ciphertext)
    );
    return decoder.decode(plaintext);
  }
  async function deriveSessionKeys(peerPackage, expectedFingerprint, options = {}) {
    const peer = await inspectPeer(peerPackage);
    const expected = String(expectedFingerprint || '').toLowerCase().replace(/[^a-f0-9]/g, '');
    if (expected.length !== 64 || expected !== peer.fingerprint) throw new Error('Peer fingerprint was not independently verified. Pairing refused.');
    const own = await getIdentity();
    if (peer.deviceId === own.id) throw new Error('Cannot pair a device with itself');
    const sessionId = String(options.sessionId || '');
    const initiatorDeviceId = String(options.initiatorDeviceId || '');
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(sessionId)) throw new TypeError('A verified session UUID is required');
    if (initiatorDeviceId !== own.id && initiatorDeviceId !== peer.deviceId) throw new TypeError('Invalid session initiator');
    const peerPublic = await crypto.subtle.importKey('raw', fromBase64(peer.publicKey), { name: 'ECDH', namedCurve: 'P-256' }, false, []);
    const bits = await crypto.subtle.deriveBits({ name: 'ECDH', public: peerPublic }, own.privateKey, 256);
    const hkdfKey = await crypto.subtle.importKey('raw', bits, 'HKDF', false, ['deriveKey']);
    const ids = [own.id, peer.deviceId].sort();
    const salt = await crypto.subtle.digest('SHA-256', encoder.encode('VEXORA-PAIR-v2|' + sessionId + '|' + ids.join('|')));
    const deriveDirection = direction => crypto.subtle.deriveKey(
      { name: 'HKDF', hash: 'SHA-256', salt, info: encoder.encode('VEXORA-E2EE-v2|' + direction) },
      hkdfKey, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']
    );
    const aToB = await deriveDirection(ids[0] + '->' + ids[1]);
    const bToA = await deriveDirection(ids[1] + '->' + ids[0]);
    const isA = own.id === ids[0];
    return {
      version: 2, sessionId, localDeviceId: own.id, peerDeviceId: peer.deviceId,
      sendKey: isA ? aToB : bToA, receiveKey: isA ? bToA : aToB,
      sendSequence: 0n, receiveHighest: -1n, receiveWindow: 0n
    };
  }
  function packetAad(session, sender, recipient, sequence) {
    return encoder.encode('VEXORA-E2EE-PACKET-v2|' + session.sessionId + '|' + sender + '|' + recipient + '|' + sequence);
  }
  async function encryptPacket(session, value) {
    if (!session || session.version !== 2 || !session.sendKey) throw new TypeError('Invalid VEXORA v2 session');
    const sequence = session.sendSequence;
    if (sequence > 18446744073709551615n) throw new Error('Session sequence exhausted; rotate session keys');
    session.sendSequence = sequence + 1n;
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const plaintext = encoder.encode(typeof value === 'string' ? value : JSON.stringify(value));
    const ciphertext = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv, additionalData: packetAad(session, session.localDeviceId, session.peerDeviceId, sequence), tagLength: 128 },
      session.sendKey, plaintext
    );
    return { version: 2, sessionId: session.sessionId, senderDeviceId: session.localDeviceId, sequence: sequence.toString(), iv: toBase64(iv), ciphertext: toBase64(ciphertext) };
  }
  function packetWasSeen(session, sequence) {
    if (session.receiveHighest < 0n || sequence > session.receiveHighest) return false;
    const distance = session.receiveHighest - sequence;
    return distance >= 64n || (session.receiveWindow & (1n << distance)) !== 0n;
  }
  function markPacketSeen(session, sequence) {
    if (session.receiveHighest < 0n || sequence > session.receiveHighest) {
      const shift = session.receiveHighest < 0n ? 64n : sequence - session.receiveHighest;
      session.receiveWindow = shift >= 64n ? 1n : ((session.receiveWindow << shift) | 1n) & ((1n << 64n) - 1n);
      session.receiveHighest = sequence;
    } else {
      const distance = session.receiveHighest - sequence;
      session.receiveWindow |= 1n << distance;
    }
  }
  async function decryptPacket(session, packet) {
    if (!session || session.version !== 2 || !session.receiveKey || !packet || packet.version !== 2 ||
        packet.sessionId !== session.sessionId || packet.senderDeviceId !== session.peerDeviceId ||
        !/^(0|[1-9][0-9]{0,19})$/.test(String(packet.sequence || ''))) throw new TypeError('Invalid VEXORA v2 packet');
    const sequence = BigInt(packet.sequence);
    if (sequence > 18446744073709551615n || packetWasSeen(session, sequence)) throw new Error('Replayed or expired packet rejected');
    const iv = fromBase64(packet.iv);
    if (iv.length !== 12) throw new TypeError('Invalid AES-GCM nonce');
    const plaintext = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv, additionalData: packetAad(session, packet.senderDeviceId, session.localDeviceId, sequence), tagLength: 128 },
      session.receiveKey, fromBase64(packet.ciphertext)
    );
    if (packetWasSeen(session, sequence)) throw new Error('Replayed packet rejected');
    markPacketSeen(session, sequence);
    return decoder.decode(plaintext);
  }
  async function deleteIdentity() {
    await dbRequest('readwrite', store => store.delete('identity'));
  }

  global.VexoraDeviceCrypto = Object.freeze({
    getIdentity, getExistingIdentity, exportIdentity, inspectPeer, deriveSharedKey, encrypt, decrypt, deriveSessionKeys, encryptPacket, decryptPacket, deleteIdentity
  });
})(window);
