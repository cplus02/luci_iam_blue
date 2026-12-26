# Clean Blue — OpenWrt LuCI Theme (`luci-theme-cleanblue`)

A crisp, bright, high-legibility OpenWrt LuCI theme designed for everyday router administration, with full compatibility across all standard LuCI pages and ucode templates.

[1.0.0 Release Notes｜繁體中文・日本語・English](RELEASE-1.0.0.md)

## Screenshots

### Status Overview Dashboard
Equal 5-column live metric strip (`CPU`, `RAM`, `WAN`, `LAN`, `Wi-Fi`), conditional hardware-offload pills, and jitter-free `tabular-nums` updates.

![Status Overview Dashboard](docs/screenshots/overview.png)

### Wireless Tree & Jitter-Free Associated Stations
Collapsible `radio0` / `radio1` → SSID tree hierarchy with branch connectors, consolidated `⋯` row actions, and fixed-width single-line RX/TX rates that never shift on 5-second refreshes.

![Wireless Overview and Associated Stations](docs/screenshots/wireless.png)

### Interfaces & Consolidated Row Actions (`⋯`)
Pure-CSS custom vector icons for Ethernet, Switch, Bridge, and Wi-Fi devices, tidy `⋯` overflow menus separating destructive actions, and a restrained 4-role button palette.

![Network Interfaces with Action Menu](docs/screenshots/interfaces.png)

### Clean Form Alignment & Inline Help Tips (`?`)
Unified 32px form control alignment, side-by-side action groups, and hover/click `?` popovers that keep verbose descriptions out of the way until needed.

![System Properties with Help Tip Popover](docs/screenshots/system-tips.png)

### Login Screen
Focused blue-gradient login card with `OpenWRT` watermark and zero background script clutter.

![Login Screen](docs/screenshots/login.png)

## Features

- **Clean Blue Visual System**: Light canvas (`#f8f9fa`), crisp white cards (`#ffffff`), restrained 4-role button palette (Clean Blue primary, Neutral secondary, Amber caution, Red danger), fixed 64px top bar with hover + click dropdown navigation, and sticky page titles & tab strips.
- **Universal Overview Dashboard** (`05_cleanblue_overview.js`):
  - Gradient hero banner with hostname, OpenWrt release info, and conditional hardware-offload badges (`PPE HW Offload`, `WED HW Offload`, `HW Offload`, `SW Offload`, `NSS Wi-Fi` — only shown when actually active).
  - Equal-width 5-column live metric strip (`CPU`, `RAM`, `WAN`, `LAN`, `Wi-Fi`; auto-collapses to 4 columns on wired-only routers) with jitter-free `tabular-nums` polling, WAN protocol + live RX/TX throughput + total traffic, and Wi-Fi band client counts & channels.
- **Conditional Hardware Acceleration & Sensors Card** (`15_cleanblue_hardware.js`):
  - Automatically displays PPE/NSS offload flows, thermal sensors, and PWM fan telemetry when available on the device, and stays hidden on devices without extra telemetry.
- **Organized Management UX**:
  - **Collapsible Wireless Radio → SSID tree**: Expand/collapse SSIDs under each radio with visual tree connectors and SSID count badges (`sessionStorage`-persisted).
  - **Consolidated Row Actions (`⋯`)**: Rows with 3+ action buttons (`Wireless`, `Interfaces`, `Startup`, `Processes`, `Firewall`, etc.) keep the primary action visible and tuck secondary & destructive actions into a tidy overflow menu.
  - **Inline Help Tips (`?`)**: Compact hover/click popovers beside field labels replace verbose multi-line descriptions to keep forms scannable and aligned.
  - **Jitter-Free Associated Stations**: Fixed desktop column widths, single-line RX/TX rates, and `tabular-nums` prevent table jumping on 5-second status refreshes.
  - **Font Awesome Free Vector Icons**: Unified Font Awesome 6 Free Solid SVG icons for Ethernet, Switch, Bridge, Ports, VLAN, Tunnel, WireGuard, Wi-Fi, Signal Strength, and UI controls — bundled locally for 100% offline use without modifying OpenWrt's built-in `/www/luci-static/resources/icons/`.

## Requirements

- OpenWrt with **LuCI ucode templates** (`luci-base` / OpenWrt 23.05+, 24.10+, or snapshot/main).

## Quick Install (via SSH)

No `scp`/`sftp-server` required on the router — streams directly over SSH `tar`:

```bash
ROUTER_HOST=192.168.1.1 ./deploy.sh
```

With a custom SSH key or non-default router IP:

```bash
ROUTER_HOST=10.0.0.1 SSH_KEY=~/.ssh/id_ed25519 ./deploy.sh
```

Install without switching the active theme immediately:

```bash
ROUTER_HOST=192.168.1.1 ACTIVATE=0 ./deploy.sh
```

## Install from Release Tarball (on the router)

Download `luci-theme-cleanblue-1.0.0.tar.gz` and `SHA256SUMS` from [Releases](https://github.com/cplus02/luci_clean_blue/releases), verify the checksum, copy the tarball to the router, and run:

```sh
tar -xzf luci-theme-cleanblue-1.0.0.tar.gz -C /
uci set luci.themes.CleanBlue='/luci-static/cleanblue'
uci set luci.main.mediaurlbase='/luci-static/cleanblue'
uci commit luci
rm -f /tmp/luci-indexcache* /tmp/luci-modulecache/*
/etc/init.d/rpcd reload
/etc/init.d/uhttpd reload
```

## Build as an OpenWrt Package

Place this repository into `package/luci-theme-cleanblue` (or a custom feed) inside an OpenWrt buildroot, select `LuCI -> Themes -> luci-theme-cleanblue` in `make menuconfig`, and build:

```bash
make package/luci-theme-cleanblue/compile V=s
```

## Uninstall / Rollback to Bootstrap

From your workstation:

```bash
ROUTER_HOST=192.168.1.1 ./uninstall.sh
```

Or switch back directly on the router at any time:

```sh
uci set luci.main.mediaurlbase='/luci-static/bootstrap'
uci commit luci
/etc/init.d/uhttpd reload
```

## License

Theme code and templates are licensed under the [GNU Lesser General Public License v3.0 or later (LGPL-3.0-or-later)](LICENSE).

Bundled interface and UI icons are derived from **Font Awesome Free 6.7.2** ([CC BY 4.0](https://fontawesome.com/license/free)); see [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
