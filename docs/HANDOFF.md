# jp-taikyo-check 接手紀錄

## 目標與使用情境
- **專案代號**：`jp-taikyo-check`（獨立 Git 儲存庫：`C:\projects\webApp\jp-taikyo-check`，分支 `main`）
- **地區分類（Class A）**：硬地區限定 `JP`（日本賃貸住宅退去原状回復），公開清單投遞資訊應標註 `data-region="JP"`。
- **核心定位**：依據日本國土交通省（MLIT）《原状回復をめぐるトラブルとガイドライン》試算借主與貸主修繕分攤比例，內建 6 年直線折舊曲線（壁紙／クッションフロア／フローリング目安／設備等滿 6 年残存価値 1 円；流理台 5 年；衛生設備 15 年；建具・網戸・畳表不折舊）、通常損耗 0% 切換、即時 SVG 折舊曲線圖，以及可匯出的談判摘要（純文字複製、Canvas 本機 PNG 圖卡下載、`#s=` 純本機分享連結）。
- **當前版本與狀態**：`v001 · Beta`（`version.js` 為 `const RELEASE = 'v001';`，頁首顯示 `v001 · Beta by TaiOne`）。本機實作、驗收與單檔 `offline.html` 已完成並建立乾淨本機 commit；因 GitHub 建倉處於跨對話冷卻期間，遠端建倉與公開清單投遞待冷卻結束後補推。

## 使用者已確認的偏好、專案例外及原因
- **(A) 類硬地區限定語系豁免**：依 `../webapp-kit/languages.md`，產品內文 UI 僅做日文（`ja`）＋英文（`en`），未支援語系（如 `fr`、`zh-TW`、`de`）由 `detectLanguage` 安全回退至 `en`。
- **公開清單 18 語系名稱**：`tools/directory-names.json` 已填齊全部 18 語系簡短名稱並註明適用日本（`JP`）。
- **法規免責**：主頁結果區與「？」說明頁皆明確標示「僅供本機試算參考，非正式法律／稅務意見」、國交省ガイドライン依據與特約優先說明。
- **極簡與隱私**：100% 本機零上傳、零外部 CDN、無廉價 emoji 按鈕、等寬數字防抖動、危險重設附 Undo。

## 檔案分工、資料保存、版本與快取機制
- `index.html`、`style.css`、`app.js`、`locales.js`、`version.js`：主應用與國交省折舊引擎。
- `site.js`、`download.js`、`versions.js`、`sw.js`、`manifest.webmanifest`、`icons/app-{180,192,512}.png`：PWA 離線快取、瀏覽器自動查版與安裝版手動更新隔離、GoatCounter（僅限正式站 `/jp-taikyo-check/`）與歷史版本入口。
- `offline.html`：由 `node tools/prepare-preview.mjs`（呼叫 `tools/offline.mjs`）自動打包之零網路依賴單檔版本。
- `localStorage` 僅存 `jp-taikyo-check.language` 與 `jp-taikyo-check.state.v1`（含 `schemaVersion: 1` 與損毀 JSON 自癒降級）。

## 本機預覽、測試、建置及發布指令
在 `C:\projects\webApp\jp-taikyo-check` 執行：
```powershell
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```
在 `C:\projects\webApp\webapp-kit` 執行跨案檢查與測試清單登記：
```powershell
node tools/stability-lint.mjs jp-taikyo-check --strict --show-info
node tools/stability-smoke.mjs jp-taikyo-check
node tools/knowledge-check.mjs jp-taikyo-check
node tools/catalog.mjs --add jp-taikyo-check "退去原状回復チェッカー"
node tools/catalog.mjs --refresh
```

## GitHub 儲存庫、Pages 與一鍵補推指令（待冷卻結束後執行）
- **預期目的地**：`https://github.com/peterkuo/jp-taikyo-check`（public）、Pages 來源 `main` `/`、正式網址 `https://peterkuo.github.io/jp-taikyo-check/`。
- **公開清單投遞備註**：本 App 屬 (A) 類硬地區限定（`data-region="JP"`）且標記 `Beta`，公關 `webApps` 收錄時請一併設定 `data-region="JP"` 與 `Beta` 標籤。
- **冷卻現況**：`gh-throttle.mjs` 目前因先前批次速率限制處於 `cooldown`（至 `2026-12-25T14:09:07.732Z`，UTC+8 約 `22:09:08`）。依指示保留乾淨本機 commit，不無限重試。

