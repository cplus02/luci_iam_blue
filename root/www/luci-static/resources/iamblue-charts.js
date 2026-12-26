'use strict';
'require baseclass';

/*
 * IAm Blue Modern Interactive Charts (Realtime Graphs & Channel Analysis)
 * Non-destructive theme-layer Canvas renderer reading live data from LuCI's
 * native SVG polylines & scan tables. Zero extra RPC calls, zero core overrides.
 *
 * SPDX-License-Identifier: LGPL-3.0-or-later
 */

const SERIES_PALETTE = {
	load01: '#357abd',
	load05: '#0ea5e9',
	load15: '#8b5cf6',
	rx: '#357abd',
	tx: '#10b981',
	rssi: '#357abd',
	noise: '#ef4444',
	rate: '#10b981',
	tcp: '#357abd',
	udp: '#10b981',
	other: '#f59e0b'
};

const CHANNEL_PALETTE = [
	'#357abd', '#10b981', '#8b5cf6', '#f59e0b', '#ef4444',
	'#06b6d4', '#6366f1', '#ec4899', '#14b8a6', '#f97316'
];

function hexToRgba(hex, alpha) {
	const m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
	if (!m) return `rgba(53, 122, 189, ${alpha})`;
	const n = parseInt(m[1], 16);
	return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

function parseNumericLabel(txt) {
	const s = (txt || '').trim();
	const m = s.match(/(-?\d+(?:\.\d+)?)\s*([A-Za-z%]+(?:\/[A-Za-z]+)?)?/);
	if (!m) return null;
	return { value: parseFloat(m[1]), unit: (m[2] || '').trim() };
}

function cleanAxisLabel(txt) {
	const s = (txt || '').trim();
	// Strip secondary parenthesized unit like "1.80 Mbit/s (225.00 KiB/s)" -> "1.80 Mbit/s"
	return s.replace(/\s*\([^)]*\)\s*$/, '').trim();
}

function formatScaledValue(val, unit, decimals) {
	if (!isFinite(val)) return '—';
	if (Math.abs(val) < 1e-6) val = 0;
	const d = decimals != null ? decimals : (Math.abs(val) >= 100 ? 0 : (Math.abs(val) >= 10 ? 1 : 2));
	const num = val.toFixed(d);
	return unit ? `${num} ${unit}` : num;
}

function drawSmoothCurve(ctx, pts) {
	if (pts.length < 2) return;
	ctx.moveTo(pts[0].x, pts[0].y);
	if (pts.length === 2) {
		ctx.lineTo(pts[1].x, pts[1].y);
		return;
	}
	for (let i = 0; i < pts.length - 1; i++) {
		const p0 = pts[Math.max(0, i - 1)];
		const p1 = pts[i];
		const p2 = pts[i + 1];
		const p3 = pts[Math.min(pts.length - 1, i + 2)];
		const cp1x = p1.x + (p2.x - p0.x) / 6;
		const cp1y = p1.y + (p2.y - p0.y) / 6;
		const cp2x = p2.x - (p3.x - p1.x) / 6;
		const cp2y = p2.y - (p3.y - p1.y) / 6;
		ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, p2.x, p2.y);
	}
}

