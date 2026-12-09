/* VEXORA Security – Wi-Fi / Basisstation setup guide.
   Guides the user through the vendor's network onboarding without collecting Wi-Fi
   credentials or pretending that the browser can configure the camera itself. */
(() => {
  'use strict';
  const KEY = 'vexora.security.cameraNetworkSetup.v1';
  const safe = value => String(value || '').replace(/[&<>"']/g, c => ({
    '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
  })[c]);
  const read = () => {
    try {
      const value = JSON.parse(localStorage.getItem(KEY) || '{}');
      return value && typeof value === 'object' ? value : {};
    } catch { return {}; }
  };
  let state = read();
  const save = () => {
    try { localStorage.setItem(KEY, JSON.stringify(state)); return true; }
    catch { return false; }
  };
  const button = (label, action, primary = false) =>
    '<button class="btn '+(primary?'primary':'')+'" type="button" data-wifi-action="'+action+'">'+label+'</button>';
  function install() {
    const view = document.getElementById('cameras');
    if (!view || document.getElementById('cameraNetworkAssistant')) return;
    const card = document.createElement('section');
    card.className = 'card full';
    card.id = 'cameraNetworkAssistant';
    card.style.marginTop = '16px';
    view.appendChild(card);
    render();
    card.addEventListener('click', event => {
      const action = event.target.closest('[data-wifi-action]')?.dataset.wifiAction;
      if (!action) return;
      if (action === 'direct' || action === 'gateway') {
        state.path = action;
        state.phoneOnWifi = false;
        state.routerReady = false;
        state.cameraPaired = false;
        state.vendorAppDone = false;
        save(); render();
      } else if (action === 'phoneWifi') {
        state.phoneOnWifi = !state.phoneOnWifi; save(); render();
      } else if (action === 'routerReady') {
        state.routerReady = !state.routerReady; save(); render();
      } else if (action === 'cameraPaired') {
        state.cameraPaired = !state.cameraPaired; save(); render();
      } else if (action === 'vendorAppDone') {
        state.vendorAppDone = !state.vendorAppDone; save(); render();
      } else if (action === 'reset') {
        state = {}; save(); render();
      } else if (action === 'confirm') {
        if (state.path === 'gateway' && state.routerReady && state.cameraPaired) {
          state.status = 'network_ready_gateway';
        } else if (state.path === 'direct' && state.phoneOnWifi && state.vendorAppDone) {
          state.status = 'network_ready_direct';
        } else {
          state.status = 'incomplete';
        }
        save(); render();
      }
    });
  }
  function render() {
    const card = document.getElementById('cameraNetworkAssistant');
    if (!card) return;
    const isGateway = state.path === 'gateway';
    const isDirect = state.path === 'direct';
    const ready = state.status === 'network_ready_gateway' || state.status === 'network_ready_direct';
    const intro = '<div class="sectionhead"><div><h2>WLAN- und Basisstations-Einrichtung</h2><p class="muted small">Einrichtungsassistent für deine XIAOVV-WLAN-Kamera</p></div><span class="secureline"><span class="dot"></span> EINRICHTUNG</span></div>'+
      '<div class="notice">Wichtig: VEXORA kann als normale Browser-App weder dein Handy mit einem WLAN verbinden noch das WLAN-Passwort an die Kamera übertragen. Die eigentliche Netzwerkkopplung läuft über die offizielle XIAOVV-App bzw. die Kamera-/Basisstation. Gib dein WLAN-Passwort niemals in VEXORA ein.</div>'+
      '<p class="muted small" style="line-height:1.6">Laut XIAOVV-Hilfe unterstützen die beschriebenen WLAN-Kameras 2,4 GHz. 5-GHz-, Gast- und kombinierte 2,4/5-GHz-Netze werden für diese Einrichtung als nicht unterstützt angegeben. Ob dein konkretes R1-EU-Set eine Basisstation verwendet, erkennst du an der mitgelieferten Station und ihrer Anleitung.</p>';
    if (!state.path) {
      card.innerHTML = intro+
        '<h3 style="margin:15px 0 10px">Wie ist deine Kamera angeschlossen?</h3>'+
        '<div class="featuregrid">'+
        '<button class="featurebtn" data-wifi-action="gateway"><strong>▣ Über Basisstation</strong><span>Die Station ist mit dem Router verbunden; die Kamera koppelt sich mit der Station.</span></button>'+
        '<button class="featurebtn" data-wifi-action="direct"><strong>⌁ Direkt mit dem Haus-WLAN</strong><span>Die Kamera verbindet sich selbst mit dem 2,4-GHz-WLAN des Routers.</span></button></div>'+
        '<p class="muted small">Wenn du eine kleine Station mit Netzwerkbuchse (LAN) im Kameraset hast, wähle zunächst „Über Basisstation“.</p>';
      return;
    }
    let steps = '';
    if (isGateway) {
      steps = '<h3 style="margin:15px 0 8px">Einrichtung über die Basisstation</h3>'+
        '<div class="notice">Die XIAOVV-Anleitung beschreibt für ein Gateway: Station mit Strom versorgen und per Netzwerkkabel (LAN) mit dem Router verbinden. Die Kamera kann sich anschließend mit der Station koppeln.</div>'+
        '<div class="setting"><div><strong>1. Basisstation am Router</strong><p>Netzwerkkabel von der Basisstation zu einem freien LAN-Anschluss des Routers stecken und die Station einschalten. Die Netzwerkanzeige sollte laut Hersteller dauerhaft leuchten.</p></div><input class="toggle" type="checkbox" data-wifi-action="routerReady" '+(state.routerReady?'checked':'')+' aria-label="Basisstation ist am Router angeschlossen"></div>'+
        '<div class="setting"><div><strong>2. Kamera mit der Basisstation koppeln</strong><p>In der offiziellen XIAOVV-App den QR-Code der Basisstation hinzufügen und danach die Kamera gemäß App-Anweisung hinzufügen. Nicht zurücksetzen, wenn die Kamera bereits eingerichtet ist.</p></div><input class="toggle" type="checkbox" data-wifi-action="cameraPaired" '+(state.cameraPaired?'checked':'')+' aria-label="Kamera ist mit Basisstation gekoppelt"></div>'+
        '<p class="muted small">Wenn die Station keine LAN-Buchse hat oder die LEDs anders aussehen, bitte nicht raten – dann brauchen wir ein Foto/Modell der Station.</p>';
    } else {
      steps = '<h3 style="margin:15px 0 8px">Direkte WLAN-Einrichtung</h3>'+
        '<div class="notice">Das Handy muss während der Einrichtung mit dem 2,4-GHz-Haus-WLAN verbunden sein. Die Herstellerhilfe nennt 5 GHz, Gast-WLAN und gemischte 2,4/5-GHz-Netze als nicht unterstützt. Falls dein Router nur einen gemeinsamen WLAN-Namen zeigt, bitte den Router nicht eigenständig umstellen – lass dir dabei vom Kontoinhaber helfen.</div>'+
        '<div class="setting"><div><strong>1. Handy im passenden WLAN</strong><p>Verbinde das Handy über Android-Einstellungen mit dem 2,4-GHz-Haus-WLAN. VEXORA kann die Frequenz nicht selbst auslesen.</p></div><input class="toggle" type="checkbox" data-wifi-action="phoneWifi" '+(state.phoneOnWifi?'checked':'')+' aria-label="Handy ist mit 2,4-GHz-WLAN verbunden"></div>'+
        '<div class="setting"><div><strong>2. Kamera in der XIAOVV-App hinzufügen</strong><p>In der Hersteller-App den QR-Code der Kamera scannen und den Einrichtungsanweisungen folgen. Je nach Ansage der Kamera wird QR-, AP-Hotspot- oder Bluetooth-Einrichtung angeboten. Das WLAN-Passwort nur in der offiziellen Hersteller-App eingeben.</p></div><input class="toggle" type="checkbox" data-wifi-action="vendorAppDone" '+(state.vendorAppDone?'checked':'')+' aria-label="Hersteller-App hat die WLAN-Einrichtung bestätigt"></div>'+
        '<p class="muted small">Die Kamera sollte anschließend selbst „Netzwerk verbunden“ melden bzw. in der Hersteller-App als online erscheinen.</p>';
    }
    const status = ready
      ? '<div class="notice good" style="margin-top:14px"><strong>WLAN-Einrichtung laut deiner Bestätigung abgeschlossen.</strong><br>Das bedeutet noch nicht, dass VEXORA bereits Livebild oder Bewegungsmeldungen empfangen kann. Dafür muss die lokale Schnittstelle des konkreten Kameramodells bestätigt und eingebunden werden.</div>'
      : '<div class="notice" style="margin-top:14px">Noch nicht abgeschlossen. Markiere die Schritte erst, wenn du sie tatsächlich erledigt und die Hersteller-App bzw. Station den Erfolg bestätigt hat.</div>';
    card.innerHTML = intro+steps+status+
      '<div class="row" style="margin-top:14px">'+button('Zurücksetzen','reset')+button('Einrichtung prüfen','confirm',true)+'</div>'+
      '<p class="footnote">Herstelleranleitung: <a href="https://www.xiaovv.net/en/support-faq/network-settings/network-configuration-issue" target="_blank" rel="noopener noreferrer" style="color:var(--cyan)">XIAOVV – Netzwerk konfigurieren</a> · <a href="https://faq.xiaovv.com/guidepro/xiaovv/faq.html?l=en&q=faq_b04" target="_blank" rel="noopener noreferrer" style="color:var(--cyan)">XIAOVV – Basisstation hinzufügen</a></p>'+
      '<p class="muted small">VEXORA-Status: '+(ready?'WLAN eingerichtet · lokaler Kameratreiber noch nicht bestätigt':'Einrichtung offen')+'</p>';
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install, { once: true });
  else install();
})();
