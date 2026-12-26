'use strict';
'require baseclass';
'require fs';
'require network';
'require rpc';
'require uci';

var callSystemBoard = rpc.declare({
	object: 'system',
	method: 'board'
});

var callSystemInfo = rpc.declare({
	object: 'system',
	method: 'info'
});

var callLuciDHCPLeases = rpc.declare({
	object: 'luci-rpc',
	method: 'getDHCPLeases',
	expect: { '': {} }
});

// Font Awesome Free 6.7.2 Solid icons (CC BY 4.0)
var FA_ICONS = {
	cpu: { vb: '0 0 512 512', d: 'M176 24c0-13.3-10.7-24-24-24s-24 10.7-24 24l0 40c-35.3 0-64 28.7-64 64l-40 0c-13.3 0-24 10.7-24 24s10.7 24 24 24l40 0 0 56-40 0c-13.3 0-24 10.7-24 24s10.7 24 24 24l40 0 0 56-40 0c-13.3 0-24 10.7-24 24s10.7 24 24 24l40 0c0 35.3 28.7 64 64 64l0 40c0 13.3 10.7 24 24 24s24-10.7 24-24l0-40 56 0 0 40c0 13.3 10.7 24 24 24s24-10.7 24-24l0-40 56 0 0 40c0 13.3 10.7 24 24 24s24-10.7 24-24l0-40c35.3 0 64-28.7 64-64l40 0c13.3 0 24-10.7 24-24s-10.7-24-24-24l-40 0 0-56 40 0c13.3 0 24-10.7 24-24s-10.7-24-24-24l-40 0 0-56 40 0c13.3 0 24-10.7 24-24s-10.7-24-24-24l-40 0c0-35.3-28.7-64-64-64l0-40c0-13.3-10.7-24-24-24s-24 10.7-24 24l0 40-56 0 0-40c0-13.3-10.7-24-24-24s-24 10.7-24 24l0 40-56 0 0-40zM160 128l192 0c17.7 0 32 14.3 32 32l0 192c0 17.7-14.3 32-32 32l-192 0c-17.7 0-32-14.3-32-32l0-192c0-17.7 14.3-32 32-32zm192 32l-192 0 0 192 192 0 0-192z' },
	ram: { vb: '0 0 576 512', d: 'M64 64C28.7 64 0 92.7 0 128l0 7.4c0 6.8 4.4 12.6 10.1 16.3C23.3 160.3 32 175.1 32 192s-8.7 31.7-21.9 40.3C4.4 236 0 241.8 0 248.6L0 320l576 0 0-71.4c0-6.8-4.4-12.6-10.1-16.3C552.7 223.7 544 208.9 544 192s8.7-31.7 21.9-40.3c5.7-3.7 10.1-9.5 10.1-16.3l0-7.4c0-35.3-28.7-64-64-64L64 64zM576 352L0 352l0 64c0 17.7 14.3 32 32 32l48 0 0-32c0-8.8 7.2-16 16-16s16 7.2 16 16l0 32 96 0 0-32c0-8.8 7.2-16 16-16s16 7.2 16 16l0 32 96 0 0-32c0-8.8 7.2-16 16-16s16 7.2 16 16l0 32 96 0 0-32c0-8.8 7.2-16 16-16s16 7.2 16 16l0 32 48 0c17.7 0 32-14.3 32-32l0-64zM192 160l0 64c0 17.7-14.3 32-32 32s-32-14.3-32-32l0-64c0-17.7 14.3-32 32-32s32 14.3 32 32zm128 0l0 64c0 17.7-14.3 32-32 32s-32-14.3-32-32l0-64c0-17.7 14.3-32 32-32s32 14.3 32 32zm128 0l0 64c0 17.7-14.3 32-32 32s-32-14.3-32-32l0-64c0-17.7 14.3-32 32-32s32 14.3 32 32z' },
	wan: { vb: '0 0 512 512', d: 'M352 256c0 22.2-1.2 43.6-3.3 64l-185.3 0c-2.2-20.4-3.3-41.8-3.3-64s1.2-43.6 3.3-64l185.3 0c2.2 20.4 3.3 41.8 3.3 64zm28.8-64l123.1 0c5.3 20.5 8.1 41.9 8.1 64s-2.8 43.5-8.1 64l-123.1 0c2.1-20.6 3.2-42 3.2-64s-1.1-43.4-3.2-64zm112.6-32l-116.7 0c-10-63.9-29.8-117.4-55.3-151.6c78.3 20.7 142 77.5 171.9 151.6zm-149.1 0l-176.6 0c6.1-36.4 15.5-68.6 27-94.7c10.5-23.6 22.2-40.7 33.5-51.5C239.4 3.2 248.7 0 256 0s16.6 3.2 27.8 13.8c11.3 10.8 23 27.9 33.5 51.5c11.6 26 20.9 58.2 27 94.7zm-209 0L18.6 160C48.6 85.9 112.2 29.1 190.6 8.4C165.1 42.6 145.3 96.1 135.3 160zM8.1 192l123.1 0c-2.1 20.6-3.2 42-3.2 64s1.1 43.4 3.2 64L8.1 320C2.8 299.5 0 278.1 0 256s2.8-43.5 8.1-64zM194.7 446.6c-11.6-26-20.9-58.2-27-94.6l176.6 0c-6.1 36.4-15.5 68.6-27 94.6c-10.5 23.6-22.2 40.7-33.5 51.5C272.6 508.8 263.3 512 256 512s-16.6-3.2-27.8-13.8c-11.3-10.8-23-27.9-33.5-51.5zM135.3 352c10 63.9 29.8 117.4 55.3 151.6C112.2 482.9 48.6 426.1 18.6 352l116.7 0zm358.1 0c-30 74.1-93.6 130.9-171.9 151.6c25.5-34.2 45.2-87.7 55.3-151.6l116.7 0z' },
	lan: { vb: '0 0 640 512', d: 'M256 64l128 0 0 64-128 0 0-64zM240 0c-26.5 0-48 21.5-48 48l0 96c0 26.5 21.5 48 48 48l48 0 0 32L32 224c-17.7 0-32 14.3-32 32s14.3 32 32 32l96 0 0 32-48 0c-26.5 0-48 21.5-48 48l0 96c0 26.5 21.5 48 48 48l160 0c26.5 0 48-21.5 48-48l0-96c0-26.5-21.5-48-48-48l-48 0 0-32 256 0 0 32-48 0c-26.5 0-48 21.5-48 48l0 96c0 26.5 21.5 48 48 48l160 0c26.5 0 48-21.5 48-48l0-96c0-26.5-21.5-48-48-48l-48 0 0-32 96 0c17.7 0 32-14.3 32-32s-14.3-32-32-32l-256 0 0-32 48 0c26.5 0 48-21.5 48-48l0-96c0-26.5-21.5-48-48-48L240 0zM96 448l0-64 128 0 0 64L96 448zm320-64l128 0 0 64-128 0 0-64z' },
	wifi: { vb: '0 0 640 512', d: 'M54.2 202.9C123.2 136.7 216.8 96 320 96s196.8 40.7 265.8 106.9c12.8 12.2 33 11.8 45.2-.9s11.8-33-.9-45.2C549.7 79.5 440.4 32 320 32S90.3 79.5 9.8 156.7C-2.9 169-3.3 189.2 8.9 202s32.5 13.2 45.2 .9zM320 256c56.8 0 108.6 21.1 148.2 56c13.3 11.7 33.5 10.4 45.2-2.8s10.4-33.5-2.8-45.2C459.8 219.2 393 192 320 192s-139.8 27.2-190.5 72c-13.3 11.7-14.5 31.9-2.8 45.2s31.9 14.5 45.2 2.8c39.5-34.9 91.3-56 148.2-56zm64 160a64 64 0 1 0 -128 0 64 64 0 1 0 128 0z' }
};

