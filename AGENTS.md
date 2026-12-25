# jp-taikyo-check 專案規則

此為獨立的 GitHub Pages Web App。先讀全域指示指定的共用庫，或相鄰的 `../webapp-kit/AGENTS.md` 及其共用章節。無法存取時，讀 [完整規則快照](docs/WEBAPP-RULES.md)。本專案的具體例外優先。用繁體中文溝通。

- 每次施工先依共用開工流程檢查規範更新，再按固定順序查本專案的 `README.md`、`docs/HANDOFF.md`、`docs/KNOWLEDGE.md`（**必先完整讀完第一層「願景／憲法／真人原話」與第二層「給人看的技術真相」，絕不擅改真人原話與憲法**）、`docs/RIGHTS.md` 和 Git 工作區。
- App 交付內容修改後先核對 `origin/main`，第一次預覽前執行 `node tools/prepare-preview.mjs` 編下一版並建置單檔，再跑 `node --test tools/verify.mjs`、共用庫 `stability-lint.mjs jp-taikyo-check` 與 `stability-smoke.mjs jp-taikyo-check`，確認離線檔與來源同步。
- 本專案屬 **(A) 類硬法規／硬格式地區限定 App**，地區代碼為 `JP`（公開清單 `webApps` 需標記 `data-region="JP"`）。

## 本專案特有需求與已核准例外

1. **地區與語系豁免（Class A · `JP`）**：
   - 依 `../webapp-kit/languages.md`「(A) 類硬地區限定 App 免硬翻 18 語系 UI 豁免條款」，產品內文 UI 僅維護目標國主語系 **`ja`（日本語）** 與 **`en`（English）**，其餘語系透過 `matchLanguage` / `detectLanguage` 安全回退至 `en`。
   - 公開清單用的 `tools/directory-names.json` 仍完整填齊全部 18 語系簡短名稱並註明適用日本（`JP`）。
2. **現行發布狀態標記**：首版採 `v001 · Beta`（`version.js` 維持 `const RELEASE = 'v001';`，頁首顯示 `v001 · Beta by TaiOne`）。轉正移除 `Beta` 前須通過 5 角色黑盒假人驗貨（Persona QA）。
3. **法規免責與依據**：所有計算皆基於日本國土交通省「原状回復をめぐるトラブルとガイドライン」（再改訂版／2020 民法改正對應），主頁結果區與「？」說明頁均須保留「僅供本機試算參考，非正式法律意見」與特約優先提示。
