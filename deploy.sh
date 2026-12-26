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

echo "==> Deploying luci-theme-iamblue (with zh-TW & ja i18n) to ${ROUTER_USER}@${ROUTER_HOST}..."
COPYFILE_DISABLE=1 tar -C "$ROOT_DIR" --exclude='etc/uci-defaults' -cf - . | ssh "${SSH_OPTS[@]}" "${ROUTER_USER}@${ROUTER_HOST}" "
set -e
tar -xf - -C /
chmod 644 /usr/share/ucode/luci/template/themes/iamblue/*.ut
chmod 644 /www/luci-static/iamblue/*.css /www/luci-static/iamblue/*.svg
chmod 644 /www/luci-static/iamblue/icons/*.svg 2>/dev/null || true
chmod 644 /www/luci-static/resources/menu-iamblue.js
chmod 644 /www/luci-static/resources/iamblue-charts.js
chmod 644 /www/luci-static/resources/view/status/include/05_iamblue_overview.js
chmod 644 /www/luci-static/resources/view/status/include/15_iamblue_hardware.js
chmod 644 /usr/share/rpcd/acl.d/luci-theme-iamblue.json
chmod 644 /usr/lib/lua/luci/i18n/*.lmo 2>/dev/null || true

# Clean up any previous cleanblue files if upgrading from earlier name
rm -rf /usr/share/ucode/luci/template/themes/cleanblue \
       /www/luci-static/cleanblue \
       /www/luci-static/resources/menu-cleanblue.js \
       /www/luci-static/resources/view/status/include/05_cleanblue_overview.js \
       /www/luci-static/resources/view/status/include/15_cleanblue_hardware.js \
       /usr/share/rpcd/acl.d/luci-theme-cleanblue.json
uci delete luci.themes.CleanBlue 2>/dev/null || true

uci set luci.themes.IAmBlue='/luci-static/iamblue'
uci set luci.languages.en='English'
uci set luci.languages.zh_tw='繁體中文 (台灣)'
uci set luci.languages.ja='日本語'
if [ '${ACTIVATE}' = '1' ]; then
	uci set luci.main.mediaurlbase='/luci-static/iamblue'
fi
uci commit luci

rm -f /tmp/luci-indexcache* /tmp/luci-modulecache/* 2>/dev/null || true
/etc/init.d/rpcd reload
/etc/init.d/uhttpd reload
"

echo "==> Deployed luci-theme-iamblue!"
echo "    Open: http://${ROUTER_HOST}/"
echo "    Languages enabled: English, 繁體中文 (台灣), 日本語"
echo "    Rollback to Bootstrap anytime:"
echo "      uci set luci.main.mediaurlbase='/luci-static/bootstrap'; uci commit luci; /etc/init.d/uhttpd reload"
