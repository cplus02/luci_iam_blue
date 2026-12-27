## 繁體中文

- **改善**：所有可拖曳排序表格的把手統一移至獨立首欄（表頭「搬移」），涵蓋防火牆五頁、DHCP/DNS 子表單、靜態路由、LED 與掛載項目。
- **改善**：拖曳把手改為無邊框點陣圖示，不再呈現按鈕外觀。
- **改善**：放寬徽章間距（nftables 詳細檢視與流量規則列），提升可讀性。

## 日本語

- **改善**：ドラッグハンドルを全ソート可能テーブルで行頭の専用列（「移動」）に統一配置。ファイアウォール 5 ページ、DHCP/DNS サブフォーム、静的ルート、LED、マウント項目を含みます。
- **改善**：ドラッグハンドルの表示を枠なしドットグリップに変更し、ボタンのような見た目を廃止しました。
- **改善**：バッジ間隔を拡大し、nftables 詳細表示とトラフィックルール行の可読性を向上しました。

## English

- **Improved:** Drag handles are now unified into a dedicated first column (`Move`) across all sortable tables: the five firewall pages, DHCP/DNS subsections, static routes, LEDs, and mounts.
- **Improved:** Drag handles render as borderless grip dots instead of button-like controls.
- **Improved:** Looser badge spacing in the nftables detail view and traffic-rules rows for better readability.

## Installation

OpenWrt 23.05+ / 24.10+ / snapshot · LuCI ucode templates (`luci-base`)

- **luci-theme-iamblue-1.0.1.tar.gz** — Download the tarball and `SHA256SUMS` to the same directory. Run `sha256sum -c SHA256SUMS` (or `shasum -a 256 -c SHA256SUMS` on macOS) to verify the checksum, copy the tarball to the router, extract it to `/`, and activate IAm Blue:

```sh
tar -xzf luci-theme-iamblue-1.0.1.tar.gz -C /
uci set luci.themes.IAmBlue='/luci-static/iamblue'
uci set luci.main.mediaurlbase='/luci-static/iamblue'
uci commit luci
rm -f /tmp/luci-indexcache* /tmp/luci-modulecache/*
/etc/init.d/rpcd reload
/etc/init.d/uhttpd reload
```

Or deploy directly over SSH from a clone of this repository: `ROUTER_HOST=192.168.1.1 ./deploy.sh` (or `./deploy.sh <router-ip>`).

## Source & License

[Theme source archive](https://github.com/cplus02/luci_iam_blue/archive/refs/tags/v1.0.1.tar.gz) · [Documentation & installation guide](https://github.com/cplus02/luci_iam_blue/blob/v1.0.1/README.md) · [Third-party notices](https://github.com/cplus02/luci_iam_blue/blob/v1.0.1/THIRD-PARTY-NOTICES.md)

Theme code and templates are licensed under the [GNU Lesser General Public License v3.0 or later (LGPL-3.0-or-later)](https://github.com/cplus02/luci_iam_blue/blob/v1.0.1/LICENSE) (incorporating [GNU GPL v3.0](https://github.com/cplus02/luci_iam_blue/blob/v1.0.1/COPYING.GPL)). Bundled vector icons are derived from Font Awesome Free 6.7.2 (CC BY 4.0) and the OpenWrt emblem geometry from `openwrt/luci` (Apache-2.0); see `THIRD-PARTY-NOTICES.md`.

## SHA-256

```text
24301276d1793e81dc0ba3a83e09e2b508802219dafca767f8a473f3e5a7fa2c  luci-theme-iamblue-1.0.1.tar.gz
```
