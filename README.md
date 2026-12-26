# Clean Blue — OpenWrt LuCI Theme (`luci-theme-cleanblue`)

A crisp, bright, high-legibility OpenWrt LuCI theme designed for everyday router administration, with full compatibility across all standard LuCI pages and ucode templates.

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
  - **Pure-CSS Vector Icons**: Crisp custom SVG icons for Ethernet, Switch, Bridge, Ports, Wi-Fi, and Signal Strength without modifying OpenWrt's built-in `/www/luci-static/resources/icons/`.

## Requirements

- OpenWrt with **LuCI ucode templates** (`luci-base` / OpenWrt 23.05+, 24.10+, or snapshot/main).

## Quick Install (via SSH)

No `scp`/`sftp-server` required on the router — streams directly over SSH `tar`:

```bash
ROUTER_HOST=192.168.1.1 ./deploy.sh
```

With a custom SSH key or non-default router IP:

```bash
ROUTER_HOST=192.168.8.1 SSH_KEY=~/.ssh/id_ed25519 ./deploy.sh
```

Install without switching the active theme immediately:

```bash
ROUTER_HOST=192.168.1.1 ACTIVATE=0 ./deploy.sh
```

## Install from Release Tarball (on the router)

Download `luci-theme-cleanblue-1.0.0.tar.gz` from [Releases](https://github.com/cplus02/luci_clean_blue/releases), copy it to the router, and run:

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

[Apache-2.0](LICENSE)
