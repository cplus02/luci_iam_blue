#!/usr/bin/env bash
set -euo pipefail

ROUTER_HOST="${1:-${ROUTER_HOST:-192.168.1.1}}"
ROUTER_USER="${ROUTER_USER:-root}"
SSH_KEY="${SSH_KEY:-}"

SSH_OPTS=(-o ConnectTimeout=8)
if [ -n "$SSH_KEY" ]; then
	SSH_OPTS+=(-i "$SSH_KEY")
fi

echo "==> Reverting to Bootstrap and removing luci-theme-cleanblue from ${ROUTER_USER}@${ROUTER_HOST}..."
ssh "${SSH_OPTS[@]}" "${ROUTER_USER}@${ROUTER_HOST}" '
set -e
uci set luci.main.mediaurlbase="/luci-static/bootstrap"
uci delete luci.themes.CleanBlue 2>/dev/null || true
uci commit luci

rm -rf /usr/share/ucode/luci/template/themes/cleanblue \
       /www/luci-static/cleanblue \
       /www/luci-static/resources/menu-cleanblue.js \
       /www/luci-static/resources/view/status/include/05_cleanblue_overview.js \
       /www/luci-static/resources/view/status/include/15_cleanblue_hardware.js \
       /usr/share/rpcd/acl.d/luci-theme-cleanblue.json \
       /etc/uci-defaults/30_luci-theme-cleanblue

rm -f /tmp/luci-indexcache* /tmp/luci-modulecache/* 2>/dev/null || true
/etc/init.d/rpcd reload
/etc/init.d/uhttpd reload
'
echo "==> Removed luci-theme-cleanblue and restored Bootstrap."