冷卻結束後，取得鎖並於 PowerShell 執行以下一鍵補推指令：
```powershell
Set-Location C:\projects\webApp\webapp-kit
node tools/gh-throttle.mjs acquire --wait 90 --owner jp-taikyo-check-publish
Set-Location C:\projects\webApp\jp-taikyo-check
gh repo create peterkuo/jp-taikyo-check --public --source . --remote origin --description "Japan Move-Out Depreciation Checker (JP · MLIT 6-year curve, offline-first)" --homepage "https://peterkuo.github.io/jp-taikyo-check/"
git push -u origin main
gh api -X POST repos/peterkuo/jp-taikyo-check/pages -f "source[branch]=main" -f "source[path]=/"
Set-Location C:\projects\webApp\webapp-kit
node tools/publish-app.mjs jp-taikyo-check --publish --queue
```

## 已測項目與結果、實機待測項目
- `node tools/prepare-preview.mjs`：PASS（產出 `v001` 與 `offline.html`）。
- `node --test tools/verify.mjs`：PASS（20/20，含 MLIT 折舊與 6 年 1 円算式、`ja`/`en` 與語系回退、18 語目錄名稱、`offline.html` 單檔、SW 快取隔離、`history.mjs` 封存驗證、GoatCounter 隔離與零孤兒控件）。
- `node tools/stability-lint.mjs jp-taikyo-check --strict --show-info`：PASS（0 error, 0 warn）。
- `node tools/stability-smoke.mjs jp-taikyo-check`：PASS（5/5 gates：clean-load、corrupt-storage、3 viewports overflow、offline-mode、rapid-clicks）。
- 額外無頭 Edge E2E 領域驗收：PASS（驗證 `v001 · Beta by TaiOne`、3年 50%、`6年+` 殘存 `¥1`、3 件範例載入、重置＋Undo、說明彈窗、PNG 卡片匯出、文面複製、`?lang=fr` 回退 `en`、`file://offline.html` 互動與無水平溢位，0 console/page errors）。
- `node tools/knowledge-check.mjs jp-taikyo-check`：PASS（0 error, 0 warn）。
- **實機待測**：iPhone Safari / iPadOS Safari / Android Chrome 實機加入主畫面、獨立視窗更新流程、PNG 下載與正式站 GitHub Pages 上線後 HTTPS 檢核。

