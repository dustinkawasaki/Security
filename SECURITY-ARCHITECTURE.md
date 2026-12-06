# VEXORA Security – Privacy and encryption design

Status: design baseline only. This document does not claim that end-to-end encryption (E2EE), camera pairing, or a verified camera driver is implemented.

## Security goals

1. A camera is accessible only to devices explicitly paired and authorized by its owner.
2. Each authorized device has its own cryptographic identity and can be revoked independently.
3. Private keys remain on the device that owns them. There is no developer, operator, Discord, or server master key.
4. Camera media is encrypted at the camera or a trusted local gateway before it leaves that trusted boundary. Only authorized clients decrypt it.
5. Servers may relay ciphertext and limited connection metadata, but must never receive plaintext audio/video or keys.
6. VEXORA Bot is a separate, one-way notification destination. It receives only allowlisted event labels and minimal text metadata. It must not receive camera media, stream URLs, camera credentials, pairing secrets, or camera-control commands.

## Current implementation status

- `camera-engine.js` is an adapter contract. It deliberately refuses to connect unless a verified adapter is registered. No vendor protocol is assumed.
- `VexoraDiscordEventBridge` sends a small allowlist of signed event notifications over HTTPS. It has no camera-control or media API.
- The event bridge HMAC key authenticates event requests. It is not an E2EE media key and must never be reused as one.
- The current browser app stores its event-bridge secret in browser local storage. This means anyone who can execute script in that browser origin or access that browser profile may be able to read it. Do not treat it as a camera private key.
- `device-crypto.js` creates a local non-exportable ECDH P-256 private key in IndexedDB and exposes a public identity package plus SHA-256 fingerprint. It derives an AES-256-GCM key through ECDH + HKDF only when the peer fingerprint is explicitly supplied and matches. This is still only a cryptographic building block.
- The cryptographic foundation is not yet connected to a media transport. There is no complete pairing approval flow, persisted trusted-device registry, server-enforced revocation, replay protection, camera-side encryption, or camera integration. Do not describe the product as end-to-end encrypted yet.

## Current Supabase integration status\n
- Supabase Auth is integrated through the project's public publishable key. The browser session is held in `sessionStorage`; passwords are not stored by the app.
- The authenticated device registry stores public identity packages and fingerprints only. Device registration begins as `pending`; the account owner can explicitly activate or revoke a device. RLS and SECURITY INVOKER functions enforce owner scoping.
- The database schema includes tables for pairing requests, streams, encrypted chunks and event metadata. The web app does not yet send media or use those tables for a live stream.
- The client does not contain a Supabase secret/service-role key. The publishable key is public by design.
\n## Transport policy

The app Content Security Policy must not allow plaintext HTTP or WS connections to private LAN address ranges. Camera control and any future media transport must use authenticated, encrypted channels. A local camera that only exposes unauthenticated HTTP/RTSP or plaintext streams is not compatible with the privacy goal until a trusted gateway can secure that link.

## Required design before enabling a camera

- Verify the exact camera model, firmware, and supported local interfaces. Do not guess RTSP, ONVIF, vendor API, or cloud capabilities.
- Prefer a camera or trusted local gateway that can encrypt media before it crosses an untrusted network.
- Generate a separate public/private key pair for every authorized client. Use non-exportable private keys where supported; never upload private keys.
- Pair a new device only after an explicit owner action, using a short-lived authenticated pairing flow.
- Encrypt media with an authenticated modern construction and rotate session keys. The relay/server receives ciphertext only.
- Maintain an owner-visible device list, access history, and immediate revocation. Revocation must prevent future sessions; already captured copies cannot be recalled.
- Keep Discord notifications event-only and redact unnecessary personal details.
- Fail closed: if encryption, authentication, or authorization cannot be verified, do not start the camera stream.

## Network and threat-model limits

Encryption prevents a person on the same Wi-Fi from reading media only if encryption is applied before the media reaches that Wi-Fi or any untrusted relay. It does not hide all traffic metadata, stop denial-of-service, secure a compromised camera/phone, or prevent an authorized viewer from recording what they can see. A router administrator may observe connection metadata and disrupt traffic. Network isolation and strong router credentials are useful additional protections, not substitutes for E2EE.

## Release gate

Do not label the system "end-to-end encrypted" or "only the owner can view" until the camera-to-client path, pairing, key storage, revocation, and failure cases have been implemented and independently tested against the actual camera hardware.

## Cryptographic foundation added in the privacy-hardening branch

The browser-side module uses Web Crypto:
- ECDH over P-256 for device-to-device shared-secret derivation.
- HKDF-SHA-256 to derive an AES-256-GCM key with a VEXORA-specific context.
- AES-GCM with a fresh random 96-bit nonce and authenticated context for each encrypted packet.
- Non-exportable private identity key stored as a CryptoKey in IndexedDB.
- Public identity package and SHA-256 fingerprint for manual out-of-band verification.

Important remaining work before production:
- Build an explicit two-sided pairing ceremony and owner approval UX.
- Persist and manage trusted peers safely; add revocation that is enforced by the actual camera/gateway transport.
- Add directional send/receive keys, sequence numbers and replay protection for media packets.
- Integrate the cryptographic layer into a verified camera or trusted gateway media pipeline.
- Review browser XSS, device compromise, backup/recovery, key rotation, and loss-of-device behavior.
- Add automated interoperability and security tests on the actual supported browsers and camera hardware.

The current module is a cryptographic building block, not a finished audited protocol. Fingerprint verification must happen over a separate trusted channel; accepting an unverified peer package is vulnerable to a man-in-the-middle attack.


## Camera onboarding UI (current branch)

The web UI now offers four camera-registration paths: Wi-Fi/local IP, Bluetooth device discovery where Web Bluetooth is available, QR scanning where the browser supports BarcodeDetector, and manual serial/device ID entry.

These are onboarding/registration paths, not proof of a working camera connection:
- Browser pages cannot scan nearby Wi-Fi networks or change the phone's Wi-Fi network. The user must use operating-system Wi-Fi settings; a local IP may be recorded for a future verified adapter.
- Web Bluetooth discovery can display a device selected by the user, but does not implement a vendor-specific provisioning protocol or establish a camera session.
- QR scanning extracts only a narrowly validated device identifier from supported QR formats. It does not retain the full QR payload, credentials, or arbitrary URLs. Browser support and camera permission are required.
- A serial number is metadata, not an ownership proof or pairing secret.
- Every newly added device remains pending/unconnected until its exact model, firmware, protocol, authentication, and encryption path are verified. No live stream is enabled by these UI paths.