function makeFaIcon(key) {
	var spec = FA_ICONS[key];
	var ns = 'http://www.w3.org/2000/svg';
	var svg = document.createElementNS(ns, 'svg');
	svg.setAttribute('viewBox', spec.vb);
	svg.setAttribute('aria-hidden', 'true');
	var p = document.createElementNS(ns, 'path');
	p.setAttribute('fill', 'currentColor');
	p.setAttribute('d', spec.d);
	svg.appendChild(p);
	return svg;
}

// Track previous WAN byte counters across 5s LuCI poll ticks for live speed
var prevWanSample = null;

function formatUptime(sec) {
	if (!sec || sec < 0) return '—';
	var d = Math.floor(sec / 86400);
	var h = Math.floor((sec % 86400) / 3600);
	var m = Math.floor((sec % 3600) / 60);
	if (d > 0) return '%dd %02dh %02dm'.format(d, h, m);
	return '%02dh %02dm'.format(h, m);
}

function formatBytes(b) {
	if (b == null || isNaN(b)) return '0 B';
	var units = ['B', 'KB', 'MB', 'GB', 'TB'];
	var v = Number(b), idx = 0;
	while (v >= 1024 && idx < units.length - 1) {
		v /= 1024;
		idx++;
	}
	return (idx >= 2 ? v.toFixed(v >= 100 ? 0 : 1) : Math.round(v)) + ' ' + units[idx];
}

