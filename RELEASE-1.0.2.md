## 繁體中文

- **修正**：表格列動作的「⋯」收納選單開啟後無法關閉。原因是量測選單尺寸時寫入的行內 `display: block` 沒有還原，行內樣式優先於 `.cb-more-wrap.open` 的顯示規則，因此點空白處、再按一次「⋯」、按 Esc 或捲動頁面都只更新狀態而不會收起選單。現在尺寸量測完成後立即移除行內樣式，顯示與否完全交給 `.open` 類別，並在點選項目、點空白、捲動、Esc 時一併清除殘留的行內定位與顯示值。
- **影響範圍**：所有會出現「⋯」收納選單的頁面——網路 → 介面、網路 → 無線、系統 → 啟動項目、系統 → 程序，以及其他一列有 3 個以上動作按鈕的表格。
- **未變動**：說明氣泡（`?`）、上方主選單下拉、分頁選單、圖表浮動提示經檢查皆以類別切換顯示，沒有同樣問題，未修改。

## 日本語

- **修正**：表の行アクションをまとめる「⋯」メニューが開いた後に閉じられない問題を修正しました。サイズ計測のために設定したインライン `display: block` が復元されず、インラインスタイルが `.cb-more-wrap.open` の表示ルールより優先されるため、余白クリック・「⋯」の再クリック・Esc・スクロールのいずれでも状態だけが変わり選単が残っていました。計測後すぐにインラインスタイルを解除し、表示は `.open` クラスに一任するとともに、項目クリック・余白クリック・スクロール・Esc で残存するインラインの位置指定と表示値を消去します。
- **対象範囲**：「⋯」メニューが現れるすべてのページ（ネットワーク → インターフェース、ネットワーク → 無線、システム → 起動項目、システム → プロセス、および 1 行に 3 つ以上のアクションボタンがある表）。
- **変更なし**：ヘルプバブル（`?`）、上部メインメニューのドロップダウン、タブメニュー、グラフのツールチップはいずれもクラス切り替えのみで、同様の問題がないことを確認済みです。

## English

- **Fixed:** the row-action overflow menu (`⋯`) could not be closed once opened. Measuring its size wrote an inline `display: block` that was never reset; inline style outranks the `.cb-more-wrap.open` display rule, so clicking empty space, pressing `⋯` again, pressing Escape, or scrolling only changed state while the menu stayed on screen. The inline style is now removed right after measuring, leaving visibility entirely to the `.open` class, and every close path (item click, outside click, scroll, Escape) also clears any leftover inline position and display values.
- **Affected:** every page that shows the `⋯` overflow menu — Network → Interfaces, Network → Wireless, System → Startup, System → Processes, and any other table whose rows carry three or more action buttons.
- **Unchanged:** the help bubbles (`?`), the main menu dropdowns, the tab menu, and the chart tooltips were audited and toggle through classes only; they never had this problem and were not touched.

## Installation

OpenWrt 23.05+ / 24.10+ / snapshot · LuCI ucode templates (`luci-base`)

- **luci-theme-iamblue-1.0.2.tar.gz** — Download the tarball and `SHA256SUMS` to the same directory. Run `sha256sum -c SHA256SUMS` (or `shasum -a 256 -c SHA256SUMS` on macOS) to verify the checksum, copy the tarball to the router, extract it to `/`, and activate IAm Blue:

```sh
tar -xzf luci-theme-iamblue-1.0.2.tar.gz -C /
uci set luci.themes.IAmBlue='/luci-static/iamblue'
uci set luci.main.mediaurlbase='/luci-static/iamblue'
uci commit luci
rm -f /tmp/luci-indexcache* /tmp/luci-modulecache/*
/etc/init.d/rpcd reload
/etc/init.d/uhttpd reload
```

Upgrading from 1.0.0 or 1.0.1 only needs the extract and the two `uci set` lines (already set), then the two reloads.
