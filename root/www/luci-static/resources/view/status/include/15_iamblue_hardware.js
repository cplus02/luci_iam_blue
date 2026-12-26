'use strict';
'require baseclass';
'require fs';
'require uci';

function parsePpeFlows(raw) {
	if (!raw) return null;
	var lines = raw.trim().split('\n').filter(function(l) {
		return l.trim() && !l.startsWith('index');
	});
	return lines.length;
}

function parseNssFlows(raw) {
	if (!raw) return null;
	var m1 = raw.match(/bound\s+(\d+)\s+pushed\s+(\d+)/);
	var m2 = raw.match(/firmware\s+(\d+)/);
	if (!m1) return null;
	return {
		bound: parseInt(m1[1], 10),
		pushed: parseInt(m1[2], 10),
		err: m2 ? parseInt(m2[1], 10) : 0
	};
}

function parseMtkWed(raw) {
	if (!raw) return null;
	var lines = raw.trim().split('\n').filter(function(l) { return l.includes('BND'); });
	return lines.length;
}

return baseclass.extend({
	title: _('Hardware Acceleration & Sensors'),

	load: function() {
		return Promise.all([
			L.resolveDefault(uci.load('firewall'), null),
			L.resolveDefault(uci.load('nss-wifi'), null),
			L.resolveDefault(fs.read('/sys/kernel/debug/3a000000.ppe/flows'), ''),
			L.resolveDefault(fs.read('/sys/kernel/debug/39000000.nss/flows'), ''),
			L.resolveDefault(fs.read('/sys/kernel/debug/ppe0/entries'), ''),
			L.resolveDefault(fs.trimmed('/sys/devices/virtual/thermal/thermal_zone4/temp'), ''),
			L.resolveDefault(fs.trimmed('/sys/devices/virtual/thermal/thermal_zone0/temp'), ''),
			L.resolveDefault(fs.trimmed('/sys/devices/virtual/thermal/thermal_zone2/temp'), ''),
			L.resolveDefault(fs.trimmed('/sys/devices/platform/pwm-fan/hwmon/hwmon7/fan1_input'), ''),
			L.resolveDefault(fs.trimmed('/sys/devices/platform/pwm-fan/hwmon/hwmon7/pwm1'), '')
		]);
	},

	render: function(data) {
		var ppeCount = parsePpeFlows(data[2]);
		var nssStats = parseNssFlows(data[3]);
		var wedCount = parseMtkWed(data[4]);

		var cpuTemp = parseInt(data[5], 10);
		var nssTemp = parseInt(data[6], 10);
		var wifiTemp = parseInt(data[7], 10);
		var fanRpm = parseInt(data[8], 10);
		var fanPwm = parseInt(data[9], 10);

		var hwOffload = uci.get('firewall', '@defaults[0]', 'flow_offloading_hw') === '1';
		var swOffload = uci.get('firewall', '@defaults[0]', 'flow_offloading') === '1';
		var nssEnabled = uci.get('nss-wifi', 'general', 'offload') === '1';

		var rows = [];

		// 1. Hardware / Flow Offloading (PPE / MediaTek WED / Generic)
		if (ppeCount != null) {
			rows.push([
				_('Wired PPE Offload'),
				E('span', { 'class': 'cb-hw-val' }, [
					E('span', { 'class': 'label ' + (hwOffload ? 'success' : '') }, [ hwOffload ? _('HW Offload') : _('Disabled') ]),
					' ',
					E('span', { 'class': 'cb-mono' }, [ _('%d active hardware flows').format(ppeCount) ])
				])
			]);
		} else if (wedCount != null) {
			rows.push([
				_('MediaTek PPE / WED'),
				E('span', { 'class': 'cb-hw-val' }, [
					E('span', { 'class': 'label ' + (hwOffload ? 'success' : '') }, [ hwOffload ? _('HW Offload') : _('Disabled') ]),
					' ',
					E('span', { 'class': 'cb-mono' }, [ _('%d bound entries').format(wedCount) ])
				])
			]);
		} else if (hwOffload || swOffload) {
			rows.push([
				_('Flow Offloading'),
				E('span', { 'class': 'label success' }, [ hwOffload ? _('Hardware Offloading') : _('Software Offloading') ])
			]);
		}

		// 2. Wireless NSS Offload (Qualcomm IPQ)
		if (nssStats != null) {
			rows.push([
				_('Wireless NSS Offload'),
				E('span', { 'class': 'cb-hw-val' }, [
					E('span', { 'class': 'label ' + (nssEnabled ? 'success' : '') }, [ nssEnabled ? _('Active') : _('Disabled') ]),
					' ',
					E('span', { 'class': 'cb-mono' }, [
						_('bound %d · pushed %d · fw err %d').format(nssStats.bound, nssStats.pushed, nssStats.err)
					])
				])
			]);
		}

		// 3. Thermal Sensors (only if available)
		var temps = [];
		if (!isNaN(cpuTemp) && cpuTemp > 0) temps.push('CPU ' + (cpuTemp / 1000).toFixed(1) + ' °C');
		if (!isNaN(nssTemp) && nssTemp > 0) temps.push('NSS ' + (nssTemp / 1000).toFixed(1) + ' °C');
		if (!isNaN(wifiTemp) && wifiTemp > 0) temps.push('Wi-Fi ' + (wifiTemp / 1000).toFixed(1) + ' °C');
		if (temps.length > 0) {
			rows.push([
				_('Thermal Sensors'),
				E('span', { 'class': 'cb-mono' }, [ temps.join(' · ') ])
			]);
		}

		// 4. Cooling Fan (only if pwm-fan exists)
		if (!isNaN(fanRpm)) {
			var pwmPct = !isNaN(fanPwm) ? Math.round((fanPwm / 255) * 100) : null;
			rows.push([
				_('Cooling Fan'),
				E('span', { 'class': 'cb-mono' }, [
					fanRpm > 0
						? (fanRpm + ' RPM' + (pwmPct != null ? ' (PWM ' + pwmPct + '%)' : ''))
						: _('Standby (0 RPM)')
				])
			]);
		}

		// Return null on generic routers with no special hardware/sensor telemetry
		if (rows.length === 0)
			return null;

		var table = E('table', { 'class': 'table' });
		rows.forEach(function(r) {
			table.appendChild(E('tr', { 'class': 'tr' }, [
				E('td', { 'class': 'td left', 'width': '33%' }, [ r[0] ]),
				E('td', { 'class': 'td left' }, [ r[1] ])
			]));
		});

		return table;
	}
});