function formatRate(bps) {
	if (bps == null || isNaN(bps) || bps < 0) return '—';
	if (bps < 1024) return Math.round(bps) + ' B/s';
	var kb = bps / 1024;
	if (kb < 1024) return (kb >= 100 ? Math.round(kb) : kb.toFixed(1)) + ' KB/s';
	var mb = kb / 1024;
	return (mb >= 100 ? Math.round(mb) : mb.toFixed(2)) + ' MB/s';
}

function formatWanProto(proto) {
	if (!proto) return '';
	var map = {
		dhcp: 'DHCP',
		dhcpv6: 'DHCPv6',
		pppoe: 'PPPoE',
		pppoa: 'PPPoA',
		'static': 'Static',
		wwan: 'WWAN',
		qmi: 'QMI/LTE',
		mbim: 'MBIM/LTE',
		ncm: 'NCM/LTE',
		wireguard: 'WireGuard',
		pptp: 'PPTP',
		l2tp: 'L2TP'
	};
	return map[proto.toLowerCase()] || proto.toUpperCase();
}

function detectBand(wnet) {
	var freq = wnet.getFrequency ? parseFloat(wnet.getFrequency()) : NaN;
	if (!isNaN(freq)) {
		if (freq >= 5.9) return '6G';
		if (freq >= 4.9) return '5G';
		if (freq >= 2.3) return '2.4G';
	}
	var ch = wnet.getChannel ? parseInt(wnet.getChannel(), 10) : NaN;
	if (!isNaN(ch)) return ch > 14 ? '5G' : '2.4G';
	return 'Wi-Fi';
}

