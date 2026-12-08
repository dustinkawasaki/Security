# VEXORA Security – isolated network boundary

VEXORA Security is an independent application. It does not call VEXORA Bot, Discord, or the Bot Worker.

## Browser-side boundary

- The Content Security Policy allows script execution only from this application origin.
- `connect-src` is limited to this origin and the configured Supabase project.
- Bot Worker domains (`workers.dev`) are not allowed by the policy.
- Forms may submit only to this origin; objects and embedded third-party content are blocked.
- The former Discord event UI, event sender, and Bot Worker endpoint have been removed.

## Important hosting limitation

This repository is a static GitHub Pages application. A browser Content Security Policy is a browser-enforced outbound allowlist; it is not a server-side firewall and cannot filter inbound traffic at GitHub's edge. A real perimeter WAF, volumetric DDoS protection, and server-side request throttling must be configured at the hosting/provider layer. No such provider firewall is claimed as configured by this repository change.

Supabase remains a separate backend dependency. Its Auth, Row Level Security, and database policies must remain enabled and independently reviewed. Do not place service-role keys or other server secrets in this static application.

## Separation guarantee

No Security-to-Bot webhook, HMAC secret, Discord recipient setting, event route, or camera-control route is part of this application. Future integrations require a new explicit security review and separate authorization.
