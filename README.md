# IAm Blue — OpenWrt LuCI Theme (`luci-theme-iamblue`)

[繁體中文](#繁體中文) · [日本語](#日本語) · [English](#english) · [Screenshots](#screenshots) · [1.0.0 Release Notes](RELEASE-1.0.0.md) · [AI Agent Guide](docs/AGENT-GUIDE.md)

---

## Screenshots

### Status Overview Dashboard
![Status Overview Dashboard](docs/screenshots/overview.png)

### Wireless Tree & Jitter-Free Associated Stations
![Wireless Overview and Associated Stations](docs/screenshots/wireless.png)

### Interfaces & Consolidated Row Actions (`⋯`)
![Network Interfaces with Action Menu](docs/screenshots/interfaces.png)

### Clean Form Alignment & Inline Help Tips (`?`)
![System Properties with Help Tip Popover](docs/screenshots/system-tips.png)

### Login Screen
![Login Screen](docs/screenshots/login.png)

---

## 繁體中文

一款明亮、清晰、高可讀性的 OpenWrt LuCI 主題，專為日常路由器管理設計，完整相容 OpenWrt LuCI ucode 模板與所有標準設定頁面。

- **IAm Blue 亮色視覺系統**：淺灰畫布（`#f8f9fa`）、潔白卡片（`#ffffff`）、精簡 4 色語意按鈕（主色藍、中性灰、注意黃、危險紅）、固定式 64px 頂部導覽列（支援滑鼠懸停與點擊展開）與置頂頁面標題／分頁列。
- **通用首頁概覽（`05_iamblue_overview.js`）**：漸層橫幅搭配條件式硬體卸載膠囊，以及等寬 5 欄即時指標條（CPU、RAM、WAN 協定／即時速率／總流量、LAN 裝置與連線數、Wi-Fi 連線數與頻道；無無線晶片時自動改為 4 欄），採用 `tabular-nums` 防止數值跳動。
- **條件式硬體加速與感測器卡片（`15_iamblue_hardware.js`）**：於支援裝置自動顯示 PPE／NSS 硬體卸載、溫度與 PWM 風扇轉速；一般無感測器裝置則自動隱藏。
- **整理良好的管理體驗**：
  - `Network › Wireless` 支援 Radio → SSID 樹狀展開／收合與導線縮排（記憶於 `sessionStorage`）。
  - 全站多按鈕表格自動收納至 `⋯` 選單，並將危險操作以分隔線區隔。
  - 表單欄位說明改為不佔行距的 `?` 懸停／點擊氣泡。
  - `Associated Stations` 鎖定桌機欄寬與單行 RX／TX 速率，每 5 秒輪詢更新零位移。
  - 全面採用內建離線版 **Font Awesome 6 Free** 向量圖示，不修改 OpenWrt 原廠圖示檔案。
  - **內建全站多語系翻譯（台灣繁體中文 `zh-tw` ＋ 日文 `ja`）**：涵蓋全站 LuCI 頁面與 IAm Blue 自訂模組，繁體中文全面採道地台灣用語（不含簡體中文）。
  - **現代化互動圖表（`iamblue-charts.js`）**：不修改 OpenWrt 核心檔案即可將「即時圖表」與「頻道分析」升級為高解析平滑漸層曲線、圓弧頻譜穹頂、建議空閒頻道摘要與雙向懸停互動。
- **給 AI Agent 維護與客製**：請參閱 [AI Agent 實作與維護指南（`docs/AGENT-GUIDE.md`）](docs/AGENT-GUIDE.md)，內含 DOM 限制、設計規範、部署與驗證清單，讓 AI Agent 可直接接手擴充或移植。

### 快速安裝（SSH）

不需路由器安裝 `scp`／`sftp-server`，直接透過 SSH `tar` 串流部署（預設 `192.168.1.1`，可透過參數或環境變數指定路由器 IP）：

```bash
./deploy.sh 192.168.1.1
# 指定 SSH 金鑰或自訂 IP：
SSH_KEY=~/.ssh/id_ed25519 ./deploy.sh 10.0.0.1
# 僅安裝但不立即切換主題：
ACTIVATE=0 ./deploy.sh 192.168.1.1
```

### 從 Release 壓縮檔安裝

至 [Releases](https://github.com/cplus02/luci_iam_blue/releases) 下載 `luci-theme-iamblue-1.0.0.tar.gz` 與 `SHA256SUMS`，驗證雜湊後上傳至路由器執行：

```sh
tar -xzf luci-theme-iamblue-1.0.0.tar.gz -C /
uci set luci.themes.IAmBlue='/luci-static/iamblue'
uci set luci.main.mediaurlbase='/luci-static/iamblue'
uci commit luci
rm -f /tmp/luci-indexcache* /tmp/luci-modulecache/*
/etc/init.d/rpcd reload
/etc/init.d/uhttpd reload
```

### 解除安裝／還原 Bootstrap

```bash
./uninstall.sh 192.168.1.1
```

---

## 日本語

日常のルーター管理を見やすく快適にする、明るく視認性の高い OpenWrt LuCI テーマです。標準の LuCI ucode テンプレートおよび全設定ページと高い互換性を備えています。

- **IAm Blue ライトデザイン**：明るい背景（`#f8f9fa`）と白いカード（`#ffffff`）、4 色の役割に抑えたボタン配色（プライマリ青・ニュートラル灰・注意黄・危険赤）、ホバー・クリック両対応の固定 64px ヘッダー、スクロール追従のタイトル＆タブバーを採用。
- **汎用ステータス概要（`05_iamblue_overview.js`）**：条件付きハードウェアオフロードバッジを備えたバナーと、均等 5 カラムのライブ指標バー（CPU・RAM・WAN プロトコル／リアルタイム速度／合計通信量・LAN・Wi-Fi、有線専用機は自動的に 4 カラム）を `tabular-nums` で揺れなく表示。
- **ハードウェア加速＆センサーカード（`15_iamblue_hardware.js`）**：対応機器では PPE／NSS オフロード、温度センサー、PWM ファン回転数を自動表示し、非対応機では非表示になります。
- **整理された管理 UX**：
  - `Network › Wireless` の Radio → SSID 折りたたみツリー表示（開閉状態を `sessionStorage` に保持）。
  - 3 つ以上ボタンが並ぶテーブル行を自動集約する `⋯` オーバーフローメニュー。
  - フォーム項目横のインライン `?` ヘルプチップで説明文をすっきり収納。
  - `Associated Stations` のデスクトップ列幅と 1 行表示を固定し、5 秒ごとの更新でもレイアウト崩れなし。
  - オフライン動作する **Font Awesome 6 Free** ベクターアイコンを標準アイコン未変更のまま適用。
  - **全ページ対応の多言語パック（台湾繁体字中国語 `zh-tw`・日本語 `ja`）**：LuCI 標準画面および IAm Blue 独自モジュールを網羅した翻訳を同梱（簡体字中国語は含みません）。
  - **モダンなインタラクティブグラフ（`iamblue-charts.js`）**：OpenWrt コアを変更せず「リアルタイムグラフ」と「チャネル分析」を滑らかなグラデーション曲線・スペクトラムドーム・推奨チャンネル表示・ホバー連動へアップグレード。
- **AI エージェント向けガイド**：テーマの保守・カスタマイズ・検証手順をまとめた [AI Agent Guide（`docs/AGENT-GUIDE.md`）](docs/AGENT-GUIDE.md) を参照してください。

### クイックインストール（SSH）

ルーター側に `scp`／`sftp-server` は不要です（既定 `192.168.1.1`、引数または `ROUTER_HOST` で変更可能）：

```bash
./deploy.sh 192.168.1.1
# SSH 鍵や任意の IP を指定する場合：
SSH_KEY=~/.ssh/id_ed25519 ./deploy.sh 10.0.0.1
# インストールのみ行い、テーマ切替は後で行う場合：
ACTIVATE=0 ./deploy.sh 192.168.1.1
```

### リリースアーカイブからのインストール

[Releases](https://github.com/cplus02/luci_iam_blue/releases) から `luci-theme-iamblue-1.0.0.tar.gz` と `SHA256SUMS` をダウンロードして検証後、ルーター上で実行します：

```sh
tar -xzf luci-theme-iamblue-1.0.0.tar.gz -C /
uci set luci.themes.IAmBlue='/luci-static/iamblue'
uci set luci.main.mediaurlbase='/luci-static/iamblue'
uci commit luci
rm -f /tmp/luci-indexcache* /tmp/luci-modulecache/*
/etc/init.d/rpcd reload
/etc/init.d/uhttpd reload
```

### アンインストール／Bootstrap へ戻す

```bash
./uninstall.sh 192.168.1.1
```

---

## English

A crisp, bright, high-legibility OpenWrt LuCI theme designed for everyday router administration, with full compatibility across all standard LuCI pages and ucode templates.

- **IAm Blue Visual System**: Light canvas (`#f8f9fa`), crisp white cards (`#ffffff`), restrained 4-role button palette (IAm Blue primary, Neutral secondary, Amber caution, Red danger), fixed 64px top bar with hover + click dropdown navigation, and sticky page titles & tab strips.
- **Universal Overview Dashboard (`05_iamblue_overview.js`)**: Gradient hero banner with conditional hardware-offload badges and an equal 5-column live metric strip (`CPU`, `RAM`, `WAN` protocol / live throughput / total traffic, `LAN` devices & connections, `Wi-Fi` clients & channels; auto-collapses to 4 columns on wired-only routers) with jitter-free `tabular-nums` polling.
- **Conditional Hardware Acceleration & Sensors Card (`15_iamblue_hardware.js`)**: Automatically displays PPE/NSS offload flows, thermal sensors, and PWM fan telemetry when present on the router, and stays hidden on devices without extra telemetry.
- **Organized Management UX**:
  - **Collapsible Wireless Radio → SSID tree** with visual branch connectors and SSID count badges (`sessionStorage`-persisted).
  - **Consolidated Row Actions (`⋯`)**: Tables with 3+ action buttons keep the primary action visible and tuck secondary & destructive actions into a tidy overflow menu.
  - **Inline Help Tips (`?`)**: Compact hover/click popovers beside field labels keep forms scannable and aligned.
  - **Jitter-Free Associated Stations**: Fixed desktop column widths and single-line RX/TX rates prevent table shifting across 5-second refreshes.
  - **Offline Font Awesome 6 Free Vector Icons**: Unified Font Awesome 6 Free Solid SVGs for interfaces, signal indicators, and UI controls, bundled locally for 100% offline use without touching stock OpenWrt icons.
  - **Built-in Full-Site Localization (`zh-tw` Taiwan Traditional Chinese & `ja` Japanese)**: Covers all core LuCI pages and IAm Blue widgets with idiomatic Taiwan Traditional Chinese terminology (no Simplified Chinese) and Japanese.
  - **Modern Interactive Charts (`iamblue-charts.js`)**: Non-destructively upgrades **Realtime Graphs** and **Channel Analysis** with high-DPI smooth gradient curves, raised-bell Wi-Fi spectrum domes, recommended quiet channel hints, and two-way hover tooltips.
- **For AI Agents**: See the complete [AI Agent Implementation & Maintenance Guide (`docs/AGENT-GUIDE.md`)](docs/AGENT-GUIDE.md) covering LuCI ucode/DOM invariants, design rules, deployment, automated headless browser verification, and the release workflow.

### Requirements

- OpenWrt with **LuCI ucode templates** (`luci-base` / OpenWrt 23.05+, 24.10+, or snapshot/main).

### Quick Install (via SSH)

No `scp`/`sftp-server` required on the router — streams directly over SSH `tar` (defaults to `192.168.1.1`, override via argument or `ROUTER_HOST`):

```bash
./deploy.sh 192.168.1.1
# Custom SSH key or router IP:
SSH_KEY=~/.ssh/id_ed25519 ./deploy.sh 10.0.0.1
# Install without activating immediately:
ACTIVATE=0 ./deploy.sh 192.168.1.1
```

### Build as an OpenWrt Package

Place this repository into `package/luci-theme-iamblue` inside an OpenWrt buildroot, select `LuCI -> Themes -> luci-theme-iamblue` in `make menuconfig`, and run:

```bash
make package/luci-theme-iamblue/compile V=s
```

### Uninstall / Rollback to Bootstrap

```bash
./uninstall.sh 192.168.1.1
```

Or switch back directly on the router at any time:

```sh
uci set luci.main.mediaurlbase='/luci-static/bootstrap'
uci commit luci
/etc/init.d/uhttpd reload
```

---

## License

Theme code and templates are licensed under the [GNU Lesser General Public License v3.0 or later (LGPL-3.0-or-later)](LICENSE), which incorporates the [GNU General Public License v3.0](COPYING.GPL).

Bundled interface and UI icons are derived from **Font Awesome Free 6.7.2** ([CC BY 4.0](https://fontawesome.com/license/free)), and the OpenWrt emblem geometry is derived from **OpenWrt LuCI** (Apache-2.0); see [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md) for full attribution and trademark notices.
