# VEXORA Security Gateway – Firewall baseline

This folder contains a **defensive nftables policy template and guarded setup helper**, not an installed or running firewall.

## Recommended architecture

Use a separate Linux gateway with two network interfaces:
- Management side: trusted home/admin network.
- Camera side: isolated camera network/VLAN.

The home router remains responsible for internet access. The VEXORA gateway enforces the camera-side policy. A normal browser page cannot install or enforce host/network firewall rules.

## Before deployment

1. Confirm the gateway hardware has two network interfaces (or supported VLANs).
2. Identify the real interface names; the example uses `eth0` and `eth1` only as placeholders.
3. Set the actual management subnet; the example uses `192.168.10.0/24` only as a placeholder.
4. Keep local console access available and back up the existing firewall rules.
5. Review the rules with a network administrator before applying them. A default-deny policy can disconnect devices if the topology is wrong.
6. Apply only on the dedicated gateway, never blindly on the home router or a computer you rely on.

## What this template enforces

- Default-deny inbound traffic.
- Default-deny routed/forwarded traffic.
- Established-connection tracking and invalid-packet rejection.
- Management API access only from the configured management subnet.
- No broad inbound camera access and no camera-to-home-LAN forwarding by default.

The template deliberately does not open RTSP, ONVIF, vendor ports, SSH, DHCP, DNS, or arbitrary camera-control ports. Those must be added only after the exact camera model, protocol, direction, and required ports have been verified.

## Ten planned security layers

1. nftables network firewall (this template).
2. Camera network isolation/VLAN.
3. Device identity registry.
4. Mutual device authentication.
5. TLS 1.3 for gateway control API.
6. Session freshness and replay protection.
7. Non-exportable device keys and revocation.
8. Rate limiting and temporary lockout.
9. Rule-based intrusion/event detection.
10. Owner alerts, audit log, and incident response.

These are complementary controls, **not ten firewalls**. Some require the future gateway service and camera protocol integration.

## Current implementation status

- Browser key audit and safe local-device reset workflow: present in the web app.
- Supabase device registry: existing account-scoped module; server-side policies/functions must be verified before relying on it as the sole recovery path.
- nftables policy: template only; not installed, not active, and not tested on your network.
- Camera and gateway device identities: not yet enrolled.
- V380 camera driver: not yet verified.
- Automated network intrusion detection: not active until a gateway agent is deployed.


## Guarded local activation helper

`setup-firewall.sh` refuses to run unless you explicitly provide the real management interface, camera interface, and management subnet. It requires local-console confirmation, checks that the interfaces exist, backs up the current nftables rules, validates the candidate rules with `nft -c`, and replaces only the VEXORA table. It does not flush the entire host firewall.

This helper is still not run by GitHub or by the web app. It must be reviewed and run on the dedicated gateway itself, with an adult/network administrator present. Do not run it on the home router or a computer you need for remote access.