return baseclass.extend({
	title: '',

	load: function() {
		return Promise.all([
			L.resolveDefault(callSystemBoard(), {}),
			L.resolveDefault(callSystemInfo(), {}),
			L.resolveDefault(network.getNetworks(), []),
			L.resolveDefault(network.getWifiDevices(), []),
			L.resolveDefault(network.getWifiNetworks(), []),
			L.resolveDefault(callLuciDHCPLeases(), {}),
			L.resolveDefault(fs.trimmed('/proc/sys/net/netfilter/nf_conntrack_count'), ''),
			L.resolveDefault(uci.load('firewall'), null),
			L.resolveDefault(uci.load('nss-wifi'), null),
			L.resolveDefault(fs.trimmed('/sys/devices/virtual/thermal/thermal_zone4/temp'), ''),
			L.resolveDefault(fs.trimmed('/sys/devices/platform/pwm-fan/hwmon/hwmon7/fan1_input'), ''),
			L.resolveDefault(fs.stat('/sys/kernel/debug/3a000000.ppe/flows'), null),
			L.resolveDefault(fs.stat('/sys/kernel/debug/39000000.nss/flows'), null),
			L.resolveDefault(fs.stat('/sys/kernel/debug/ppe0/entries'), null)
		]).then(function(res) {
			var wifiNets = res[4] || [];
			return Promise.all(wifiNets.map(function(wn) {
				return L.resolveDefault(wn.getAssocList(), []);
			})).then(function(assocLists) {
				res.push(assocLists);
				return res;
			});
		});
	},

	render: function(data) {
		var board = data[0] || {};
		var info = data[1] || {};
		var networks = data[2] || [];
		var wifiDevs = data[3] || [];
		var wifiNets = data[4] || [];
		var dhcp = data[5] || {};
		var ctCount = parseInt(data[6], 10);
		var tempRaw = parseInt(data[9], 10);
		var fanRpm = parseInt(data[10], 10);
		var hasPpe = !!data[11];
		var hasNss = !!data[12];
		var hasMtkWed = !!data[13];
		var assocLists = data[14] || [];

		var swOffload = uci.get('firewall', '@defaults[0]', 'flow_offloading') === '1';
		var hwOffload = uci.get('firewall', '@defaults[0]', 'flow_offloading_hw') === '1';
		var nssOffload = uci.get('nss-wifi', 'general', 'offload') === '1';

		var model = board.model || 'OpenWrt Router';
		var releaseDesc = (board.release && board.release.description) ? board.release.description : 'OpenWrt';
		var uptimeStr = formatUptime(info.uptime);

		var hasTemp = !isNaN(tempRaw) && tempRaw > 0;
		var tempStr = hasTemp ? (tempRaw / 1000).toFixed(1) + ' °C' : '';
		var hasFan = !isNaN(fanRpm);
		var fanStr = hasFan ? (fanRpm > 0 ? fanRpm + ' RPM' : _('Standby')) : '';

		// Hero conditional capability pills
		var pills = [];
		if (hwOffload) {
			if (hasPpe) pills.push(E('span', { 'class': 'cb-hero-pill' }, [ _('PPE HW Offload') ]));
			else if (hasMtkWed) pills.push(E('span', { 'class': 'cb-hero-pill' }, [ _('WED HW Offload') ]));
			else pills.push(E('span', { 'class': 'cb-hero-pill' }, [ _('HW Offload') ]));
		} else if (swOffload) {
			pills.push(E('span', { 'class': 'cb-hero-pill' }, [ _('SW Offload') ]));
		}
		if (nssOffload && hasNss) {
			pills.push(E('span', { 'class': 'cb-hero-pill' }, [ _('NSS Wi-Fi') ]));
		}

		var heroMeta = [ E('span', { 'class': 'cb-hero-meta-uptime' }, [ _('Uptime') + ': ' + uptimeStr ]) ];
		if (hasTemp) {
			heroMeta.push(E('span', { 'class': 'cb-hero-meta-temp' }, [ _('Temp') + ': ' + tempStr + (fanStr ? ' (' + fanStr + ')' : '') ]));
		}
		heroMeta.push(E('span', {}, [ releaseDesc ]));

		// 1. CPU
		var loadArr = Array.isArray(info.load) ? info.load : [0, 0, 0];
		var loadStr = '%.2f · %.2f · %.2f'.format(
			loadArr[0] / 65535.0,
			loadArr[1] / 65535.0,
			loadArr[2] / 65535.0
		);
		var cpuSub = '1m · 5m · 15m' + (hasTemp ? ' · ' + tempStr : '');

		// 2. RAM
		var mem = info.memory || {};
		var memTotal = (mem.total || 0) / 1048576;
		var memAvail = ((mem.available != null ? mem.available : (mem.free || 0) + (mem.buffered || 0) + (mem.cached || 0))) / 1048576;
		var memPct = memTotal > 0 ? Math.round((memAvail / memTotal) * 100) : 0;

		// 3. WAN (Protocol + Live RX/TX speed + Total RX/TX traffic)
		var wanIf = networks.find(function(n) { return n.getName() === 'wan'; }) ||
		            networks.find(function(n) { return n.getName() === 'wan6'; }) || null;
		var wanUp = wanIf && wanIf.isUp();
		var wanAddrs = wanIf ? (wanIf.getIPAddrs() || []) : [];
		if (!wanAddrs.length && wanIf) wanAddrs = wanIf.getIP6Addrs() || [];
		var wanVal = wanUp
			? (wanAddrs.length ? wanAddrs[0].split('/')[0] : _('Connected'))
			: _('Disconnected');
		var wanProto = wanIf ? formatWanProto(wanIf.getProtocol()) : '';
		var wanDev = wanIf ? wanIf.getL3Device() : null;
		var wanRx = wanDev ? wanDev.getRXBytes() : null;
		var wanTx = wanDev ? wanDev.getTXBytes() : null;

		var nowMs = Date.now();
		var rxRate = null, txRate = null;
		if (wanUp && wanRx != null && wanTx != null) {
			if (prevWanSample && prevWanSample.dev === (wanDev ? wanDev.getName() : '') && (nowMs - prevWanSample.ts) >= 500) {
				var dt = (nowMs - prevWanSample.ts) / 1000;
				rxRate = Math.max(0, (wanRx - prevWanSample.rx) / dt);
				txRate = Math.max(0, (wanTx - prevWanSample.tx) / dt);
			}
			prevWanSample = { dev: wanDev ? wanDev.getName() : '', rx: wanRx, tx: wanTx, ts: nowMs };
		} else {
			prevWanSample = null;
		}

		var wanSubNodes;
		if (wanUp) {
			wanSubNodes = [
				E('div', { 'class': 'cb-wan-grid' }, [
					E('span', { 'class': 'cb-wan-tag' }, [ wanProto || 'WAN' ]),
					E('span', { 'class': 'cb-wan-num' }, [ '↓' + (rxRate != null ? formatRate(rxRate) : '—') ]),
					E('span', { 'class': 'cb-wan-num' }, [ '↑' + (txRate != null ? formatRate(txRate) : '—') ])
				]),
				E('div', { 'class': 'cb-wan-grid' }, [
					E('span', { 'class': 'cb-wan-tag' }, [ 'Σ' ]),
					E('span', { 'class': 'cb-wan-num' }, [ '↓' + formatBytes(wanRx) ]),
					E('span', { 'class': 'cb-wan-num' }, [ '↑' + formatBytes(wanTx) ])
				])
			];
		} else {
			wanSubNodes = [
				E('div', { 'class': 'cb-metric-sub' }, [ (wanProto ? wanProto + ' · ' : '') + _('No uplink') ]),
				E('div', { 'class': 'cb-metric-sub' }, [ '\u00a0' ])
			];
		}

		// 4. LAN
		var lanIf = networks.find(function(n) { return n.getName() === 'lan'; }) || null;
		var lanAddrs = lanIf ? (lanIf.getIPAddrs() || []) : [];
		var lanIp = lanAddrs.length ? lanAddrs[0].split('/')[0] : '—';
		var leases = Array.isArray(dhcp.dhcp_leases) ? dhcp.dhcp_leases : [];
		var lanVal = leases.length + ' ' + (leases.length === 1 ? _('device') : _('devices'));
		var lanSub = lanIp + (!isNaN(ctCount) ? ' · ' + ctCount + ' ' + _('conns') : '');

		var metricCells = [
			E('div', { 'class': 'cb-metric-cell' }, [
				E('div', { 'class': 'cb-metric-icon', 'title': 'CPU' }, [ makeFaIcon('cpu') ]),
				E('div', { 'class': 'cb-metric-copy' }, [
					E('div', { 'class': 'cb-metric-label' }, [ _('CPU Load') ]),
					E('div', { 'class': 'cb-metric-value' }, [ loadStr ]),
					E('div', { 'class': 'cb-metric-sub' }, [ cpuSub ])
				])
			]),
			E('div', { 'class': 'cb-metric-cell' }, [
				E('div', { 'class': 'cb-metric-icon is-info', 'title': 'RAM' }, [ makeFaIcon('ram') ]),
				E('div', { 'class': 'cb-metric-copy' }, [
					E('div', { 'class': 'cb-metric-label' }, [ _('Memory Available') ]),
					E('div', { 'class': 'cb-metric-value' }, [ memAvail.toFixed(1) + ' MiB' ]),
					E('div', { 'class': 'cb-metric-sub' }, [ memPct + '% / ' + memTotal.toFixed(0) + ' MiB' ])
				])
			]),
			E('div', { 'class': 'cb-metric-cell' }, [
				E('div', { 'class': 'cb-metric-icon ' + (wanUp ? 'is-success' : 'is-danger'), 'title': 'WAN' }, [ makeFaIcon('wan') ]),
				E('div', { 'class': 'cb-metric-copy' }, [
					E('div', { 'class': 'cb-metric-label' }, [ 'WAN' ]),
					E('div', { 'class': 'cb-metric-value' }, [ wanVal ]),
					...wanSubNodes
				])
			]),
			E('div', { 'class': 'cb-metric-cell' }, [
				E('div', { 'class': 'cb-metric-icon', 'title': 'LAN' }, [ makeFaIcon('lan') ]),
				E('div', { 'class': 'cb-metric-copy' }, [
					E('div', { 'class': 'cb-metric-label' }, [ 'LAN' ]),
					E('div', { 'class': 'cb-metric-value' }, [ lanVal ]),
					E('div', { 'class': 'cb-metric-sub' }, [ lanSub ])
				])
			])
		];

		// 5. Wi-Fi (Band client count + Channel, auto-hidden on wired-only routers)
		if (wifiDevs.length > 0) {
			var bandInfo = {};
			var totalClients = 0;
			var activeRadios = 0;

			wifiNets.forEach(function(wn, idx) {
				if (wn.isDisabled && wn.isDisabled()) return;
				var band = detectBand(wn);
				var ch = wn.getChannel ? wn.getChannel() : null;
				var list = Array.isArray(assocLists[idx]) ? assocLists[idx] : [];
				if (!bandInfo[band]) bandInfo[band] = { clients: 0, ch: null };
				bandInfo[band].clients += list.length;
				if (ch != null && ch !== '' && !bandInfo[band].ch) bandInfo[band].ch = ch;
				totalClients += list.length;
				activeRadios++;
			});

			var bandOrder = ['6G', '5G', '2.4G', 'Wi-Fi'];
			var activeBands = bandOrder.filter(function(b) { return bandInfo[b] != null; });

			var wifiVal = activeRadios > 0
				? (totalClients + ' ' + (totalClients === 1 ? _('client') : _('clients')))
				: _('Disabled');

			var wifiSubNodes;
			if (activeRadios > 0 && activeBands.length > 0) {
				var countLine = activeBands.map(function(b) {
					return b + ' (' + bandInfo[b].clients + ')';
				}).join(' · ');
				var chLine = activeBands.map(function(b) {
					return b + ' Ch' + (bandInfo[b].ch != null ? bandInfo[b].ch : '?');
				}).join(' · ');
				wifiSubNodes = [
					E('div', { 'class': 'cb-metric-sub cb-metric-sub-mono' }, [ countLine ]),
					E('div', { 'class': 'cb-metric-sub cb-metric-sub-mono' }, [ chLine ])
				];
			} else {
				wifiSubNodes = [
					E('div', { 'class': 'cb-metric-sub' }, [ _('All radios off') ])
				];
			}

			metricCells.push(
				E('div', { 'class': 'cb-metric-cell' }, [
					E('div', { 'class': 'cb-metric-icon ' + (activeRadios > 0 ? 'is-warning' : 'is-neutral'), 'title': 'Wi-Fi' }, [ makeFaIcon('wifi') ]),
					E('div', { 'class': 'cb-metric-copy' }, [
						E('div', { 'class': 'cb-metric-label' }, [ _('Wireless') ]),
						E('div', { 'class': 'cb-metric-value' }, [ wifiVal ]),
						...wifiSubNodes
					])
				])
			);
		}

		return E('div', { 'class': 'cb-overview-wrap' }, [
			E('div', { 'class': 'cb-hero' }, [
				E('div', { 'class': 'cb-hero-content' }, [
					E('div', { 'class': 'cb-hero-eyebrow' }, [ model ]),
					E('div', { 'class': 'cb-hero-title' }, [
						E('span', {}, [ board.hostname || 'OpenWrt' ]),
						...pills
					]),
					E('div', { 'class': 'cb-hero-meta' }, heroMeta)
				])
			]),
			E('div', { 'class': 'cb-metrics-card' }, [
				E('div', { 'class': 'cb-metrics-strip cb-metrics-cols-' + metricCells.length }, metricCells)
			])
		]);
	}
});