return baseclass.extend({
	__init__() {
		this.page = document.body.getAttribute('data-page') || '';
		this.scanAndEnhance();

		if (typeof MutationObserver !== 'undefined') {
			const view = document.querySelector('#view');
			if (view) {
				let timer = null;
				const obs = new MutationObserver(() => {
					if (timer) return;
					timer = setTimeout(() => {
						timer = null;
						this.scanAndEnhance();
					}, 120);
				});
				obs.observe(view, { childList: true, subtree: true });
			}
		}
	},

	scanAndEnhance() {
		if (this.page.startsWith('admin-status-realtime')) {
			this.enhanceRealtimeGraphs();
		} else if (this.page === 'admin-status-channel_analysis') {
			this.enhanceChannelAnalysis();
		}
	},

	/* =====================================================================
	 * 1. Realtime Graphs (Load, Bandwidth, Wireless, Connections)
	 * ===================================================================== */
	enhanceRealtimeGraphs() {
		const svgs = document.querySelectorAll('#view svg');
		svgs.forEach((svg) => {
			if (svg.dataset.ibChartInit === '1') return;
			const polylines = Array.from(svg.querySelectorAll('polyline[id]'));
			if (!polylines.length) return;
			const host = svg.parentElement;
			if (!host) return;

			svg.dataset.ibChartInit = '1';
			host.classList.add('ib-chart-host');
			host.style.border = '';
			host.style.background = '';

			// Hide stock SVG cleanly without collapsing its layout box (LuCI reads offsetWidth)
			svg.classList.add('ib-stock-svg');

			const canvas = document.createElement('canvas');
			canvas.className = 'ib-chart-canvas';
			const tooltip = document.createElement('div');
			tooltip.className = 'ib-chart-tooltip';
			host.appendChild(canvas);
			host.appendChild(tooltip);

			// Find associated legend table directly following this chart container
			const legendInfo = this.enhanceLegendTable(host, polylines);

			const state = {
				hoverRatio: null,
				raf: null,
				seriesData: []
			};

			const render = () => {
				state.raf = null;
				if (!host.offsetParent) return;
				this.drawRealtimeCanvas(host, svg, canvas, tooltip, polylines, legendInfo, state);
			};

			const schedule = () => {
				if (!state.raf) state.raf = requestAnimationFrame(render);
			};

			// Re-render whenever LuCI updates polyline points or Y-axis labels
			const obs = new MutationObserver(schedule);
			obs.observe(svg, {
				attributes: true,
				attributeFilter: ['points'],
				childList: true,
				characterData: true,
				subtree: true
			});

			if (typeof ResizeObserver !== 'undefined') {
				new ResizeObserver(schedule).observe(host);
			}
			window.addEventListener('resize', schedule, { passive: true });

			// Interactive crosshair & hover tooltip
			canvas.addEventListener('mousemove', (ev) => {
				const rect = canvas.getBoundingClientRect();
				const padL = 88, padR = 16;
				const plotW = rect.width - padL - padR;
				if (plotW <= 10) return;
				const x = ev.clientX - rect.left;
				if (x < padL || x > rect.width - padR) {
					state.hoverRatio = null;
					tooltip.classList.remove('is-visible');
					schedule();
					return;
				}
				state.hoverRatio = Math.max(0, Math.min(1, (x - padL) / plotW));
				schedule();
			});

			canvas.addEventListener('mouseleave', () => {
				state.hoverRatio = null;
				tooltip.classList.remove('is-visible');
				schedule();
			});

			schedule();
		});
	},

	enhanceLegendTable(host, polylines) {
		const info = {};
		const seriesIds = polylines.map((p) => p.id);

		// Walk siblings to find the legend <table> immediately below this chart
		let sib = host.nextElementSibling;
		let table = null;
		for (let hops = 0; hops < 6 && sib; hops++, sib = sib.nextElementSibling) {
			if (sib.classList && sib.classList.contains('table')) {
				table = sib;
				break;
			}
		}

		if (table && table.dataset.ibLegendInit !== '1') {
			table.dataset.ibLegendInit = '1';
			table.classList.add('ib-chart-legend-table');
			const strongs = Array.from(table.querySelectorAll('strong[style*="border-bottom"]'));
			strongs.forEach((st, idx) => {
				const id = seriesIds[idx] || seriesIds[0];
				const color = SERIES_PALETTE[id] || CHANNEL_PALETTE[idx % CHANNEL_PALETTE.length];
				const labelText = (st.textContent || '').replace(/[:：]\s*$/, '').trim();
				st.style.borderBottom = 'none';
				st.classList.add('ib-series-label');
				st.style.setProperty('--ib-series-color', color);
				info[id] = { label: labelText, color };
			});
		}

		seriesIds.forEach((id, idx) => {
			if (!info[id]) {
				info[id] = {
					label: id.toUpperCase(),
					color: SERIES_PALETTE[id] || CHANNEL_PALETTE[idx % CHANNEL_PALETTE.length]
				};
			}
		});
		return info;
	},

	drawRealtimeCanvas(host, svg, canvas, tooltip, polylines, legendInfo, state) {
		const rect = host.getBoundingClientRect();
		const W = Math.max(300, Math.floor(rect.width));
		const H = Math.max(220, Math.floor(rect.height));
		const dpr = Math.min(window.devicePixelRatio || 1, 2);

		if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
			canvas.width = Math.round(W * dpr);
			canvas.height = Math.round(H * dpr);
		}

		const ctx = canvas.getContext('2d');
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		ctx.clearRect(0, 0, W, H);

		const padL = 88;
		const padR = 16;
		const padT = 18;
		const padB = 28;
		const plotW = W - padL - padR;
		const plotH = H - padT - padB;
		const svgW = Math.max(1, svg.clientWidth || W);
		const svgH = Math.max(1, (svg.clientHeight || H) - 2);

		// Parse Y-axis labels from LuCI's SVG text nodes
		const l75 = cleanAxisLabel(svg.querySelector('#label_75')?.textContent || '');
		const l50 = cleanAxisLabel(svg.querySelector('#label_50')?.textContent || '');
		const l25 = cleanAxisLabel(svg.querySelector('#label_25')?.textContent || '');
		const p75 = parseNumericLabel(l75);
		const p50 = parseNumericLabel(l50);
		const p25 = parseNumericLabel(l25);

		// Detect linear scale (topVal at 100%, bottomVal at 0%) — handles wireless dBm offsets too!
		let bottomVal = 0;
		let topVal = 100;
		let unit = '';
		let hasScale = false;
		if (p75 && p25 && p75.value !== p25.value) {
			const span50 = p75.value - p25.value; // 50% of chart height
			bottomVal = p25.value - span50 * 0.5;
			topVal = p75.value + span50 * 0.5;
			if (Math.abs(bottomVal) < Math.abs(span50) * 0.04) bottomVal = 0;
			unit = p75.unit || p50?.unit || p25.unit || '';
			hasScale = true;
		} else if (p50) {
			bottomVal = 0;
			topVal = p50.value * 2;
			unit = p50.unit;
			hasScale = true;
		}

		const yLabels = [
			{ frac: 0, text: hasScale ? formatScaledValue(topVal, unit) : '' },
			{ frac: 0.25, text: l75 },
			{ frac: 0.50, text: l50 },
			{ frac: 0.75, text: l25 },
			{ frac: 1, text: hasScale ? formatScaledValue(bottomVal, unit) : '0' }
		];

		// Subtle plot area backdrop
		ctx.fillStyle = '#fbfdff';
		ctx.fillRect(padL, padT, plotW, plotH);

		// Horizontal dashed grid + Y-axis labels
		ctx.font = '500 11px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';
		ctx.textAlign = 'right';
		ctx.textBaseline = 'middle';
		yLabels.forEach((yl) => {
			const y = Math.round(padT + plotH * yl.frac) + 0.5;
			ctx.beginPath();
			ctx.setLineDash(yl.frac === 1 ? [] : [3, 4]);
			ctx.strokeStyle = yl.frac === 1 ? '#d7e0ea' : '#e8eef5';
			ctx.lineWidth = 1;
			ctx.moveTo(padL, y);
			ctx.lineTo(padL + plotW, y);
			ctx.stroke();

			if (yl.text) {
				ctx.fillStyle = '#64748b';
				ctx.fillText(yl.text, padL - 9, y);
			}
		});
		ctx.setLineDash([]);

		// Vertical time ticks from LuCI's SVG <text> nodes ("1m", "2m", "3m"...)
		const timeTexts = Array.from(svg.querySelectorAll('text:not([id])'));
		let maxMinutes = 3;
		ctx.textAlign = 'center';
		ctx.textBaseline = 'top';
		timeTexts.forEach((tn) => {
			const rawX = parseFloat(tn.getAttribute('x') || '0');
			const txt = (tn.textContent || '').trim();
			const mm = txt.match(/^(\d+)m$/);
			if (mm) maxMinutes = Math.max(maxMinutes, parseInt(mm[1], 10));
			const frac = Math.max(0, Math.min(1, (rawX - 5) / svgW));
			const cx = Math.round(padL + frac * plotW) + 0.5;
			ctx.beginPath();
			ctx.strokeStyle = '#eef2f7';
			ctx.lineWidth = 1;
			ctx.moveTo(cx, padT);
			ctx.lineTo(cx, padT + plotH);
			ctx.stroke();

			ctx.fillStyle = '#94a3b8';
			ctx.fillText('-' + txt, cx, padT + plotH + 8);
		});
		ctx.textAlign = 'right';
		ctx.fillStyle = '#64748b';
		ctx.fillText(_('Now'), padL + plotW, padT + plotH + 8);

		// Extract & render each polyline series
		const parsedSeries = [];
		polylines.forEach((pl, idx) => {
			const raw = (pl.getAttribute('points') || '').trim();
			if (!raw) return;
			const pairs = raw.split(/\s+/).map((tok) => {
				const [x, y] = tok.split(',').map(Number);
				return { x, y };
			}).filter((p) => isFinite(p.x) && isFinite(p.y));

			// LuCI polylines start with "0,H" and end with "W,yLast W,H"
			const dataPts = pairs.length > 4 ? pairs.slice(1, pairs.length - 2) : pairs;
			if (dataPts.length < 2) return;

			const maxX = Math.max(1, dataPts[dataPts.length - 1].x || svgW);
			const meta = legendInfo[pl.id] || {
				label: pl.id,
				color: SERIES_PALETTE[pl.id] || CHANNEL_PALETTE[idx % CHANNEL_PALETTE.length]
			};

			const screenPts = dataPts.map((pt) => {
				const rx = Math.max(0, Math.min(1, pt.x / maxX));
				const ry = Math.max(0, Math.min(1, pt.y / svgH));
				return {
					rx,
					ry,
					x: padL + rx * plotW,
					y: padT + ry * plotH
				};
			});

			// Gradient area fill
			const grad = ctx.createLinearGradient(0, padT, 0, padT + plotH);
			grad.addColorStop(0, hexToRgba(meta.color, 0.24));
			grad.addColorStop(1, hexToRgba(meta.color, 0.01));

			ctx.save();
			ctx.beginPath();
			drawSmoothCurve(ctx, screenPts);
			ctx.lineTo(screenPts[screenPts.length - 1].x, padT + plotH);
			ctx.lineTo(screenPts[0].x, padT + plotH);
			ctx.closePath();
			ctx.fillStyle = grad;
			ctx.fill();

			// Crisp curve stroke
			ctx.beginPath();
			drawSmoothCurve(ctx, screenPts);
			ctx.strokeStyle = meta.color;
			ctx.lineWidth = 2.1;
			ctx.lineJoin = 'round';
			ctx.lineCap = 'round';
			ctx.stroke();

			// Latest point live indicator dot
			const last = screenPts[screenPts.length - 1];
			ctx.beginPath();
			ctx.arc(last.x, last.y, 3.2, 0, Math.PI * 2);
			ctx.fillStyle = '#ffffff';
			ctx.fill();
			ctx.lineWidth = 2;
			ctx.strokeStyle = meta.color;
			ctx.stroke();
			ctx.restore();

			parsedSeries.push({ id: pl.id, meta, pts: screenPts });
		});

		// Interactive hover crosshair + floating tooltip
		if (state.hoverRatio != null && parsedSeries.length > 0) {
			const hx = padL + state.hoverRatio * plotW;

			ctx.save();
			ctx.beginPath();
			ctx.setLineDash([3, 3]);
			ctx.strokeStyle = '#94a3b8';
			ctx.lineWidth = 1;
			ctx.moveTo(Math.round(hx) + 0.5, padT);
			ctx.lineTo(Math.round(hx) + 0.5, padT + plotH);
			ctx.stroke();
			ctx.setLineDash([]);

			const secAgo = Math.round((1 - state.hoverRatio) * maxMinutes * 60);
			const timeTitle = secAgo <= 2
				? _('Now')
				: (secAgo >= 60 ? `-${Math.floor(secAgo / 60)}m ${secAgo % 60}s` : `-${secAgo}s`);

			const rowsHtml = [];
			parsedSeries.forEach((s) => {
				const idx = Math.max(0, Math.min(s.pts.length - 1, Math.round(state.hoverRatio * (s.pts.length - 1))));
				const pt = s.pts[idx];
				ctx.beginPath();
				ctx.arc(pt.x, pt.y, 4.2, 0, Math.PI * 2);
				ctx.fillStyle = s.meta.color;
				ctx.fill();
				ctx.lineWidth = 2;
				ctx.strokeStyle = '#ffffff';
				ctx.stroke();

				const val = hasScale ? (topVal - pt.ry * (topVal - bottomVal)) : (1 - pt.ry) * 100;
				const valStr = hasScale ? formatScaledValue(val, unit) : `${Math.round(val)}%`;
				rowsHtml.push(
					`<div class="ib-tt-row"><span class="ib-tt-dot" style="background:${s.meta.color}"></span><span class="ib-tt-name">${this.esc(s.meta.label)}</span><span class="ib-tt-val">${this.esc(valStr)}</span></div>`
				);
			});
			ctx.restore();

			tooltip.innerHTML = `<div class="ib-tt-head">${this.esc(timeTitle)}</div>${rowsHtml.join('')}`;
			tooltip.classList.add('is-visible');
			const tw = tooltip.offsetWidth || 160;
			const leftPos = (hx + tw + 16 > W) ? Math.max(8, hx - tw - 12) : (hx + 12);
			tooltip.style.left = leftPos + 'px';
			tooltip.style.top = (padT + 8) + 'px';
		} else {
			tooltip.classList.remove('is-visible');
		}
	},

	/* =====================================================================
	 * 2. Channel Analysis (2.4GHz / 5GHz / 6GHz Spectrum Dome Analyzer)
	 * ===================================================================== */
	enhanceChannelAnalysis() {
		const tabs = document.querySelectorAll('#view [data-tab][data-tab-title]');
		tabs.forEach((tab) => {
			if (tab.dataset.ibChanInit === '1') return;
			const graphHost = tab.querySelector('#channel_graph');
			const table = tab.querySelector('table.table');
			if (!graphHost || !table) return;

			tab.dataset.ibChanInit = '1';
			const svg = graphHost.querySelector('svg');
			if (!svg) return;

			graphHost.classList.add('ib-chart-host', 'ib-chan-host');
			graphHost.style.border = '';
			graphHost.style.background = '';
			graphHost.style.height = '340px';
			svg.classList.add('ib-stock-svg');

			const summary = document.createElement('div');
			summary.className = 'ib-ch-summary';
			graphHost.parentNode.insertBefore(summary, graphHost);

			const canvas = document.createElement('canvas');
			canvas.className = 'ib-chart-canvas';
			const tooltip = document.createElement('div');
			tooltip.className = 'ib-chart-tooltip';
			graphHost.appendChild(canvas);
			graphHost.appendChild(tooltip);

			const state = {
				hoverX: null,
				highlightBssid: null,
				raf: null,
				aps: [],
				channels: [],
				band: /2\.4\s*GHz/i.test(tab.getAttribute('data-tab-title') || '') ? '2.4'
					: (/6\s*GHz/i.test(tab.getAttribute('data-tab-title') || '') ? '6' : '5')
			};

			const render = () => {
				state.raf = null;
				if (!graphHost.offsetParent) return;
				this.drawChannelSpectrum(tab, graphHost, svg, table, summary, canvas, tooltip, state);
			};

			const schedule = () => {
				if (!state.raf) state.raf = requestAnimationFrame(render);
			};

			// Watch both scan table & stock SVG (when Refresh Channels or tab switches run)
			const obs = new MutationObserver(schedule);
			obs.observe(table, { childList: true, subtree: true, characterData: true });
			obs.observe(svg, { childList: true, subtree: true });

			// Watch data-tab-active attribute so newly selected band tab renders immediately
			const tabObs = new MutationObserver(schedule);
			tabObs.observe(tab, { attributes: true, attributeFilter: ['data-tab-active'] });

			if (typeof ResizeObserver !== 'undefined') {
				new ResizeObserver(schedule).observe(graphHost);
			}
			window.addEventListener('resize', schedule, { passive: true });

			// Two-way highlight: hover row in scan table -> highlight dome on canvas
			table.addEventListener('mouseover', (ev) => {
				const tr = ev.target.closest('tr.tr:not(.table-titles)');
				if (!tr) return;
				const bssid = tr.dataset.ibBssid || null;
				if (state.highlightBssid !== bssid) {
					state.highlightBssid = bssid;
					schedule();
				}
			});
			table.addEventListener('mouseleave', () => {
				if (state.highlightBssid !== null) {
					state.highlightBssid = null;
					schedule();
				}
			});

			// Interactive canvas crosshair
			canvas.addEventListener('mousemove', (ev) => {
				const rect = canvas.getBoundingClientRect();
				state.hoverX = ev.clientX - rect.left;
				schedule();
			});
			canvas.addEventListener('mouseleave', () => {
				state.hoverX = null;
				tooltip.classList.remove('is-visible');
				schedule();
			});

			schedule();
		});
	},

	parseChannelAPs(table, svg, band) {
		// Extract available channels from LuCI's SVG axis text nodes
		const chNums = [];
		svg.querySelectorAll('text').forEach((t) => {
			const s = (t.textContent || '').trim();
			if (/^\d{1,3}$/.test(s)) {
				const n = parseInt(s, 10);
				if (n > 0 && n <= 233 && !chNums.includes(n)) chNums.push(n);
			}
		});
		chNums.sort((a, b) => a - b);

		const defaultCh = band === '2.4'
			? [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]
			: [36, 40, 44, 48, 52, 56, 60, 64, 100, 104, 108, 112, 116, 120, 124, 128, 132, 136, 140, 144, 149, 153, 157, 161, 165];
		const channels = chNums.length >= 3 ? chNums : defaultCh;

		// Parse AP rows from the scan table
		const rows = Array.from(table.querySelectorAll('tr.tr:not(.table-titles)'));
		const aps = [];
		rows.forEach((tr, idx) => {
			const tds = tr.querySelectorAll('td.td');
			if (tds.length < 6) return;
			const sigText = (tds[0].textContent || '').trim();
			const sigMatch = sigText.match(/(-?\d+)\s*dBm/i);
			const signal = sigMatch ? parseInt(sigMatch[1], 10) : -85;

			const rawSsid = (tds[1].textContent || '').replace(/^[⬤●•]\s*/, '').trim();
			const ssid = rawSsid || _('hidden');
			const ch = parseInt((tds[2].textContent || '').trim(), 10);
			const widthStr = (tds[3].textContent || '').trim();
			const wm = widthStr.match(/(\d+)\s*MHz/i);
			const widthMhz = wm ? parseInt(wm[1], 10) : 20;
			const mode = (tds[4].textContent || '').trim();
			const bssid = (tds[5].textContent || '').trim();

			if (!ch || isNaN(ch)) return;

			const color = CHANNEL_PALETTE[idx % CHANNEL_PALETTE.length];
			tr.dataset.ibBssid = bssid || ('ap_' + idx);

			// Sync row dot color with our harmonious palette
			const dotSpan = tds[1].querySelector('span[style*="color"]');
			if (dotSpan && dotSpan.style.color !== color) {
				dotSpan.style.color = color;
			}

			// Compute channel span in channel-number units (5 MHz per channel step)
			const spanCh = widthMhz / 5; // 20MHz -> 4, 40MHz -> 8, 80MHz -> 16, 160MHz -> 32
			let centerCh = ch;
			if (band !== '2.4' && widthMhz >= 40) {
				// Standard 5GHz center channel block alignment
				const blockSize = spanCh;
				const idxInCh = channels.indexOf(ch);
				if (idxInCh >= 0 && widthMhz === 80) {
					const blockStart = [36, 52, 100, 116, 132, 149].find((s) => ch >= s && ch <= s + 12);
					if (blockStart != null) centerCh = blockStart + 6;
				} else if (widthMhz === 160) {
					const blockStart = [36, 100].find((s) => ch >= s && ch <= s + 28);
					if (blockStart != null) centerCh = blockStart + 14;
				} else if (widthMhz === 40) {
					const blockStart = [36, 44, 52, 60, 100, 108, 116, 124, 132, 140, 149, 157].find((s) => ch >= s && ch <= s + 4);
					if (blockStart != null) centerCh = blockStart + 2;
				}
			}

			aps.push({
				id: bssid || ('ap_' + idx),
				ssid,
				bssid,
				channel: ch,
				centerCh,
				halfSpan: spanCh / 2,
				widthMhz,
				widthStr,
				signal: Math.max(-100, Math.min(-25, signal)),
				mode,
				color
			});
		});

		return { channels, aps };
	},

	pickRecommendedChannel(channels, aps, band) {
		const candidates = band === '2.4'
			? [1, 6, 11].filter((c) => channels.includes(c))
			: channels.filter((c) => c >= 36 && c <= 165);
		if (!candidates.length) return null;

		let best = candidates[0];
		let bestScore = Infinity;
		candidates.forEach((cand) => {
			let score = 0;
			aps.forEach((ap) => {
				const dist = Math.abs(cand - ap.centerCh);
				if (dist <= ap.halfSpan + 1) {
					// Stronger overlapping signals penalize more heavily
					const weight = Math.max(1, 105 + ap.signal);
					score += weight * (1 - dist / (ap.halfSpan + 2));
				}
			});
			// Slight preference for non-DFS channels on 5GHz (36-48, 149-165)
			if (band === '5' && cand >= 52 && cand <= 144) score += 2;
			if (score < bestScore) {
				bestScore = score;
				best = cand;
			}
		});
		return { channel: best, quiet: bestScore < 5 };
	},

	drawChannelSpectrum(tab, host, svg, table, summary, canvas, tooltip, state) {
		const { channels, aps } = this.parseChannelAPs(table, svg, state.band);
		state.channels = channels;
		state.aps = aps;

		// Update summary strip above chart
		const isScanning = !!table.querySelector('.spinning');
		const rec = !isScanning ? this.pickRecommendedChannel(channels, aps, state.band) : null;
		const bandLabel = state.band === '2.4' ? '2.4 GHz' : (state.band === '6' ? '6 GHz' : '5 GHz');
		const summaryHtml = isScanning
			? `<span class="ib-ch-pill"><strong>${this.esc(bandLabel)}</strong></span><span class="ib-ch-pill">${this.esc(_('Scanning…'))}</span>`
			: [
				`<span class="ib-ch-pill"><strong>${this.esc(bandLabel)}</strong></span>`,
				`<span class="ib-ch-pill">${this.esc(_('Detected APs'))}: <strong>${aps.length}</strong></span>`,
				rec ? `<span class="ib-ch-pill is-rec">${this.esc(_('Recommended'))}: <strong>Ch ${rec.channel}</strong>${rec.quiet ? ' · ' + this.esc(_('Quiet')) : ''}</span>` : ''
			].join('');
		if (summary.innerHTML !== summaryHtml) summary.innerHTML = summaryHtml;

		const rect = host.getBoundingClientRect();
		const W = Math.max(320, Math.floor(rect.width));
		const H = Math.max(260, Math.floor(rect.height));
		const dpr = Math.min(window.devicePixelRatio || 1, 2);

		if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
			canvas.width = Math.round(W * dpr);
			canvas.height = Math.round(H * dpr);
		}

		const ctx = canvas.getContext('2d');
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		ctx.clearRect(0, 0, W, H);

		const padL = 64;
		const padR = 20;
		const padT = 26;
		const padB = 34;
		const plotW = W - padL - padR;
		const plotH = H - padT - padB;

		const minCh = channels[0] - (state.band === '2.4' ? 2 : 4);
		const maxCh = channels[channels.length - 1] + (state.band === '2.4' ? 2 : 4);
		const chToX = (ch) => padL + ((ch - minCh) / Math.max(1, maxCh - minCh)) * plotW;
		const xToCh = (x) => minCh + ((x - padL) / Math.max(1, plotW)) * (maxCh - minCh);
		const dbmToY = (dbm) => padT + ((-20 - Math.max(-100, Math.min(-24, dbm))) / 80) * plotH;

		// Soft backdrop
		ctx.fillStyle = '#fbfdff';
		ctx.fillRect(padL, padT, plotW, plotH);

		// Horizontal dBm grid
		const dbmTicks = [-30, -45, -60, -75, -90, -100];
		ctx.font = '500 11px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';
		ctx.textAlign = 'right';
		ctx.textBaseline = 'middle';
		dbmTicks.forEach((dbm) => {
			const y = Math.round(dbmToY(dbm)) + 0.5;
			ctx.beginPath();
			ctx.setLineDash(dbm === -100 ? [] : [3, 4]);
			ctx.strokeStyle = dbm === -100 ? '#d7e0ea' : '#e8eef5';
			ctx.lineWidth = 1;
			ctx.moveTo(padL, y);
			ctx.lineTo(padL + plotW, y);
			ctx.stroke();

			ctx.fillStyle = '#64748b';
			ctx.fillText(`${dbm} dBm`, padL - 8, y);
		});
		ctx.setLineDash([]);

		// Vertical channel grid & X-axis labels
		const nonOverlap24 = new Set([1, 6, 11]);
		ctx.textAlign = 'center';
		ctx.textBaseline = 'top';
		const minLabelGap = state.band === '2.4' ? 20 : 24;
		let lastLabelX = -999;

		channels.forEach((ch) => {
			const x = chToX(ch);
			const isHighlight = state.band === '2.4' && nonOverlap24.has(ch);

			ctx.beginPath();
			ctx.strokeStyle = isHighlight ? '#d6e6f7' : '#f1f5f9';
			ctx.lineWidth = isHighlight ? 1.2 : 1;
			ctx.moveTo(Math.round(x) + 0.5, padT);
			ctx.lineTo(Math.round(x) + 0.5, padT + plotH);
			ctx.stroke();

			if (x - lastLabelX >= minLabelGap || isHighlight) {
				lastLabelX = x;
				if (isHighlight) {
					ctx.fillStyle = '#eef5fc';
					ctx.beginPath();
					ctx.roundRect(x - 11, padT + plotH + 5, 22, 18, 4);
					ctx.fill();
					ctx.fillStyle = '#357abd';
					ctx.font = '700 11px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';
				} else {
					ctx.fillStyle = '#64748b';
					ctx.font = '500 11px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';
				}
				ctx.fillText(String(ch), x, padT + plotH + 8);
			}
		});

		// Draw spectrum domes (weakest first so strongest/highlighted render on top)
		const ordered = aps.slice().sort((a, b) => {
			if (state.highlightBssid) {
				if (a.id === state.highlightBssid) return 1;
				if (b.id === state.highlightBssid) return -1;
			}
			return a.signal - b.signal;
		});

		const baseY = dbmToY(-100);
		const placedLabels = [];

		ordered.forEach((ap) => {
			const isFocus = state.highlightBssid && ap.id === state.highlightBssid;
			const isDim = state.highlightBssid && !isFocus;

			const xL = chToX(ap.centerCh - ap.halfSpan);
			const xR = chToX(ap.centerCh + ap.halfSpan);
			const xC = chToX(ap.centerCh);
			const topY = dbmToY(ap.signal);
			const domeW = Math.max(12, xR - xL);
			const shoulder = domeW * 0.24;

			const grad = ctx.createLinearGradient(0, topY, 0, baseY);
			grad.addColorStop(0, hexToRgba(ap.color, isFocus ? 0.34 : (isDim ? 0.05 : 0.2)));
			grad.addColorStop(1, hexToRgba(ap.color, 0.02));

			ctx.save();
			ctx.beginPath();
			ctx.rect(padL, padT, plotW, plotH);
			ctx.clip();

			// Smooth raised-bell spectrum dome
			ctx.beginPath();
			ctx.moveTo(xL, baseY);
			ctx.bezierCurveTo(xL + shoulder * 0.5, baseY, xL + shoulder * 0.65, topY, xL + shoulder, topY);
			ctx.lineTo(xR - shoulder, topY);
			ctx.bezierCurveTo(xR - shoulder * 0.65, topY, xR - shoulder * 0.5, baseY, xR, baseY);
			ctx.closePath();

			ctx.fillStyle = grad;
			ctx.fill();

			ctx.strokeStyle = hexToRgba(ap.color, isDim ? 0.25 : 0.95);
			ctx.lineWidth = isFocus ? 2.8 : 1.9;
			ctx.stroke();
			ctx.restore();

			// Crisp SSID label pill near dome peak (smart collision avoidance)
			if (!isDim && xC >= padL && xC <= padL + plotW) {
				ctx.font = '600 11px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
				const label = ap.ssid.length > 18 ? ap.ssid.slice(0, 17) + '…' : ap.ssid;
				const lw = ctx.measureText(label).width + 12;
				const lx = Math.max(padL + 2, Math.min(padL + plotW - lw - 2, xC - lw / 2));
				const collides = (cy) => placedLabels.some((b) =>
					!(lx + lw + 4 < b.lx || lx > b.lx + b.w + 4) && Math.abs(cy - b.y) < 19
				);

				let ly = Math.max(padT + 3, topY - 21);
				let placed = !collides(ly);
				if (!placed) {
					// Try inside top of dome, then stepping down
					for (const tryY of [topY + 6, topY + 26, topY - 40]) {
						if (tryY >= padT + 2 && tryY <= baseY - 20 && !collides(tryY)) {
							ly = tryY;
							placed = true;
							break;
						}
					}
				}
				if (placed || isFocus) {
					placedLabels.push({ lx, y: ly, w: lw });
					ctx.save();
					ctx.fillStyle = isFocus ? ap.color : 'rgba(255, 255, 255, 0.94)';
					ctx.strokeStyle = hexToRgba(ap.color, 0.6);
					ctx.lineWidth = 1;
					ctx.beginPath();
					ctx.roundRect(lx, ly, lw, 17, 4);
					ctx.fill();
					ctx.stroke();

					ctx.fillStyle = isFocus ? '#ffffff' : '#1e293b';
					ctx.textAlign = 'center';
					ctx.textBaseline = 'middle';
					ctx.fillText(label, lx + lw / 2, ly + 8.5);
					ctx.restore();
				}
			}
		});

		// Interactive hover crosshair + overlapping APs tooltip
		if (state.hoverX != null && state.hoverX >= padL && state.hoverX <= padL + plotW) {
			const hx = state.hoverX;
			const chVal = xToCh(hx);
			// Snap display to nearest valid channel
			let nearestCh = channels[0];
			let bestDist = Infinity;
			channels.forEach((c) => {
				const d = Math.abs(c - chVal);
				if (d < bestDist) { bestDist = d; nearestCh = c; }
			});

			ctx.save();
			ctx.beginPath();
			ctx.setLineDash([3, 3]);
			ctx.strokeStyle = '#94a3b8';
			ctx.lineWidth = 1;
			ctx.moveTo(Math.round(hx) + 0.5, padT);
			ctx.lineTo(Math.round(hx) + 0.5, padT + plotH);
			ctx.stroke();
			ctx.restore();

			const hits = aps
				.filter((ap) => Math.abs(chVal - ap.centerCh) <= ap.halfSpan)
				.sort((a, b) => b.signal - a.signal);

			const body = hits.length
				? hits.slice(0, 8).map((ap) =>
					`<div class="ib-tt-row"><span class="ib-tt-dot" style="background:${ap.color}"></span><span class="ib-tt-name">${this.esc(ap.ssid)} <small>Ch${ap.channel} · ${ap.widthMhz}M</small></span><span class="ib-tt-val">${ap.signal} dBm</span></div>`
				).join('')
				: `<div class="ib-tt-empty">${this.esc(_('No overlapping APs'))}</div>`;

			tooltip.innerHTML = `<div class="ib-tt-head">Ch ${nearestCh} (${this.esc(bandLabel)})</div>${body}`;
			tooltip.classList.add('is-visible');
			const tw = tooltip.offsetWidth || 210;
			const leftPos = (hx + tw + 16 > W) ? Math.max(8, hx - tw - 12) : (hx + 12);
			tooltip.style.left = leftPos + 'px';
			tooltip.style.top = (padT + 8) + 'px';
		} else {
			tooltip.classList.remove('is-visible');
		}
	},

	esc(str) {
		return String(str == null ? '' : str)
			.replace(/&/g, '&amp;')
			.replace(/</g, '&lt;')
			.replace(/>/g, '&gt;')
			.replace(/"/g, '&quot;');
	}
});
