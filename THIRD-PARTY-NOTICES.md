# Third-Party Notices

This project includes third-party assets and compatibility references distributed under their own open-source licenses. Those components remain under their respective terms below.

## Font Awesome Free 6.7.2

- **Source**: https://fontawesome.com / https://github.com/FortAwesome/Font-Awesome
- **Copyright**: Copyright 2024 Fonticons, Inc.
- **License**: Creative Commons Attribution 4.0 International (CC BY 4.0) — https://fontawesome.com/license/free
- **Used in**:
  - `root/www/luci-static/cleanblue/icons/*.svg` (`ethernet`, `plug-circle-bolt`, `network-wired`, `diagram-project`, `wifi`, `layer-group`, `route`, `tag`, `sitemap`, `shield-halved`, and `signal` bar geometry)
  - Inline UI control SVGs (`microchip`, `memory`, `globe`, `network-wired`, `wifi`, `ellipsis`, `chevron-down`, `bars`, `circle-question`, `arrow-up`, `arrow-down`) in `header.ut`, `menu-cleanblue.js`, `05_cleanblue_overview.js`, and `cascade.css`.
- **Modifications made**: Solid fill colors were adapted to the Clean Blue palette, and `solid/signal.svg` was split into five active/inactive bar states (`signal-000-000.svg` through `signal-075-100.svg` and `signal-none.svg`) to represent Wi-Fi signal strength levels. Icons remain licensed under CC BY 4.0.

## OpenWrt LuCI (`openwrt/luci`)

- **Source**: https://github.com/openwrt/luci
- **License**: Apache License 2.0 (https://www.apache.org/licenses/LICENSE-2.0) — compatible with GNU LGPL v3.0
- **Used in**:
  - The 4-layer OpenWrt emblem geometry in `root/www/luci-static/cleanblue/logo.svg`, `header.ut`, and `sysauth.ut` is derived from `luci-theme-bootstrap/htdocs/luci-static/bootstrap/logo.svg` (recolored for the Clean Blue header badge).
  - LuCI ucode template structure (`header.ut`, `footer.ut`, `sysauth.ut`) and menu rendering conventions follow OpenWrt LuCI's theme API.

## Trademark Notice

OpenWrt® is a registered trademark of Software in the Public Interest, Inc. (SPI). Clean Blue (`luci-theme-cleanblue`) is an independent community theme for OpenWrt LuCI and is not officially affiliated with or endorsed by the OpenWrt Project or SPI.
