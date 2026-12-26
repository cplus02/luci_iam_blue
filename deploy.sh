#!/usr/bin/env bash
set -euo pipefail

ROUTER_HOST="${1:-${ROUTER_HOST:-192.168.1.1}}"
ROUTER_USER="${ROUTER_USER:-root}"
SSH_KEY="${SSH_KEY:-}"
ACTIVATE="${ACTIVATE:-1}"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$SCRIPT_DIR/root"

SSH_OPTS=(-o ConnectTimeout=8)
if [ -n "$SSH_KEY" ]; then
	SSH_OPTS+=(-i "$SSH_KEY")
fi

echo "==> Deploying luci-theme-cleanblue to ${ROUTER_USER}@${ROUTER_HOST}..."
COPYFILE_DISABLE=1 tar -C "$ROOT_DIR" --exclude='etc/uci-defaults' -cf - . | ssh "${SSH_OPTS[@]}" "${ROUTER_USER}@${ROUTER_HOST}" "
set -e
tar -xf - -C /
chmod 644 /usr/share/ucode/luci/template/themes/cleanblue/*.ut
chmod 644 /www/luci-static/cleanblue/*.css /www/luci-static/cleanblue/*.svg
chmod 644 /www/luci-static/cleanblue/icons/*.svg 2>/dev/null || true
chmod 644 /www/luci-static/resources/menu-cleanblue.js
chmod 644 /www/luci-static/resources/view/status/include/05_cleanblue_overview.js
chmod 644 /www/luci-static/resources/view/status/include/15_cleanblue_hardware.js
chmod 644 /usr/share/rpcd/acl.d/luci-theme-cleanblue.json

uci set luci.themes.CleanBlue='/luci-static/cleanblue'
if [ '${ACTIVATE}' = '1' ]; then
	uci set luci.main.mediaurlbase='/luci-static/cleanblue'
fi
uci commit luci

rm -f /tmp/luci-indexcache* /tmp/luci-modulecache/* 2>/dev/null || true
/etc/init.d/rpcd reload
/etc/init.d/uhttpd reload
"

echo "==> Deployed luci-theme-cleanblue!"
echo "    Open: http://${ROUTER_HOST}/"
echo "    Rollback to Bootstrap anytime:"
echo "      uci set luci.main.mediaurlbase='/luci-static/bootstrap'; uci commit luci; /etc/init.d/uhttpd reload"
