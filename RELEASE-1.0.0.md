## 繁體中文

- **新增**：IAm Blue 亮色視覺系統，包含固定式頂部導覽列（支援滑鼠懸停與點擊展開選單）、置頂頁面標題與分頁列、精簡 4 色語意按鈕（主色藍、中性灰、注意黃、危險紅），並全面採用內建離線版 Font Awesome 6 Free 向量圖示（涵蓋所有介面、訊號與操作控制，且不修改 OpenWrt 原廠圖示）。
- **新增**：首頁通用狀態概覽模組（`05_iamblue_overview.js`），提供漸層標題橫幅與等寬 5 欄即時指標條（CPU、RAM、WAN 協定／即時速率／總流量、LAN 裝置與連線數、Wi-Fi 連線數與頻道；無無線晶片時自動改為 4 欄），數值更新採等寬字形防跳動。
- **新增**：條件式硬體加速與感測器卡片（`15_iamblue_hardware.js`），在支援的路由器上自動顯示 PPE／NSS 硬體卸載狀態、溫度感測器與 PWM 風扇轉速，一般無感測器的裝置自動隱藏。
- **新增**：`Network › Wireless` 無線介面樹狀收合介面，各 Radio 列顯示收合箭頭與 SSID 數量膠囊，底下 SSID 以導線縮排呈現從屬關係，收合狀態記憶於 `sessionStorage`。
- **新增**：全站表格多按鈕自動收納（`⋯` 選單）與表單行內說明氣泡（`?` Tips），並鎖定 `Associated Stations` 桌機欄寬與單行排版，避免每 5 秒輪詢更新 RX／TX 速率時版面跳動或異常折行。
- **新增**：內建全站 **繁體中文（台灣用語，`zh-tw`）** 與 **日文（`ja`）** 完整翻譯包（含 `tools/po2lmo.py` 編譯工具與 `.po` 原始檔），涵蓋 LuCI 核心介面、防火牆、套件管理與 IAm Blue 自訂卡片；不包含簡體中文。
- **改善**：`System Log` 與 `Kernel Log` 整合上方單行篩選與 `↑ 捲動至最頂`／`↓ 捲動至最底` 工具列，日誌框填滿視窗剩餘高度且僅捲動內部內容。
- **新增**：非侵入式現代化圖表引擎（`iamblue-charts.js`），全面重繪 `即時圖表`（平滑漸層曲線、十字準線與浮動 Tooltip）與 `頻道分析`（圓弧頻譜穹頂、建議空閒頻道摘要、表格與圖表雙向懸停高亮）。

## 日本語

- **追加**：IAm Blue ライトテーマのビジュアルシステムを実装。ホバー・クリック対応の固定ヘッダーナビゲーション、スクロール追従のページタイトルとタブバー、4 色の役割に整理したボタン配色（プライマリ青、ニュートラル灰、注意黄、危険赤）、オフライン動作する Font Awesome 6 Free ベクターアイコン（OpenWrt 標準アイコンを変更せず全インターフェース・電波強度・UI 操作に統一適用）を備えています。
- **追加**：汎用ステータス概要モジュール（`05_iamblue_overview.js`）を追加。グラデーションバナーと均等 5 カラムのライブ指標バー（CPU、RAM、WAN プロトコル・リアルタイム速度・合計通信量、LAN 機器数と接続数、Wi-Fi クライアント数とチャンネル。無線非搭載機では自動的に 4 カラム表示）を提供し、数値更新時のレイアウト揺れを防ぎます。
- **追加**：ハードウェアオフロード＆センサーカード（`15_iamblue_hardware.js`）を追加。対応ルーターでは PPE／NSS オフロード、温度センサー、PWM ファン回転数を自動表示し、非対応機では自動的に非表示になります。
- **追加**：`Network › Wireless` に Radio → SSID の折りたたみツリー表示を追加。各 Radio 行に展開／折りたたみトグルと SSID 数バッジを備え、配下の SSID をツリー線でインデント表示します（開閉状態は `sessionStorage` に保持）。
- **追加**：操作ボタンが 3 つ以上並ぶテーブル行を自動集約するオーバーフローメニュー（`⋯`）と、フォーム項目横のインラインヘルプチップ（`?`）を全ページに適用。さらに `Associated Stations` のデスクトップ列幅と 1 行表示を固定し、5 秒ごとの RX／TX レート更新によるレイアウト崩れを防止しました。
- **追加**：全ページ対応の **台湾繁体字中国語（`zh-tw`）**・**日本語（`ja`）** 翻訳パック（`.po` ソースと `tools/po2lmo.py` を同梱）を追加。LuCI コア・ファイアウォール・パッケージ管理・IAm Blue 独自モジュールを網羅しています。
- **改善**：`System Log`／`Kernel Log` のフィルターと先頭・末尾スクロールボタンを上部の 1 行ツールバーに集約し、ログ欄をビューポート高さに合わせて内部スクロール専用にしました。
- **追加**：非侵襲型のモダンチャート描画（`iamblue-charts.js`）を追加。`リアルタイムグラフ` を滑らかなグラデーション曲線とクロスヘアツールチップで再描画し、`チャネル分析` をスペクトラムドーム・推奨空きチャンネル表示・テーブル連動ハイライトで刷新しました。

