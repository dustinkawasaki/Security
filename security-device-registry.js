/* VEXORA Security – conservative multi-vendor device registry.
   This registers device metadata only. It deliberately does not probe networks,
   change alarm states, pair radios, or claim a hardware connection without a
   verified vendor driver and a documented protocol. */
(() => {
  'use strict';
  const STORAGE_KEY = 'vexora.security.devices.v1';
  const CATEGORIES = [
    ['smoke_detector', 'Rauchmelder'],
    ['carbon_monoxide_detector', 'Kohlenmonoxidmelder (CO)'],
    ['heat_detector', 'Hitzemelder'],
    ['glass_break_sensor', 'Glasbruchmelder'],
    ['vibration_sensor', 'Erschütterungsmelder'],
    ['panic_button', 'Notruftaster'],
    ['environmental_sensor', 'Raumklima-/Umgebungssensor'],
    ['alarm_panel', 'Alarmanlage / Zentrale'],
    ['door_contact', 'Türkontakt'],
    ['window_contact', 'Fensterkontakt'],
    ['motion_sensor', 'Bewegungsmelder'],
    ['water_leak', 'Wassermelder'],
    ['siren', 'Sirene'],
    ['keypad', 'Bedienteil / Tastatur'],
    ['security_hub', 'Smart-Home-/Funkzentrale'],
    ['repeater', 'Funk-Repeater / Reichweiten-Erweiterung'],
    ['other', 'Anderes Sicherheitsgerät']
  ];
  const TRANSPORTS = [
    ['unknown', 'Noch unbekannt'],
    ['wifi_lan', 'WLAN / LAN (lokales Netzwerk)'],
    ['onvif', 'ONVIF (über geprüften lokalen Gateway)'],
    ['rtsp', 'RTSP/RTP (über geprüften lokalen Gateway)'],
    ['webrtc', 'WebRTC (Medienkanal; E2EE separat prüfen)'],
    ['https_api', 'Lokale HTTPS-API'],
    ['mqtt', 'MQTT (über lokalen Broker mit TLS)'],
    ['zigbee', 'Zigbee (über kompatible Zentrale)'],
    ['zwave', 'Z-Wave (über kompatible Zentrale)'],
    ['matter', 'Matter (über kompatiblen Controller)'],
    ['bluetooth', 'Bluetooth (nur mit bekanntem Geräteprotokoll)'],
    ['vendor_hub', 'Hersteller-App / Hersteller-Zentrale'],
    ['wired_contact', 'Vorhandener Meldekontakt (nur durch Fachkraft prüfen)'],
    ['rf_bridge', 'Funkbrücke / Gateway']
  ];
  const $ = (root, selector) => root.querySelector(selector);
  const safe = value => String(value || '').replace(/[&<>"']/g, c => ({
    '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
  })[c]);
  const load = () => {
    try {
      const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      return Array.isArray(value) ? value.filter(x => x && typeof x.id === 'string') : [];
    } catch { return []; }
  };
  let devices = load();
  const categoryName = key => (CATEGORIES.find(x => x[0] === key) || [null, 'Sicherheitsgerät'])[1];
  const transportName = key => (TRANSPORTS.find(x => x[0] === key) || [null, 'Unbekannt'])[1];
  function persist() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(devices)); return true; }
    catch { return false; }
  }
  function renderList(list) {
    if (!devices.length) {
      list.className = 'empty';
      list.textContent = 'Noch keine Sicherheitsgeräte eingetragen.';
      return;
    }
    list.className = '';
    list.innerHTML = devices.map(device => `
      <div class="setting" data-device-row="${safe(device.id)}">
        <div style="min-width:0">
          <strong>${safe(device.name)}</strong>
          <p>${safe(categoryName(device.category))} · ${safe(device.brand || 'Hersteller offen')} · ${safe(device.model || 'Modell offen')}<br>
          Verbindung: ${safe(transportName(device.transport))}<br>
          ${device.location ? `Standort: ${safe(device.location)}<br>` : ''}
          ${device.notes ? `Notiz: ${safe(device.notes)}<br>` : ''}
          <span class="dangertext">Nicht verbunden – Kompatibilität noch nicht bestätigt</span></p>
        </div>
        <button class="btn danger" type="button" data-remove-device="${safe(device.id)}">Entfernen</button>
      </div>`).join('');
  }
  function install() {
    const view = document.getElementById('security');
    if (!view || document.getElementById('supportedSecurityDevices')) return;
    const card = document.createElement('div');
    card.className = 'card full';
    card.id = 'supportedSecurityDevices';
    card.innerHTML = `
      <div class="sectionhead">
        <div><h2>Sicherheitsgeräte hinzufügen</h2>
        <p class="muted small">Einheitliche Geräteliste für Rauchmelder, Alarmanlagen und weitere Sensoren</p></div>
        <span class="secureline"><span class="dot"></span> GERÄTEKATALOG</span>
      </div>
      <div class="notice">Hier kannst du Geräte vormerken. ONVIF, RTSP, WebRTC, HTTPS-API, MQTT, Zigbee, Z-Wave und Matter sind als Integrationswege katalogisiert – die Auswahl allein stellt noch keine Verbindung her. Eine echte Verbindung wird erst nach Prüfung von Hersteller, Modell, Firmware, Authentifizierung und Verschlüsselung aktiviert. VEXORA schaltet keine Alarmanlage automatisch scharf oder unscharf und löst keine Sirene ohne bestätigten, sicheren Treiber aus.</div>
      <form id="securityDeviceForm">
        <div class="row">
          <div class="field"><label>GERÄTETYP</label><select id="securityDeviceCategory" required>${CATEGORIES.map(x => `<option value="${x[0]}">${x[1]}</option>`).join('')}</select></div>
          <div class="field"><label>VERBINDUNGSART</label><select id="securityDeviceTransport" required>${TRANSPORTS.map(x => `<option value="${x[0]}">${x[1]}</option>`).join('')}</select></div>
        </div>
        <div class="row">
          <div class="field"><label>GERÄTENAME</label><input id="securityDeviceName" maxlength="60" required placeholder="z. B. Rauchmelder Flur"></div>
          <div class="field"><label>HERSTELLER</label><input id="securityDeviceBrand" maxlength="60" placeholder="z. B. Herstellername"></div>
        </div>
        <div class="field"><label>MODELL / MODELLNUMMER</label><input id="securityDeviceModel" maxlength="100" placeholder="Vom Typenschild oder aus der Hersteller-App"></div>
        <div class="row">
          <div class="field"><label>STANDORT / RAUM (OPTIONAL)</label><input id="securityDeviceLocation" maxlength="80" placeholder="z. B. Flur, Keller, Haustür"></div>
          <div class="field"><label>NOTIZ (OPTIONAL)</label><input id="securityDeviceNotes" maxlength="160" placeholder="z. B. vom Vermieter installiert"></div>
        </div>
        <div class="field"><label>HERSTELLER-APP ODER ZENTRALE (OPTIONAL)</label><input id="securityDeviceHub" maxlength="100" placeholder="Name der App oder Funkzentrale"></div>
        <div class="row"><button class="btn" type="button" id="addUnknownSmoke">Unbekannten Rauchmelder vormerken</button><button class="btn primary" type="submit">Gerät zur Liste hinzufügen</button></div>
      </form>
      <div class="sectionhead" style="margin-top:20px"><div><h3>Vorgemerkte Sicherheitsgeräte</h3><p class="muted small">Noch keine Hardwareverbindung hergestellt</p></div></div>
      <div id="securityPhysicalDeviceList" class="empty">Noch keine Sicherheitsgeräte eingetragen.</div>
      <div class="notice" style="margin-top:14px">
        <strong>So finden wir den richtigen Verbindungsweg:</strong><br>
        1. Hersteller und genaue Modellnummer eintragen.<br>
        2. In der Anleitung oder Hersteller-App nach WLAN/LAN, Zigbee, Z-Wave, Matter oder einer unterstützten Zentrale schauen.<br>
        3. Die Modellangaben mit VEXORA abgleichen, bevor du etwas koppelst.<br>
        4. Nur die offizielle Hersteller-App und deren normale Kopplungsanleitung verwenden. Geräte nicht öffnen und keine Drähte, Kontakte oder Alarmleitungen selbst anschließen.
      </div>`;
    view.querySelector('.grid')?.appendChild(card);
    const form = $('#securityDeviceForm', card);
    const list = $('#securityPhysicalDeviceList', card);
    renderList(list);
    $('#addUnknownSmoke', card).addEventListener('click', () => {
      const item = {
        id: crypto.randomUUID(),
        name: 'Rauchmelder (Modell unbekannt)',
        category: 'smoke_detector',
        transport: 'unknown',
        brand: '',
        model: '',
        hub: '',
        location: '',
        notes: 'Vom Vermieter installiert; Hersteller und Modell noch unbekannt.',
        status: 'pending_compatibility',
        createdAt: new Date().toISOString()
      };
      devices.unshift(item);
      if (!persist()) {
        devices.shift();
        window.alert('Der Rauchmelder konnte nicht lokal gespeichert werden.');
        return;
      }
      renderList(list);
    });
    form.addEventListener('submit', event => {
      event.preventDefault();
      const name = $('#securityDeviceName', card).value.trim();
      if (!name) return;
      const item = {
        id: crypto.randomUUID(),
        name,
        category: $('#securityDeviceCategory', card).value,
        transport: $('#securityDeviceTransport', card).value,
        brand: $('#securityDeviceBrand', card).value.trim(),
        model: $('#securityDeviceModel', card).value.trim(),
        hub: $('#securityDeviceHub', card).value.trim(),
        location: $('#securityDeviceLocation', card).value.trim(),
        notes: $('#securityDeviceNotes', card).value.trim(),
        status: 'pending_compatibility',
        createdAt: new Date().toISOString()
      };
      devices.unshift(item);
      if (!persist()) {
        devices.shift();
        window.alert('Der Geräteeintrag konnte nicht lokal gespeichert werden.');
        return;
      }
      form.reset();
      renderList(list);
    });
    list.addEventListener('click', event => {
      const button = event.target.closest('[data-remove-device]');
      if (!button) return;
      devices = devices.filter(item => item.id !== button.dataset.removeDevice);
      persist();
      renderList(list);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install, { once: true });
  else install();
  window.VexoraSecurityDeviceRegistry = Object.freeze({
    version: 1,
    categories: CATEGORIES.map(([id, label]) => ({ id, label })),
    transports: TRANSPORTS.map(([id, label]) => ({ id, label })),
    list: () => devices.map(item => ({ ...item })),
    registerVerifiedDriver: () => {
      throw new DOMException('Hardwaretreiber dürfen erst nach Prüfung des konkreten Gerätemodells und Protokolls registriert werden.', 'NotSupportedError');
    }
  });
})();