## 補推與公開上架紀錄（2026-12-26）
- **GitHub 儲存庫**：[peterkuo/jp-taikyo-check](https://github.com/peterkuo/jp-taikyo-check)（public，`main`）
- **正式網址 / Pages**：[https://peterkuo.github.io/jp-taikyo-check/](https://peterkuo.github.io/jp-taikyo-check/)（`main` / `/` 已啟用）
- **交付版本**：`v001`（程式提交 `66d4d329559197d5e7cc3cf2b71b391634f86169`，純交接紀錄不升版）
- **公開目錄佇列**：已投遞進 `webapp-kit` `directory-queue`，待全批補推完成後合批同步至 `webApps`。

## v002 評審團意見修繕（2026-12-26）
- **版號**：`v002`（已由 `node tools/prepare-preview.mjs` 編版並重建 `offline.html`）。
- **核心改動（依 `docs/REVIEW.md` Top 3 與 5 項漏洞 + R098/R099/R100）**：
  1. **順向流程重排**：將 `.summary-card` 移至 `.items-card` 下方（居住期間 → 修繕明細 → 適正負担額與匯出），移除頂部 `.scope-row` 並整合至曲線區標題列，為 `#curveReadout` 補上明確主詞（`残存価値（6年基準）` / `Residual (6y curve)`）並修正窄螢幕換行；總結區新增減額率徽章（`-XX% 削減`）並拉開三顆匯出鈕視覺主次。
  2. **一鍵責任歸屬切換**：將明細內「損耗区分」由 `<select>` 改為 1-tap 雙段切換鈕（`借主過失`｜`通常損耗 0%`，44px 觸控熱區）。
  3. **Bug 修復與防誤觸**：表單超限值（年／月／請求額）即時回寫同步 DOM、報價 `step` 改為 `1` 支援含稅尾數、`#loadSample` 補齊 `undoBackup` 與 5 秒 Undo、`#toastBar` 升級為 `popover="manual"` Top Layer、`#shareLink` 忽略 `AbortError` 不再誤複製剪貼簿。
  4. **法規分類與 PNG 升級**：新增 `cleaning`（ハウスクリーニング・特約確認，預設引導 0%）、釐清 `flooring` 文案與說明頁「壁紙一面／㎡、清潔費特約、實木地板」原則；`exportSummaryPng()` 以 `measureText` 自動截斷防碰撞並加入減額率顯示。
- **驗證結果**：`node --test tools/verify.mjs` 20/20 PASS、`stability-lint.mjs --strict --show-info` 0 error/0 warn、`stability-smoke.mjs` 5/5 gates PASS。

- 2026-12-27 (v003): 依 R105/R154 補齊 `[hidden] { display: none !important; }` / `#toast:not(:popover-open):not(.show)` 防護，`stability-lint` 0 錯誤與 `stability-smoke` 8/8 通過。

- 2026-12-29 v004 本機候選修正 JP-TAIKYO-CHECK-P3-002 只在說明視窗補目錄入口。 / JP-TAIKYO-CHECK-P3-001 有殘額卻顯示百分之百時加近似符號。。原例、恢復、離線與工具檢查見 T3 wave5 回條。未提交、未發布，待獨立複驗。

- T3 wave5 lint errors · v004，本機增量，修正彈出提示關閉後的顯示狀態。網頁、離線與工具證據見 phase6/wave5/T3/lint-fix/jp-taikyo-check/errors.json。未提交或發布，待獨立複驗。

- T3 wave5 lint warnings · v004，本機增量，處理既有靜態警告。網頁、離線與工具證據見 phase6/wave5/T3/lint-fix/jp-taikyo-check/warnings.json。未提交或發布，待獨立複驗。

## v004 A 軌 `calculator-kit` 同位取代與驗證（2027-01-01）
- **版本與交付範圍**：`v004`（保留 `origin/main` `v003` 後之 `be6a5f4` `LAW-SPEC.md` `R0-VERIFIED` 與全部 T3 wave5 修繕，並將核心引擎全面同位取代為 `calculator-kit` 確定性 BigInt DAG 單一引擎：`calc-kit.js` + `calc-descriptor.js` + `tools/calculator-kit/*` + `tools/oracles/index.json` + `tools/batch-profile.json` + `tools/batch-probes.mjs`）。
- **Parity Matrix**：見 [PARITY-MATRIX.md](PARITY-MATRIX.md)（17 項全數 `preserved` / `improved` / `corrected`，0 刪除、0 阻擋）。
- **已修正隱藏浮點精度缺陷（`corrected`）**：舊引擎 `Math.round(quote * ((life - months) / life))` 於精確半整數邊界（如 `quote=90, months=26, life=72`，精確值 `57.5`）因 IEEE-754 浮點誤差產出 `57`；新引擎 BigInt `mulDivRound(..., 'HALF_UP')` 正確輸出 `58`（已入帳 Oracle `JP-TAIKYO-FLOAT-HALF-UP-90-26M` 與 `verify.mjs`）。
- **視覺打磨（雙端截圖實測發現並即時修繕）**：修正 `style.css` 內 `.meta-line` flex `gap: 0` 導致 `v004· Betaby TaiOne` 缺空格問題（改 `gap: 0.3em`），並放寬桌機 `.item-fields` 第二欄比例避免英文 `Normal Wear 0%` 被截斷為 `Normal We...`。
- **法規覆核日提醒**：`reviewDue: "2027-01-01"` 誠實保留未順延；本日已達覆核日，`#lawReview` 橫幅如實顯示。
- **儲存鍵與離線**：保留既有 `jp-taikyo-check.language`、`jp-taikyo-check.state.v1`、`#s=` 與 `manifest.webmanifest`（`scope: "./"`、`start_url: "./"`）；`sw.js` 補入 `./calc-kit.js` 與 `./calc-descriptor.js`；重建 `offline.html`。
- **待跨專案跟進**：`webapp-kit/tools/regional-inventory.json` 仍標示 `engine: "legacy"`（本回合嚴禁跨改共用庫，回報總控統一同步）。