## English

- **Added:** IAm Blue light theme visual system featuring a fixed top navigation bar with hover and click dropdowns, sticky page titles and tab strips, a restrained 4-role button palette (IAm Blue primary, Neutral secondary, Amber caution, Red danger), and offline-bundled Font Awesome 6 Free Solid vector icons across all interfaces, signal indicators, and UI controls without modifying stock OpenWrt icons.
- **Added:** Universal Overview Dashboard (`05_iamblue_overview.js`) with a gradient hero banner and an equal 5-column live metric strip (`CPU`, `RAM`, `WAN` protocol / live speed / total traffic, `LAN` devices & connections, and `Wi-Fi` clients & channels; automatically collapses to 4 columns on wired-only routers) using `tabular-nums` to eliminate layout jitter.
- **Added:** Conditional Hardware Acceleration & Sensors card (`15_iamblue_hardware.js`) that displays PPE/NSS offload flows, thermal zones, and PWM fan RPM/duty when available, and hides cleanly on devices without extra telemetry.
- **Added:** Collapsible Wireless Radio → SSID tree on `Network › Wireless` with expand/collapse toggles, SSID count pills, visual tree branch connectors, and `sessionStorage`-persisted state.
- **Added:** Global row overflow action menus (`⋯`) for tables with 3+ action buttons, inline `?` help tip popovers for form descriptions, and fixed-width single-line `Associated Stations` columns so 5-second RX/TX rate refreshes never shift the layout.
- **Added:** Built-in full-site **Traditional Chinese (Taiwan, `zh-tw`)** and **Japanese (`ja`)** localization packs (with `.po` sources and `tools/po2lmo.py` compiler) covering LuCI base, firewall, package manager, and IAm Blue custom modules (no Simplified Chinese).
- **Improved:** `System Log` and `Kernel Log` consolidate filters and `Scroll to head` / `Scroll to tail` into a single top toolbar with a viewport-locked log box that scrolls only its inner log content.
- **Added:** Non-destructive modern Canvas chart renderer (`iamblue-charts.js`) upgrading **Realtime Graphs** (smooth gradient curves, hover crosshair & tooltips) and **Channel Analysis** (raised-bell spectrum domes, recommended quiet channel pill, and two-way table/chart hover highlighting).

## Installation

OpenWrt 23.05+ / 24.10+ / snapshot · LuCI ucode templates (`luci-base`)

- **luci-theme-iamblue-1.0.0.tar.gz** — Download the tarball and `SHA256SUMS` to the same directory. Run `sha256sum -c SHA256SUMS` (or `shasum -a 256 -c SHA256SUMS` on macOS) to verify the checksum, copy the tarball to the router, extract it to `/`, and activate IAm Blue:

```sh
tar -xzf luci-theme-iamblue-1.0.0.tar.gz -C /
uci set luci.themes.IAmBlue='/luci-static/iamblue'
uci set luci.main.mediaurlbase='/luci-static/iamblue'
uci commit luci
rm -f /tmp/luci-indexcache* /tmp/luci-modulecache/*
/etc/init.d/rpcd reload
/etc/init.d/uhttpd reload
```

Or deploy directly over SSH from a clone of this repository: `ROUTER_HOST=192.168.1.1 ./deploy.sh` (or `./deploy.sh <router-ip>`).

## Source & License

[Theme source archive](https://github.com/cplus02/luci_iam_blue/archive/refs/tags/v1.0.0.tar.gz) · [Documentation & installation guide](https://github.com/cplus02/luci_iam_blue/blob/v1.0.0/README.md) · [Third-party notices](https://github.com/cplus02/luci_iam_blue/blob/v1.0.0/THIRD-PARTY-NOTICES.md)

Theme code and templates are licensed under the [GNU Lesser General Public License v3.0 or later (LGPL-3.0-or-later)](https://github.com/cplus02/luci_iam_blue/blob/v1.0.0/LICENSE) (incorporating [GNU GPL v3.0](https://github.com/cplus02/luci_iam_blue/blob/v1.0.0/COPYING.GPL)). Bundled vector icons are derived from Font Awesome Free 6.7.2 (CC BY 4.0) and the OpenWrt emblem geometry from `openwrt/luci` (Apache-2.0); see `THIRD-PARTY-NOTICES.md`.

## SHA-256

```text
b704b352908791342db109c1abd2e56d15e50bb50b52e23dedf4613f21a21dab  luci-theme-iamblue-1.0.0.tar.gz
```
