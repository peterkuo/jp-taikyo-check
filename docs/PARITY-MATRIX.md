# Parity Matrix: `jp-taikyo-check` A 軌 `calculator-kit` 同位取代

> **基準三方**：
> 1. 線上正式部署版（`origin/main`：`de3828d`，`v003`）
> 2. 本機工作樹基準版（`HEAD` `be6a5f4` 含 `docs/LAW-SPEC.md` `R0-VERIFIED`＋未提交 T3 wave5 `v004` 候選修繕）
> 3. `calculator-kit` 同位取代候選版（`v004`，單一確定性引擎 `calc-kit.js` + `calc-descriptor.js`）

| 項目 ID | 既有功能／賣點／T3 wave5 修正 | 狀態標記 | 證據與說明 |
| --- | --- | --- | --- |
| PM-01 | 國交省 6 年直線折舊曲線（壁紙／CF／フローリング目安／設備 72 月、流し台 60 月、衛生設備 180 月）與滿耐用年數殘存価値 `¥1` | `preserved` | 全數改由 `tools/calculator-kit/descriptor.json` 之 `params.jp2020.categories` + DAG 驅動，無重複常數 |
| PM-02 | 通常損耗・経年変化（民法 621 條）借主負担 `¥0`；請求額 `¥0` 不觸發 `¥1` 殘存下限 | `preserved` | Oracle Case 4、`JP-TAIKYO-ZERO-QUOTE-GUARD` 及 R230 驗證通過 |
| PM-03 | 建具・網戸・ふすま・畳表（不折舊 `100%`）與ハウスクリーニング（預設 `0%`／特約 `100%`） | `preserved` | 選單切換 `cleaning` 自動預設為 `normal (0%)` 完整保留 |
| PM-04 | 折舊四捨五入浮點精度修正（例：`quote=90, months=26, life=72` 精確值 `57.5`） | `corrected` | 舊引擎 `Math.round(90 * (46/72))` 因 IEEE-754 浮點誤差為 `57.49999999999999` → `57`；新引擎 BigInt `mulDivRound` (`HALF_UP`) 正確輸出 `58`（見 Oracle `JP-TAIKYO-FLOAT-HALF-UP-90-26M`） |
| PM-05 | 支援 `overrideLifeMonths` 供 `LAW-SPEC.md` Case 5（8 年設備 `96` 月、`¥80,000` 住 2 年 → `¥60,000`）驗證 | `improved` | 不增加主 UI 選單複雜度（保持 80/20 極簡），由單一描述檔原生支援 |
| PM-06 | 居住期間輸入（`0–50` 年／`0–11` 月）＋ `2年/4年/6年以上` 快捷＋超限回寫同步 DOM | `preserved` | 保留 `clampInput` 與即時曲線連動 |
| PM-07 | 6 年 SVG 折舊曲線圖（滿 6 年保留 `1px` 殘存視覺暗示）＋明确主詞讀數 | `preserved` | `#curveSvg`、`#curveGuide`、`#curveDot`、`#curveReadout` 完整保留 |
| PM-08 | 順向卡片順序（居住期間 → 修繕明細 → 適正負担額與匯出）與 1-tap 雙段責任切換鈕 | `preserved` | `REVIEW.md` Top 1 成果完全保留 |
| PM-09 | 多項目明細增刪（`1–30` 筆）、`step="1"` 含稅尾數支援、範例載入與重置皆附 5 秒 Top Layer `#toastBar`（`popover="manual"`）Undo | `preserved` | 含 T3 wave5 `.toast-bar:not(:popover-open)` 防護 |
| PM-10 | 匯出三大功能：交渉用純文字複製、純 Canvas 本機 PNG 證據卡（`fitCanvasText` 防碰撞＋減額率）、`#s=` 純本機分享連結（忽略 `AbortError`） | `preserved` | 零外部 CDN，離線 `offline.html` 完全可執行 |
| PM-11 | T3 wave5 `JP-TAIKYO-CHECK-P3-001`：有殘額卻顯示 `-100%` 時加上 `≈` 近似符號 | `preserved` | 主頁徽章與 PNG 圖卡皆保留 `≈-100%` 保護 |
| PM-12 | T3 wave5 `JP-TAIKYO-CHECK-P3-002`：說明視窗內 `#moreApps` 目錄入口與 `#language` 下拉選單移入 `<dialog>` | `preserved` | 同步保留 `tools/history.mjs` 與 `tools/verify.mjs` 對應豁免檢查 |
| PM-13 | T3 wave5 `#lawReview` 法規覆核提醒橫幅（`reviewDue: "2027-01-01"`，不順延）與 `html data-region="JP"` | `preserved` | `LAW_META` 改由 `calc-descriptor.js` 統一提供（`effectiveFrom: "2020-04-01"` 貼合 `LAW-SPEC.md`，`reviewDue: "2027-01-01"` 誠實保留） |
| PM-14 | Class (A) `JP` 語系豁免（UI `ja` + `en` 回退 `en`；目錄名稱 18 語系完整） | `preserved` | 未動 `locales.js` 與 `tools/directory-names.json` |
| PM-15 | 儲存鍵與 PWA 身分延續（`jp-taikyo-check.language`、`jp-taikyo-check.state.v1`、`#s=`、`manifest.webmanifest` `scope: "./"`、`start_url: "./"`） | `preserved` | 無損讀取既有 v1 狀態與歷史分享連結，通過升級後新增資料再回退演練 |
| PM-16 | Service Worker 雙軌快取（`manual` vs `browser`）與單檔離線 `offline.html` | `preserved` | `sw.js` 補入 `./calc-kit.js` 與 `./calc-descriptor.js`，`offline.html` 重新打包且通過 `fixedHTML` 安全驗證 |
| PM-17 | CommonJS 相容匯出（`{ LAW_META, CATEGORIES, computeSplit, sanitizeState, defaultState }`） | `preserved` | `app.js` 保留原簽名並可選接第 5 參數 `overrideLifeMonths`，底層完全呼叫 `CalculatorKit.createCalculatorEngine(CalculatorDescriptor)` |

> 零功能刪除（0 `dropped`、0 `blocked`）。
