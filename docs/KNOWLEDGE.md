# jp-taikyo-check 專案知識庫

> 最後壓縮日期：2026-12-25
> 本檔為 `jp-taikyo-check` 專案專屬知識（純標準 Markdown、隨專案 Git 保存；壓縮後建議 ≤ 150 行）。完整規則見 `../webapp-kit/docs/KNOWLEDGE.md`。

## ⚠️ 待裁決衝突／待確認是否過時

（目前無）

## 🎯 第一層：願景、憲法與真人原話（神聖不可動區）

> 僅在使用者明確拍板後才可增修或廢止；壓縮時不得自動刪除或改寫。任何 AI 接手前必先完整閱讀此區。

### 專案願景與「為什麼要做」
- 讓日本租屋族在退租面對管理公司原狀回復報價單時，能於 100% 本機離線環境下，依國交省（MLIT）6 年折舊曲線（滿 6 年残存価値 1 円）與通常損耗 0% 原則快速算出合理分攤額，並一鍵匯出談判摘要卡。

### 🏛️ 不可動憲法原則
- **(A) 類硬地區限定（`JP`）**：適用日本國土交通省ガイドライン；UI 僅做 `ja`＋`en`，其他語系安全回退 `en`，`tools/directory-names.json` 維持 18 語系。
- **100% 本機零上傳與離線單檔完整可用**：零執行期 CDN，分享連結僅把資料放在 URL `#` fragment，絕不送出個人報價至任何伺服器或統計。
- **明確法規免責**：結果區與「？」頁面必須明示「僅供本機試算參考，非正式法律／稅務意見」及所依國交省指南與特約例外。
- **極簡工具品味（TASTE）**：無印良品低彩度風格、零廉價 emoji 按鈕、等寬數字防抖動、危險重設附 Undo。

### 🗣️ 真人關鍵原話摘錄
- `2026-12-25`：「Calculates legally fair tenant vs landlord repair split based on MLIT (国交省) guidelines including 6-year wallpaper/flooring depreciation curve (residual value 1 JPY after 6 years) with exportable dispute summary card.」

## 💡 第二層：給人看的技術真相與決策依據（消滅 AI 黑盒）

- **為何 `app.js` 嚴禁 `href =`、`src =`、`location.reload()` 或 `localStorage.clear()`**：`offline.html` 與 `history.mjs` 歷史封存檢查會掃描所有內嵌腳本，禁止網路／重載與非白名單儲存呼叫；因此圖片 PNG 下載改用 `a.setAttribute('href', dataUrl)`，復原重置直接更新記憶體狀態並重繪，不呼叫 `location.reload()`。
- **為何暫不納入複雜建物結構（木造22年/RC47年）全面折舊**：80/20 首屏克制取捨，主界面以最常見的 6 年（壁紙／CF／フローリング目安／設備）、5 年（流理台）、15 年（衛浴）與無折舊（建具・網戸・畳表）覆蓋絕大多數退租爭議；特殊建物耐用年數與有効特約於免責聲明提示。
- **為何 `app.js` 仍保留字面值 `LAW_META` 物件而非展開 `DESC.LAW_META`**：`calculator-kit` 同位取代後公式與分類常數已完全由 `calc-descriptor.js` 單一來源驅動，但共用庫 `stability-lint.mjs` 以靜態正則檢查字面欄位；因此保留鏡像字面值並由 `tools/verify.mjs` 逐欄斷言與 `descriptor.json` 100% 一致（零漂移）。

## ⭐ 第三層：核心決策與踩坑解法（按重要度排序）

### 關鍵決策（為何這樣做）
- **2026-12-25｜PNG 卡片匯出採純 Canvas 本機繪製**：不引入任何外部字型或 html2canvas 套件，維持零外部依賴與 `offline.html` 完全可執行。
- **2026-12-25｜`v001 · Beta` 呈現方式**：`version.js` 保持標準 `const RELEASE = 'v001';` 供 `sw.js`／`publish.mjs` 機器解析，頁首由 HTML/CSS 緊接顯示 `· Beta by TaiOne`。

### 踩坑與解法（防重踩）
- **2026-12-25｜`history.mjs` 與 `verify.mjs` 離線檢查 `/(?:href|src)\s*=/i`**：JS 內若寫 `a.href = url` 會被誤判為含外部連結屬性，須統一改用 `a.setAttribute('href', url)`。`[promote:global]`
- **2027-01-01｜`calculator-kit` `descriptor.json` 之 `$p.*` 數值參數若直接經 `logic.if` 回傳會保持字串型別**：在 `batch-regression.mjs` 的 `field` 嚴格 `deepStrictEqual` 比對會因 `'1' !== 1` 失敗。解法是先以 `round.clamp` 節點轉型為 `BigInt`（如 `residualFloorInt`、`bpsScaleInt`）再接入 `logic.if`。`[promote:global]`
- **2027-01-01｜舊版 JS `Math.round(quote * ((life - m) / life))` 具 IEEE-754 半整數浮點偏差**：改由 `calculator-kit` `math.mulDivRound(..., 'HALF_UP')` 以 BigInt 精確有理數運算消除（例：`¥90`、`26m/72m` 由 `57` 修正為 `58`）。
- **2027-01-01｜`.meta-line` 使用 `inline-flex; gap: 0` 會吞掉子標籤前後空白**：導致 `v004· Betaby TaiOne`，須加 `gap: 0.3em`。

### 🚫 故意不做／已否決方案（Anti-Patterns）
- **2026-12-25｜不做硬翻 18 語系產品內文 UI**：屬 (A) 類日本法規工具，硬翻 18 語系易產生錯誤法律術語，依 `languages.md` 豁免條款僅做 `ja` + `en`。

## 📥 第四層：近期討論收件區（待壓縮）

（目前無）
