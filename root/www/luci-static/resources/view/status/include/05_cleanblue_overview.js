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
			if (hasPpe) pills.push(E('span', { 'class': 'cb-hero-pill' }, [ 'PPE HW Offload' ]));
			else if (hasMtkWed) pills.push(E('span', { 'class': 'cb-hero-pill' }, [ 'WED HW Offload' ]));
			else pills.push(E('span', { 'class': 'cb-hero-pill' }, [ 'HW Offload' ]));
		} else if (swOffload) {
			pills.push(E('span', { 'class': 'cb-hero-pill' }, [ 'SW Offload' ]));
		}
		if (nssOffload && hasNss) {
			pills.push(E('span', { 'class': 'cb-hero-pill' }, [ 'NSS Wi-Fi' ]));
		}

		var heroMeta = [ E('span', { 'class': 'cb-hero-meta-uptime' }, [ _('Uptime') + ': ' + uptimeStr ]) ];
		if (hasTemp) {
			heroMeta.push(E('span', { 'class': 'cb-hero-meta-temp' }, [ 'Temp: ' + tempStr + (fanStr ? ' (' + fanStr + ')' : '') ]));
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
				E('div', { 'class': 'cb-metric-icon' }, [ E('span', {}, [ 'CPU' ]) ]),
				E('div', { 'class': 'cb-metric-copy' }, [
					E('div', { 'class': 'cb-metric-label' }, [ _('Load Average') ]),
					E('div', { 'class': 'cb-metric-value' }, [ loadStr ]),
					E('div', { 'class': 'cb-metric-sub' }, [ cpuSub ])
				])
			]),
			E('div', { 'class': 'cb-metric-cell' }, [
				E('div', { 'class': 'cb-metric-icon is-info' }, [ E('span', {}, [ 'RAM' ]) ]),
				E('div', { 'class': 'cb-metric-copy' }, [
					E('div', { 'class': 'cb-metric-label' }, [ _('Total Available') ]),
					E('div', { 'class': 'cb-metric-value' }, [ memAvail.toFixed(1) + ' MiB' ]),
					E('div', { 'class': 'cb-metric-sub' }, [ memPct + '% / ' + memTotal.toFixed(0) + ' MiB' ])
				])
			]),
			E('div', { 'class': 'cb-metric-cell' }, [
				E('div', { 'class': 'cb-metric-icon ' + (wanUp ? 'is-success' : 'is-danger') }, [ E('span', {}, [ 'WAN' ]) ]),
				E('div', { 'class': 'cb-metric-copy' }, [
					E('div', { 'class': 'cb-metric-label' }, [ 'WAN' ]),
					E('div', { 'class': 'cb-metric-value' }, [ wanVal ]),
					...wanSubNodes
				])
			]),
			E('div', { 'class': 'cb-metric-cell' }, [
				E('div', { 'class': 'cb-metric-icon' }, [ E('span', {}, [ 'LAN' ]) ]),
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
					E('div', { 'class': 'cb-metric-icon ' + (activeRadios > 0 ? 'is-warning' : 'is-neutral') }, [ E('span', {}, [ 'Wi-Fi' ]) ]),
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
