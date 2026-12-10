#!/usr/bin/env bash
set -euo pipefail

# Run only on a dedicated Linux gateway from its local console.
# Example:
# sudo VEXORA_MGMT_IF=enp1s0 VEXORA_CAMERA_IF=enp2s0 VEXORA_MGMT_NET=192.168.10.0/24 ./setup-firewall.sh

: "${VEXORA_MGMT_IF:?Set VEXORA_MGMT_IF to the real trusted management interface}"
: "${VEXORA_CAMERA_IF:?Set VEXORA_CAMERA_IF to the real camera-side interface}"
: "${VEXORA_MGMT_NET:?Set VEXORA_MGMT_NET to the trusted management subnet}"

if [[ "${EUID}" -ne 0 ]]; then echo "Run with sudo from the gateway's local console."; exit 1; fi
if [[ ! -t 0 ]]; then echo "Interactive local-console confirmation is required."; exit 1; fi
if [[ "$VEXORA_MGMT_IF" == "$VEXORA_CAMERA_IF" ]]; then echo "Management and camera interfaces must be different."; exit 1; fi
ip link show "$VEXORA_MGMT_IF" >/dev/null
ip link show "$VEXORA_CAMERA_IF" >/dev/null
command -v nft >/dev/null
echo "WARNING: This will apply a default-deny VEXORA policy on this dedicated gateway."
echo "It can interrupt network access. Keep local console access available."
read -r -p "Type APPLY-VEXORA-FIREWALL to continue: " confirm
[[ "$confirm" == "APPLY-VEXORA-FIREWALL" ]] || { echo "Cancelled."; exit 1; }

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
TMP="$(mktemp)"
BACKUP="/root/vexora-nft-backup-$(date +%Y%m%d-%H%M%S).nft"
trap 'rm -f "$TMP"' EXIT
nft list ruleset > "$BACKUP"
sed -e "s/eth0/$VEXORA_MGMT_IF/g" -e "s/eth1/$VEXORA_CAMERA_IF/g" -e "s|192.168.10.0/24|$VEXORA_MGMT_NET|g" "$SCRIPT_DIR/nftables.conf.example" > "$TMP"
nft -c -f "$TMP"
nft delete table inet vexora_filter 2>/dev/null || true
nft -f "$TMP"
echo "VEXORA firewall table applied. Existing ruleset backup: $BACKUP"
echo "Verify local access and gateway traffic before disconnecting the console."
