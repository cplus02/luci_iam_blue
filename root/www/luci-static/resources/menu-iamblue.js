'use strict';
'require baseclass';
'require ui';

// Reset every inline style the row overflow menu sets, so that visibility is
// decided purely by the .open class (menu-iamblue.css: .cb-more-menu is
// display:none and .cb-more-wrap.open > .cb-more-menu is display:block).
// Leaving an inline display:block behind keeps the menu on screen forever.
function cbResetMoreMenu(wrap) {
	if (!wrap)
		return;
	wrap.classList.remove('open');
	const trigger = wrap.querySelector('.cb-more-btn');
	if (trigger)
		trigger.setAttribute('aria-expanded', 'false');
	const menu = wrap.querySelector('.cb-more-menu');
	if (menu) {
		menu.style.display = '';
		menu.style.visibility = '';
		menu.style.top = '';
		menu.style.left = '';
	}
}

// Close every row overflow menu, including one whose class or inline styles
// were left in a stale state by an older render.
function cbCloseMoreMenus(root) {
	(root || document).querySelectorAll('.cb-more-wrap').forEach(cbResetMoreMenu);
}

return baseclass.extend({
	__init__() {
		ui.menu.load().then((tree) => {
			this.render(tree);
			this.bindInteractions();
		});
		const page = document.body.getAttribute('data-page') || '';
		if (page.startsWith('admin-status-realtime') || page === 'admin-status-channel_analysis') {
			L.require('iamblue-charts');
		}
	},

	render(tree) {
		let node = tree;
		let url = '';

		this.renderModeMenu(tree);

		if (L.env.dispatchpath.length >= 3) {
			for (let i = 0; i < 3 && node; i++) {
				node = node.children ? node.children[L.env.dispatchpath[i]] : null;
				url = url + (url ? '/' : '') + L.env.dispatchpath[i];
			}

			const hasTopTabs = !!(node && this.renderTabMenu(node, url).children && document.querySelector('#tabmenu ul.tabs'));
			this.syncPageHeader(node, hasTopTabs);
		}
	},

	syncPageHeader(pageNode, hasTopTabs) {
		const header = document.querySelector('#cb-page-header');
		const titleEl = header ? header.querySelector('.cb-page-title') : null;
		const pageTitle = (pageNode && pageNode.title) ? _(pageNode.title) : '';

		if (!header || !titleEl || !pageTitle)
			return;

		titleEl.textContent = pageTitle;

		if (hasTopTabs) {
			document.body.classList.add('cb-has-top-tabs');
			header.style.display = '';
		}

		let obs = null;
		const reconcile = () => {
			this.enhanceDescriptions();
			this.enhanceWirelessTree();
			this.enhanceInterfaces();
			this.enhanceRowActions();
			this.enhanceDragHandles();
			this.padTableHeaders();
			this.enhanceProcessesSearch();
			this.enhanceSyslog();
			const view = document.querySelector('#view');
			if (!view) return;
			// Wait until LuCI finishes replacing the initial loading spinner
			if (view.children.length === 1 && view.firstElementChild.classList.contains('spinning'))
				return;

			const viewH2 = document.querySelector('#maincontent > h2:not(.cb-page-title), #view h2');

			if (hasTopTabs) {
				header.style.display = '';
				if (viewH2) {
					const h2Text = viewH2.textContent.trim();
					if (h2Text.toLowerCase() === pageTitle.trim().toLowerCase()) {
						viewH2.classList.add('cb-dup-title');
					} else {
						viewH2.classList.remove('cb-dup-title');
					}
				}
			} else {
				// Page without #tabmenu: show unified header whenever the view lacks its own h2
				header.style.display = viewH2 ? 'none' : '';
			}

			// Flush mutations produced by our own enhancements so observer never self-triggers
			if (obs) obs.takeRecords();
		};

		reconcile();

		if (typeof MutationObserver !== 'undefined') {
			obs = new MutationObserver(reconcile);
			const view = document.querySelector('#view');
			const modalOverlay = document.querySelector('#modal_overlay');
			if (view) obs.observe(view, { childList: true, subtree: true });
			if (modalOverlay) obs.observe(modalOverlay, { childList: true, subtree: true });
			// Also watch body for late-created #modal_overlay
			if (!modalOverlay && document.body) {
				obs.observe(document.body, { childList: true });
			}
		}
	},

	enhanceDescriptions() {
		document.querySelectorAll('.cbi-value').forEach((row) => {
			if (row.dataset.cbTipInit === '1')
				return;

			const title = row.querySelector(':scope > label.cbi-value-title, :scope > .cbi-value-title');
			const field = row.querySelector(':scope > .cbi-value-field');
			const desc = field ? field.querySelector(':scope > .cbi-value-description') : null;

			if (!title || !desc)
				return;

			const text = (desc.textContent || '').trim();
			if (!text) {
				row.dataset.cbTipInit = '1';
				return;
			}

			row.dataset.cbTipInit = '1';
			row.classList.add('cb-has-tip');

			const tipWrap = document.createElement('span');
			tipWrap.className = 'cb-tip';

			const tipBtn = document.createElement('button');
			tipBtn.type = 'button';
			tipBtn.className = 'cb-tip-btn';
			tipBtn.setAttribute('aria-label', _('Help'));
			tipBtn.setAttribute('aria-expanded', 'false');
			tipBtn.innerHTML = '<svg viewBox="0 0 512 512" fill="currentColor" aria-hidden="true"><path d="M256 512A256 256 0 1 0 256 0a256 256 0 1 0 0 512zM169.8 165.3c7.9-22.3 29.1-37.3 52.8-37.3l58.3 0c34.9 0 63.1 28.3 63.1 63.1c0 22.6-12.1 43.5-31.7 54.8L280 264.4c-.2 13-10.9 23.6-24 23.6c-13.3 0-24-10.7-24-24l0-13.5c0-8.6 4.6-16.5 12.1-20.8l44.3-25.4c4.7-2.7 7.6-7.7 7.6-13.1c0-8.4-6.8-15.1-15.1-15.1l-58.3 0c-3.4 0-6.4 2.1-7.5 5.3l-.4 1.2c-4.4 12.5-18.2 19-30.6 14.6s-19-18.2-14.6-30.6l.4-1.2zM224 352a32 32 0 1 1 64 0 32 32 0 1 1 -64 0z"/></svg>';

			const popover = document.createElement('div');
			popover.className = 'cb-tip-popover';
			popover.setAttribute('role', 'tooltip');
			while (desc.firstChild) {
				popover.appendChild(desc.firstChild);
			}
			desc.remove();

			tipBtn.addEventListener('click', (ev) => {
				ev.preventDefault();
				ev.stopPropagation();
				const wasOpen = tipWrap.classList.contains('open');
				document.querySelectorAll('.cb-tip.open').forEach((el) => {
					el.classList.remove('open');
					const b = el.querySelector('.cb-tip-btn');
					if (b) b.setAttribute('aria-expanded', 'false');
				});
				if (!wasOpen) {
					tipWrap.classList.add('open');
					tipBtn.setAttribute('aria-expanded', 'true');
				}
			});

			tipWrap.appendChild(tipBtn);
			tipWrap.appendChild(popover);
			title.appendChild(tipWrap);
		});
	},

	enhanceWirelessTree() {
		if (document.body.getAttribute('data-page') !== 'admin-network-wireless')
			return;

		const table = document.querySelector('#cbi-wireless-wifi-device .table, #cbi-wireless .table, #view .cbi-section .table');
		if (!table)
			return;

		const rows = Array.from(table.querySelectorAll(':scope > .tr.cbi-section-table-row, :scope > tbody > .tr.cbi-section-table-row'));
		if (!rows.length)
			return;

		let collapsedMap = {};
		try {
			collapsedMap = JSON.parse(sessionStorage.getItem('cb.wifiCollapsed') || '{}');
		} catch (e) {}

		const saveCollapsed = () => {
			try {
				sessionStorage.setItem('cb.wifiCollapsed', JSON.stringify(collapsedMap));
			} catch (e) {}
		};

		let currentRadioId = null;
		let radioIndex = 0;
		const childrenByRadio = {};
		const radioRowById = {};

		rows.forEach((row) => {
			const sid = row.getAttribute('data-sid') || '';
			const isRadio = !!row.querySelector('.cbi-button-add, img[src*="/icons/wifi.svg"], img[src*="/icons/wifi_disabled.svg"]') ||
				/^radio\d+$/i.test(sid);

			if (isRadio) {
				currentRadioId = sid || ('radio_' + (radioIndex++));
				childrenByRadio[currentRadioId] = [];
				radioRowById[currentRadioId] = row;
				row.classList.add('cb-wifi-radio');
				row.classList.remove('cb-wifi-iface', 'cb-wifi-iface-last');
				row.dataset.cbRadioGroup = currentRadioId;
			} else if (currentRadioId) {
				row.classList.add('cb-wifi-iface');
				row.classList.remove('cb-wifi-radio', 'cb-wifi-iface-last');
				row.dataset.cbRadioParent = currentRadioId;
				childrenByRadio[currentRadioId].push(row);
			}
		});

		Object.keys(childrenByRadio).forEach((radioId) => {
			const radioRow = radioRowById[radioId];
			const kids = childrenByRadio[radioId] || [];
			if (!radioRow) return;

			if (kids.length) {
				kids[kids.length - 1].classList.add('cb-wifi-iface-last');
			}

			const applyState = (collapsed) => {
				radioRow.classList.toggle('cb-collapsed', collapsed);
				const btn = radioRow.querySelector('.cb-wifi-toggle');
				if (btn) btn.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
				kids.forEach((k) => {
					k.style.display = collapsed ? 'none' : '';
				});
			};

			const firstTd = radioRow.querySelector(':scope > .td, :scope > td');
			if (firstTd && !firstTd.querySelector('.cb-wifi-toggle')) {
				const host = firstTd.querySelector(':scope > div') || firstTd;
				host.classList.add('cb-wifi-radio-head');

				const toggleBtn = document.createElement('button');
				toggleBtn.type = 'button';
				toggleBtn.className = 'cb-wifi-toggle';
				toggleBtn.setAttribute('aria-label', _('Toggle SSIDs'));
				toggleBtn.innerHTML = '<svg viewBox="0 0 512 512" fill="currentColor" aria-hidden="true"><path d="M233.4 406.6c12.5 12.5 32.8 12.5 45.3 0l192-192c12.5-12.5 12.5-32.8 0-45.3s-32.8-12.5-45.3 0L256 338.7 86.6 169.4c-12.5-12.5-32.8-12.5-45.3 0s-12.5 32.8 0 45.3l192 192z"/></svg>';

				toggleBtn.addEventListener('click', (ev) => {
					ev.preventDefault();
					ev.stopPropagation();
					const next = !collapsedMap[radioId];
					collapsedMap[radioId] = next;
					saveCollapsed();
					applyState(next);
				});

				const countPill = document.createElement('span');
				countPill.className = 'cb-wifi-count';
				countPill.textContent = kids.length + ' SSID';

				host.insertBefore(toggleBtn, host.firstChild);
				host.appendChild(countPill);
			} else if (firstTd) {
				const countPill = firstTd.querySelector('.cb-wifi-count');
				const label = kids.length + ' SSID';
				if (countPill && countPill.textContent !== label) countPill.textContent = label;
			}

			applyState(!!collapsedMap[radioId]);
		});
	},

	enhanceInterfaces() {
		if (document.body.getAttribute('data-page') !== 'admin-network-network')
			return;

		const norm = (s) => (s || '').replace(/[:：\s]+$/g, '').trim().toLowerCase();
		const isKey = (label, enKey) => {
			const n = norm(label);
			return n === norm(enKey) || n === norm(_(enKey));
		};

		document.querySelectorAll('#cbi-network-interface [id$="-ifc-description"]').forEach((box) => {
			// Skip if already formatted or mid-action (e.g. shutting down / empty)
			if (box.querySelector(':scope > .ib-ifc-card') || box.hasAttribute('disconnect'))
				return;

			const strongs = Array.from(box.querySelectorAll('strong'));
			if (!strongs.length)
				return;

			// Preserve any interactive links (e.g. "Interface has N pending changes")
			const extraLinks = Array.from(box.querySelectorAll('a')).map((a) => a.cloneNode(true));

			const data = {
				protocol: '',
				carrier: '',
				uptime: '',
				mac: '',
				rx: '',
				tx: '',
				ipv4: [],
				ipv6: [],
				ipv6pd: [],
				info: [],
				errors: [],
				other: []
			};

			// Parse LuCI L.itemlist output: <strong>Label:</strong> text/nodes
			strongs.forEach((st) => {
				const label = (st.textContent || '').trim();
				let val = '';
				let node = st.nextSibling;
				while (node && node.tagName !== 'STRONG' && node.tagName !== 'BR') {
					if (node.nodeType === 3) {
						val += node.nodeValue;
					} else if (node.nodeType === 1 && !node.querySelector('strong')) {
						val += node.textContent;
					} else {
						break;
					}
					node = node.nextSibling;
				}
				val = val.replace(/\s+/g, ' ').trim();
				if (!val) return;

				if (isKey(label, 'Protocol')) data.protocol = val;
				else if (isKey(label, 'Carrier')) data.carrier = val;
				else if (isKey(label, 'Uptime')) data.uptime = val;
				else if (isKey(label, 'MAC')) data.mac = val;
				else if (isKey(label, 'RX')) data.rx = val;
				else if (isKey(label, 'TX')) data.tx = val;
				else if (isKey(label, 'IPv4')) data.ipv4.push(val);
				else if (isKey(label, 'IPv6')) data.ipv6.push(val);
				else if (isKey(label, 'IPv6-PD')) data.ipv6pd.push(val);
				else if (isKey(label, 'Information')) data.info.push(val);
				else if (isKey(label, 'Error')) data.errors.push(val);
				else data.other.push([label.replace(/[:：]\s*$/, ''), val]);
			});

			const splitTraffic = (raw) => {
				if (!raw) return { main: '—', sub: '' };
				const m = raw.match(/^(.+?)\s*(\(.+\))$/);
				return m ? { main: m[1].trim(), sub: m[2].trim() } : { main: raw, sub: '' };
			};

			const card = document.createElement('div');
			card.className = 'ib-ifc-card';

			// 1. Top row: Primary IP addresses + Protocol & State pills
			const top = document.createElement('div');
			top.className = 'ib-ifc-top';

			const addrWrap = document.createElement('div');
			addrWrap.className = 'ib-ifc-addrs';
			if (data.ipv4.length || data.ipv6.length || data.ipv6pd.length) {
				data.ipv4.forEach((ip) => {
					const el = document.createElement('span');
					el.className = 'ib-ifc-ip is-v4';
					el.textContent = ip;
					addrWrap.appendChild(el);
				});
				data.ipv6.forEach((ip) => {
					const el = document.createElement('span');
					el.className = 'ib-ifc-ip is-v6';
					el.textContent = ip;
					addrWrap.appendChild(el);
				});
				data.ipv6pd.forEach((pd) => {
					const el = document.createElement('span');
					el.className = 'ib-ifc-ip is-v6';
					el.textContent = 'PD ' + pd;
					addrWrap.appendChild(el);
				});
			} else if (data.info.length) {
				const el = document.createElement('span');
				el.className = 'ib-ifc-muted-state';
				el.textContent = data.info[0];
				addrWrap.appendChild(el);
				data.info.shift();
			} else {
				const el = document.createElement('span');
				el.className = 'ib-ifc-muted-state';
				el.textContent = '—';
				addrWrap.appendChild(el);
			}
			top.appendChild(addrWrap);

			const pills = document.createElement('div');
			pills.className = 'ib-ifc-pills';
			if (data.protocol) {
				const p = document.createElement('span');
				p.className = 'ib-ifc-pill';
				p.textContent = data.protocol;
				pills.appendChild(p);
			}
			if (data.carrier) {
				const isUp = norm(data.carrier) === norm('Present') || norm(data.carrier) === norm(_('Present'));
				const p = document.createElement('span');
				p.className = 'ib-ifc-pill ' + (isUp ? 'is-up' : 'is-down');
				p.innerHTML = `<span class="ib-ifc-dot"></span><span></span>`;
				p.querySelector('span:last-child').textContent = _('Carrier') + ': ' + data.carrier;
				pills.appendChild(p);
			}
			data.info.forEach((msg) => {
				const p = document.createElement('span');
				p.className = 'ib-ifc-pill is-warn';
				p.textContent = msg;
				pills.appendChild(p);
			});
			data.errors.forEach((err) => {
				const p = document.createElement('span');
				p.className = 'ib-ifc-pill is-err';
				p.textContent = err;
				pills.appendChild(p);
			});
			top.appendChild(pills);
			card.appendChild(top);

			// 2. Bottom structured 4-column aligned metric strip
			const grid = document.createElement('div');
			grid.className = 'ib-ifc-grid';
			const rx = splitTraffic(data.rx);
			const tx = splitTraffic(data.tx);

			const makeCell = (lbl, mainVal, subVal) => {
				const cell = document.createElement('div');
				cell.className = 'ib-ifc-cell';
				const l = document.createElement('span');
				l.className = 'ib-ifc-label';
				l.textContent = lbl;
				const v = document.createElement('span');
				v.className = 'ib-ifc-val';
				v.textContent = mainVal || '—';
				if (subVal) {
					const s = document.createElement('small');
					s.className = 'ib-ifc-sub';
					s.textContent = ' ' + subVal;
					v.appendChild(s);
				}
				cell.appendChild(l);
				cell.appendChild(v);
				return cell;
			};

			grid.appendChild(makeCell(_('Uptime'), data.uptime || '—', ''));
			grid.appendChild(makeCell(_('MAC'), data.mac || '—', ''));
			grid.appendChild(makeCell(_('RX'), rx.main, rx.sub));
			grid.appendChild(makeCell(_('TX'), tx.main, tx.sub));
			card.appendChild(grid);

			if (extraLinks.length) {
				const foot = document.createElement('div');
				foot.className = 'ib-ifc-foot';
				extraLinks.forEach((a) => foot.appendChild(a));
				card.appendChild(foot);
			}

			box.textContent = '';
			box.appendChild(card);
		});
	},

	enhanceRowActions() {
		const norm = (s) => (s || '').trim().toLowerCase();
		const matchLabels = (btn, keys) => {
			const txt = norm(btn.textContent || btn.value);
			return keys.some((k) => txt === norm(k) || txt === norm(_(k)));
		};

		const isDestructive = (btn) => {
			const cls = btn.className || '';
			return /\b(cbi-button-remove|cbi-button-negative|remove|down)\b/.test(cls) ||
				matchLabels(btn, ['Delete', 'Remove', 'Stop', 'Kill', 'Terminate', 'Disable']);
		};

		const isDragOrOrder = (btn) => {
			const cls = btn.className || '';
			return /\b(drag-handle|cbi-button-up|cbi-button-down)\b/.test(cls);
		};

		const pickPrimary = (btns) => {
			// 1. Edit / Configure (CSS class or localized label)
			let p = btns.find((b) => /\bcbi-button-edit\b/.test(b.className) || matchLabels(b, ['Edit', 'Configure']));
			if (p) return p;
			// 2. Add (Wireless radio rows)
			p = btns.find((b) => /\bcbi-button-add\b/.test(b.className) || matchLabels(b, ['Add']));
			if (p) return p;
			// 3. Enabled / Disabled status toggle (System Startup)
			p = btns.find((b) => matchLabels(b, ['Enabled', 'Disabled']));
			if (p) return p;
			// 4. Processes (Hang Up / Terminate / Kill): fold all into menu
			if (btns.every((b) => matchLabels(b, ['Hang Up', 'Terminate', 'Kill'])))
				return null;
			// 5. Fallback: first non-destructive button
			return btns.find((b) => !isDestructive(b)) || null;
		};

		document.querySelectorAll('.td.cbi-section-actions').forEach((cell) => {
			if (cell.dataset.cbActionsInit === '1')
				return;

			// Find the inner button container (LuCI wraps buttons in a single <div> or places them directly)
			const container = (cell.children.length === 1 && cell.firstElementChild.tagName === 'DIV' && !cell.firstElementChild.classList.contains('cbi-dropdown'))
				? cell.firstElementChild
				: cell;

			const directBtns = Array.from(container.children).filter((el) =>
				el.tagName === 'BUTTON' || (el.tagName === 'INPUT' && el.type === 'button')
			);

			// Only consolidate when 3+ action buttons clutter the row
			const actionBtns = directBtns.filter((b) => !isDragOrOrder(b));
			if (actionBtns.length < 3)
				return;

			cell.dataset.cbActionsInit = '1';

			const primary = pickPrimary(actionBtns);
			const overflowBtns = actionBtns.filter((b) => b !== primary);
			if (!overflowBtns.length)
				return;

			const wrap = document.createElement('div');
			wrap.className = 'cb-more-wrap';

			const trigger = document.createElement('button');
			trigger.type = 'button';
			trigger.className = 'cb-more-btn';
			trigger.setAttribute('aria-label', _('More actions'));
			trigger.setAttribute('aria-haspopup', 'true');
			trigger.setAttribute('aria-expanded', 'false');
			trigger.innerHTML = '<svg viewBox="0 0 448 512" fill="currentColor" aria-hidden="true"><path d="M8 256a56 56 0 1 1 112 0A56 56 0 1 1 8 256zm160 0a56 56 0 1 1 112 0 56 56 0 1 1 -112 0zm216-56a56 56 0 1 1 0 112 56 56 0 1 1 0-112z"/></svg>';

			const menu = document.createElement('div');
			menu.className = 'cb-more-menu';

			const safeItems = overflowBtns.filter((b) => !isDestructive(b));
			const dangerItems = overflowBtns.filter((b) => isDestructive(b));

			const appendItem = (btn, danger) => {
				btn.classList.add('cb-more-item');
				if (danger) btn.classList.add('cb-more-item-danger');
				btn.addEventListener('click', () => {
					cbResetMoreMenu(wrap);
				});
				menu.appendChild(btn);
			};

			safeItems.forEach((b) => appendItem(b, false));
			if (safeItems.length && dangerItems.length) {
				const div = document.createElement('div');
				div.className = 'cb-more-divider';
				menu.appendChild(div);
			}
			dangerItems.forEach((b) => appendItem(b, true));

			trigger.addEventListener('click', (ev) => {
				ev.preventDefault();
				ev.stopPropagation();
				const wasOpen = wrap.classList.contains('open');
				cbCloseMoreMenus();
				if (!wasOpen) {
					wrap.classList.add('open');
					trigger.setAttribute('aria-expanded', 'true');
					const rect = trigger.getBoundingClientRect();
					// Measure while the popover is laid out, then hand the
					// actual visibility back to the .open class.
					menu.style.visibility = 'hidden';
					menu.style.display = 'block';
					const mh = menu.offsetHeight;
					const mw = menu.offsetWidth;
					const spaceBelow = window.innerHeight - rect.bottom - 56;
					const top = (spaceBelow < mh + 8 && rect.top > mh + 72)
						? (rect.top - mh - 4)
						: (rect.bottom + 4);
					const left = Math.max(8, Math.min(window.innerWidth - mw - 8, rect.right - mw));
					menu.style.top = top + 'px';
					menu.style.left = left + 'px';
					menu.style.display = '';
					menu.style.visibility = '';
				}
			});

			wrap.appendChild(trigger);
			wrap.appendChild(menu);
			container.appendChild(wrap);
		});
	},

	enhanceDragHandles() {
		// All sortable GridSections site-wide: move the drag handle to the row front.
		document.querySelectorAll('#view .cbi-section-table-row').forEach((row) => {
			if (row.dataset.cbDragInit === '1')
				return;

			try {
				const handle = row.querySelector('.drag-handle');

				if (!handle)
					return;

				const firstCell = row.querySelector(':scope > .td');

				if (!firstCell)
					return;

				row.dataset.cbDragInit = '1';

				const cell = document.createElement(firstCell.tagName);
				cell.className = 'td fw-drag-cell';
				cell.appendChild(handle);
				row.insertBefore(cell, firstCell);

				const table = row.closest('table') || row.closest('.table');

				if (table && table.dataset.cbDragHeadInit !== '1') {
					const titles = table.querySelector(':scope > .tr.table-titles, :scope > tbody > .tr.table-titles, :scope > .tr.cbi-section-table-titles, :scope > tbody > .tr.cbi-section-table-titles');

					if (titles && titles.firstElementChild) {
						const headCell = document.createElement(titles.firstElementChild.tagName);
						headCell.className = titles.firstElementChild.className;
						headCell.textContent = _('Move');
						const ref = titles.firstElementChild;
						table.dataset.cbDragHeadInit = '1';
						titles.insertBefore(headCell, ref);
					}
				}
			} catch (e) {
				/* Headless enhancement only: never break the native form. */
			}
		});
	},

	padTableHeaders() {
		document.querySelectorAll('.table').forEach((table) => {
			const headerRow = table.querySelector(':scope > .tr.table-titles, :scope > .tr.cbi-section-table-titles, :scope > thead > .tr, :scope > tbody > .tr.table-titles, :scope > tbody > .tr.cbi-section-table-titles');
			if (!headerRow) return;
			const dataRows = Array.from(table.querySelectorAll(':scope > .tr:not(.table-titles):not(.cbi-section-table-titles):not(.cbi-section-table-descr):not(.placeholder), :scope > tbody > .tr:not(.table-titles):not(.cbi-section-table-titles):not(.cbi-section-table-descr):not(.placeholder)'));
			if (!dataRows.length) return;
			const maxCols = Math.max(...dataRows.map((r) => r.children.length));
			const curCols = headerRow.children.length;
			if (curCols > 0 && curCols < maxCols) {
				const tag = headerRow.firstElementChild.tagName === 'TH' ? 'th' : 'div';
				for (let i = curCols; i < maxCols; i++) {
					const th = document.createElement(tag);
					th.className = 'th cbi-section-actions';
					headerRow.appendChild(th);
				}
			}
		});
	},

	enhanceProcessesSearch() {
		const page = document.body.getAttribute('data-page') || '';

		if (page && page !== 'admin-status-processes')
			return;

		const table = this.findProcessesTable();

		if (!table || !table.parentNode)
			return;

		let bar = document.querySelector('#view .cb-proc-search');

		if (!bar) {
			bar = document.createElement('div');
			bar.className = 'cb-proc-search';

			const input = document.createElement('input');
			input.type = 'search';
			input.className = 'cb-proc-search-input';
			input.placeholder = _('Search');
			input.setAttribute('aria-label', _('Search'));
			input.value = this._cbProcQuery || '';
			input.addEventListener('input', () => {
				this._cbProcQuery = input.value;
				this.applyProcessesFilter();
			});
			input.addEventListener('keydown', (ev) => {
				if (ev.key === 'Escape' && input.value) {
					input.value = '';
					this._cbProcQuery = '';
					this.applyProcessesFilter();
				}
			});

			const clearBtn = document.createElement('button');
			clearBtn.type = 'button';
			clearBtn.className = 'cbi-button cb-proc-search-clear';
			clearBtn.textContent = '\u00d7';
			clearBtn.title = _('Clear');
			clearBtn.setAttribute('aria-label', _('Clear'));
			clearBtn.addEventListener('click', () => {
				input.value = '';
				this._cbProcQuery = '';
				this.applyProcessesFilter();
				input.focus();
			});

			const count = document.createElement('span');
			count.className = 'cb-proc-search-count';

			bar.appendChild(input);
			bar.appendChild(clearBtn);
			bar.appendChild(count);
			table.parentNode.insertBefore(bar, table);
		}

		this.applyProcessesFilter();
	},

	findProcessesTable() {
		const tables = document.querySelectorAll('#view .table');

		for (const table of tables) {
			const head = table.querySelector(':scope > .tr.table-titles, :scope > .tr.cbi-section-table-titles, :scope > thead > .tr');

			if (head && (head.textContent || '').trim().startsWith('PID'))
				return table;
		}

		return null;
	},

	applyProcessesFilter() {
		const table = this.findProcessesTable();

		if (!table)
			return;

		let rows = Array.from(table.querySelectorAll(':scope > .tr.cbi-section-table-row'));

		if (!rows.length)
			rows = Array.from(table.querySelectorAll('.tr')).filter((r) => !r.classList.contains('table-titles') && !r.classList.contains('cbi-section-table-titles'));

		const tokens = (this._cbProcQuery || '').toLowerCase().split(/\s+/).filter(Boolean);
		let visible = 0;

		rows.forEach((row) => {
			const haystack = Array.from(row.children)
				.filter((cell) => !cell.classList.contains('cbi-section-actions'))
				.map((cell) => cell.textContent || '')
				.join(' ')
				.toLowerCase();
			const match = tokens.every((t) => haystack.includes(t));

			if (match)
				visible++;

			const disp = match ? '' : 'none';

			if (row.style.display !== disp)
				row.style.display = disp;
		});

		const bar = document.querySelector('#view .cb-proc-search');

		if (!bar)
			return;

		const count = bar.querySelector('.cb-proc-search-count');

		if (count) {
			const text = visible + ' / ' + rows.length;

			if (count.textContent !== text)
				count.textContent = text;
		}

		const clearBtn = bar.querySelector('.cb-proc-search-clear');

		if (clearBtn)
			clearBtn.style.display = tokens.length ? '' : 'none';
	},

	enhanceSyslog() {
		const wrap = document.querySelector('#content_syslog');
		const ta = document.querySelector('#syslog');
		if (!wrap || !ta)
			return;

		const sizeLogBox = () => {
			if (!ta.isConnected) return;
			const rect = ta.getBoundingClientRect();
			const card = ta.closest('.cbi-section, #content_syslog');
			const cardPadBottom = card ? (parseFloat(getComputedStyle(card).paddingBottom) || 0) : 0;
			const footer = document.querySelector('footer.cb-footer');
			const footerH = footer ? footer.getBoundingClientRect().height : 50;
			const avail = Math.max(220, Math.floor(window.innerHeight - rect.top - footerH - cardPadBottom - 18));
			const nextH = avail + 'px';
			if (ta.style.height !== nextH) {
				ta.style.height = nextH;
			}
		};

		if (wrap.dataset.cbSyslogInit !== '1') {
			wrap.dataset.cbSyslogInit = '1';
			document.body.classList.add('cb-log-view');

			const downBtn = wrap.querySelector('#scrollDownButton');
			const upBtn = wrap.querySelector('#scrollUpButton');
			const downParent = downBtn ? downBtn.parentElement : null;
			const upParent = upBtn ? upBtn.parentElement : null;

			// Collect all existing filter rows before the textarea into a compact toolbar
			const filterRows = Array.from(wrap.children).filter((el) =>
				el.tagName === 'DIV' &&
				!el.classList.contains('cbi-section-descr') &&
				el !== downParent &&
				el !== upParent
			);

			const toolbar = document.createElement('div');
			toolbar.className = 'cb-syslog-toolbar';

			const filters = document.createElement('div');
			filters.className = 'cb-syslog-filters';
			filterRows.forEach((row) => {
				row.classList.add('cb-syslog-filter-group');
				filters.appendChild(row);
			});
			toolbar.appendChild(filters);

			if (downBtn || upBtn) {
				const actions = document.createElement('div');
				actions.className = 'cb-syslog-actions';

				const wireScroll = (btn, toBottom, iconPath) => {
					if (!btn) return;
					const label = (btn.textContent || '').trim();
					btn.innerHTML = `<svg viewBox="0 0 384 512" fill="currentColor" aria-hidden="true"><path d="${iconPath}"/></svg><span></span>`;
					btn.querySelector('span').textContent = label;
					btn.addEventListener('click', (ev) => {
						ev.preventDefault();
						ev.stopPropagation();
						ev.stopImmediatePropagation();
						ta.scrollTop = toBottom ? ta.scrollHeight : 0;
					}, true);
				};

				// Font Awesome 6.7.2 Solid arrow-up / arrow-down
				const faUp = 'M214.6 41.4c-12.5-12.5-32.8-12.5-45.3 0l-160 160c-12.5 12.5-12.5 32.8 0 45.3s32.8 12.5 45.3 0L160 141.2 160 448c0 17.7 14.3 32 32 32s32-14.3 32-32l0-306.7L329.4 246.6c12.5 12.5 32.8 12.5 45.3 0s12.5-32.8 0-45.3l-160-160z';
				const faDown = 'M169.4 470.6c12.5 12.5 32.8 12.5 45.3 0l160-160c12.5-12.5 12.5-32.8 0-45.3s-32.8-12.5-45.3 0L224 370.8 224 64c0-17.7-14.3-32-32-32s-32 14.3-32 32l0 306.7L54.6 265.4c-12.5-12.5-32.8-12.5-45.3 0s-12.5 32.8 0 45.3l160 160z';

				if (upBtn) {
					wireScroll(upBtn, false, faUp);
					actions.appendChild(upBtn);
				}
				if (downBtn) {
					wireScroll(downBtn, true, faDown);
					actions.appendChild(downBtn);
				}
				toolbar.appendChild(actions);

				if (downParent && downParent !== wrap && !downParent.children.length) downParent.remove();
				if (upParent && upParent !== wrap && !upParent.children.length) upParent.remove();
			}

			ta.parentNode.insertBefore(toolbar, ta);
			window.addEventListener('resize', sizeLogBox, { passive: true });
		}

		sizeLogBox();
		requestAnimationFrame(sizeLogBox);
	},

	renderTabMenu(tree, url, level) {
		const container = document.querySelector('#tabmenu');
		if (!container)
			return E([]);

		const ul = E('ul', { 'class': 'tabs' });
		const children = ui.menu.getChildren(tree);
		let activeNode = null;

		children.forEach((child) => {
			const isActive = (L.env.dispatchpath[3 + (level || 0)] == child.name);
			const activeClass = isActive ? ' active' : '';
			const className = 'tabmenu-item-%s%s'.format(child.name, activeClass);

			ul.appendChild(E('li', { 'class': className }, [
				E('a', { 'href': L.url(url, child.name) }, [ _(child.title) ])
			]));

			if (isActive)
				activeNode = child;
		});

		if (ul.children.length == 0)
			return E([]);

		container.appendChild(ul);
		container.style.display = '';

		if (activeNode)
			this.renderTabMenu(activeNode, url + '/' + activeNode.name, (level || 0) + 1);

		return ul;
	},

	renderMainMenu(tree, url, level) {
		const ul = level ? E('ul', { 'class': 'dropdown-menu' }) : document.querySelector('#topmenu');
		if (!ul)
			return E([]);

		const children = ui.menu.getChildren(tree);
		if (children.length == 0 || level > 1)
			return E([]);

		const currentCat = L.env.dispatchpath[1];
		const currentPage = L.env.dispatchpath[2];

		children.forEach((child) => {
			const submenu = this.renderMainMenu(child, url + '/' + child.name, (level || 0) + 1);
			const hasSub = !level && !!submenu.firstElementChild;
			const isTopActive = !level && (currentCat === child.name);
			const isSubActive = level === 1 && (currentCat === url.split('/').pop()) && (currentPage === child.name);

			const classes = [];
			if (hasSub) classes.push('dropdown');
			if (isTopActive || isSubActive) classes.push('active');

			const linkClass = hasSub ? 'menu' : (isSubActive ? 'is-current' : '');
			const linkUrl = hasSub ? '#' : L.url(url, child.name);

			const li = E('li', { 'class': classes.join(' ') }, [
				E('a', {
					'class': linkClass,
					'href': linkUrl,
					'aria-haspopup': hasSub ? 'true' : null,
					'aria-expanded': hasSub ? 'false' : null
				}, [ _(child.title) ]),
				submenu
			]);

			ul.appendChild(li);
		});

		ul.style.display = '';
		return ul;
	},

	renderModeMenu(tree) {
		const ul = document.querySelector('#modemenu');
		const children = ui.menu.getChildren(tree);

		children.forEach((child, index) => {
			const isActive = L.env.requestpath.length
				? child.name === L.env.requestpath[0]
				: index === 0;

			if (ul) {
				ul.appendChild(E('li', { 'class': isActive ? 'active' : '' }, [
					E('a', { 'href': L.url(child.name) }, [ _(child.title) ])
				]));
			}

			if (isActive)
				this.renderMainMenu(child, child.name);
		});

		if (ul && ul.children.length > 1)
			ul.style.display = '';
	},

	bindInteractions() {
		const topmenu = document.querySelector('#topmenu');
		const toggleBtn = document.querySelector('#cbNavToggle');

		if (toggleBtn && topmenu) {
			toggleBtn.addEventListener('click', (ev) => {
				ev.stopPropagation();
				const open = topmenu.classList.toggle('is-open');
				toggleBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
			});
		}

		if (topmenu) {
			topmenu.querySelectorAll('li.dropdown').forEach((li) => {
				li.addEventListener('mouseenter', () => {
					topmenu.querySelectorAll('li.dropdown.open').forEach((other) => {
						if (other !== li) {
							other.classList.remove('open');
							const a = other.querySelector(':scope > a.menu');
							if (a) a.setAttribute('aria-expanded', 'false');
						}
					});
				});
			});

			topmenu.querySelectorAll('li.dropdown > a.menu').forEach((anchor) => {
				anchor.addEventListener('click', (ev) => {
					ev.preventDefault();
					ev.stopPropagation();
					const li = anchor.parentNode;
					const wasOpen = li.classList.contains('open');
					topmenu.querySelectorAll('li.dropdown.open').forEach((other) => {
						other.classList.remove('open');
						const a = other.querySelector(':scope > a.menu');
						if (a) a.setAttribute('aria-expanded', 'false');
					});
					if (!wasOpen) {
						li.classList.add('open');
						anchor.setAttribute('aria-expanded', 'true');
					}
				});
			});
		}

		const closePopovers = () => {
			document.querySelectorAll('.cb-tip.open').forEach((el) => {
				el.classList.remove('open');
				const b = el.querySelector('.cb-tip-btn');
				if (b) b.setAttribute('aria-expanded', 'false');
			});
			cbCloseMoreMenus();
		};

		window.addEventListener('scroll', () => {
			cbCloseMoreMenus();
		}, { passive: true });

		document.addEventListener('click', (ev) => {
			if (!ev.target.closest('.cb-tip') && !ev.target.closest('.cb-more-wrap')) {
				closePopovers();
			}
			if (topmenu && !ev.target.closest('#topmenu') && !ev.target.closest('#cbNavToggle')) {
				topmenu.classList.remove('is-open');
				if (toggleBtn) toggleBtn.setAttribute('aria-expanded', 'false');
				topmenu.querySelectorAll('li.dropdown.open').forEach((el) => {
					el.classList.remove('open');
					const a = el.querySelector(':scope > a.menu');
					if (a) a.setAttribute('aria-expanded', 'false');
				});
			}
		});

		document.addEventListener('keydown', (ev) => {
			if (ev.key === 'Escape') {
				closePopovers();
				if (topmenu) {
					topmenu.classList.remove('is-open');
					if (toggleBtn) toggleBtn.setAttribute('aria-expanded', 'false');
					topmenu.querySelectorAll('li.dropdown.open').forEach((el) => el.classList.remove('open'));
				}
			}
		});
	}
});
