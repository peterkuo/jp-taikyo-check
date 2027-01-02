'use strict';

// Class (A) region-restricted app (JP): complete Japanese (ja) + English (en) UI.
// Unsupported browser languages safely fall back to English ('en').
const messages = {
  "en": {
    "name": "English",
    "appTitle": "Japan Move-Out Check",
    "regionBadge": "JP · MLIT Guidelines",
    "pastTitle": "Version history",
    "pastCurrent": "Current version",
    "pastHint": "Open a fixed version in a new tab with separate settings, or download its HTML file. Your current app stays unchanged.",
    "openPast": "Open",
    "savePast": "Download",
    "pastAll": "Show all versions",
    "pastLoading": "Loading…",
    "pastEmpty": "No earlier versions available.",
    "pastUnavailable": "Connect to the internet and reopen version history to retry.",
    "language": "Language",
    "auto": "Automatic",
    "help": "Help",
    "close": "Close",
    "installApple": "In Safari, tap Share → Add to Home Screen → Add.",
    "installAndroid": "In Chrome, open the ⋮ menu and choose Install or Add to Home screen. Follow the prompts.",
    "download": "Download offline HTML",
    "browserUpdates": "Your browser checks for updates when you open this page.",
    "updates": "To update this installed app, select “Check for updates and install”. The new version takes effect next time you open it.",
    "downloadHelp": "Save the current version as an offline HTML file. This does not update the installed app. Download again for a newer version.",
    "fixedVersion": "The HTML file never updates itself, even online. Download it again for a newer version.",
    "author": "TaiOne sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.",
    "feedback": "Report issue / suggestion / wish",
    "checkUpdate": "Check for updates and install",
    "checking": "Checking…",
    "latest": "Already up to date.",
    "updated": "Update saved. It will apply next time you open the app.",
    "updateFailed": "Update failed. Try again when online.",
    "residencyHeading": "Residency Duration",
    "yearsLabel": "Years",
    "monthsLabel": "Months",
    "preset2y": "2 yr",
    "preset4y": "4 yr",
    "preset6y": "6 yr+",
    "curveTitle": "6-Year MLIT Depreciation Curve (Wallpaper / CF)",
    "curveResidualPrefix": "Residual (6y curve)",
    "curveResidualOneYen": "¥1 residual (6y curve · ≥6 yr)",
    "curveAxisStart": "0y (100%)",
    "curveAxisMid": "3y (50%)",
    "curveAxisEnd": "6y (¥1)",
    "itemsHeading": "Quoted Repair Items",
    "loadSample": "Load Sample",
    "addItem": "Add Item",
    "itemLabelPlaceholder": "Location / note (e.g. Living room wall)",
    "categoryLabel": "Category",
    "causeLabel": "Cause",
    "causeTenant": "Tenant Fault",
    "causeNormal": "Normal Wear 0%",
    "quoteLabel": "Quoted (JPY)",
    "removeItem": "Remove item",
    "tenantPayLabel": "Tenant Share",
    "landlordPayLabel": "Landlord Share",
    "catWallpaper": "Wallpaper / Cloth (6 yr → ¥1 · per wall/㎡)",
    "catCushionFloor": "Cushion Floor / Carpet (6 yr → ¥1)",
    "catFlooring": "Wood Flooring (6y ref. · full repl. by bldg life)",
    "catEquipment6": "AC / Water Heater / Equipment (6 yr → ¥1)",
    "catSink5": "Kitchen Sink / Unit (5 yr → ¥1)",
    "catFixture15": "Toilet / Washbasin (15 yr → ¥1)",
    "catTategu0": "Doors / Screens / Tatami Surface (No depr.)",
    "catCleaning": "House Cleaning (0% default · check special clause)",
    "summaryHeading": "Fair Split Summary",
    "savedRateSuffix": "saved",
    "totalTenantLabel": "Fair Tenant Share",
    "totalLandlordLabel": "Landlord Share / Saved",
    "totalQuotedLabel": "Total Quoted",
    "copySummary": "Copy Dispute Text",
    "exportCard": "Save Card (PNG)",
    "shareLink": "Share Link",
    "resetAll": "Reset",
    "undo": "Undo",
    "toastCopied": "Dispute summary copied.",
    "toastLinkCopied": "Shareable link copied (stored in URL # only).",
    "toastPngSaved": "Summary card PNG downloaded.",
    "toastSampleLoaded": "Sample 3-item quote loaded.",
    "toastReset": "Quote reset.",
    "toastRestored": "Previous quote restored.",
    "toastShareFailed": "Could not copy automatically. Select text or URL manually.",
    "disclaimerTitle": "Local Reference Only — Not Formal Legal Advice",
    "disclaimerBody": "Calculated 100% locally based on Japan MLIT Move-Out Restoration Guidelines (原状回復をめぐるトラブルとガイドライン, 2011 revised / 2020 Civil Code update). Valid special lease clauses (特約) or specific building structures may change the actual split.",
    "helpRuleHeading": "How MLIT Depreciation Works",
    "helpRule1Lead": "Normal wear & tear = 0%:",
    "helpRule1Body": "Sun fading, appliance heat scorching, furniture dents, and pinholes are covered by monthly rent (Landlord 100%).",
    "helpRule2Lead": "6-year linear curve to ¥1:",
    "helpRule2Body": "Even for tenant-caused damage, wallpaper, cushion floor, carpet, and AC depreciate over 6 years (5 yr for sinks, 15 yr for fixtures). After useful life, residual value is ¥1.",
    "helpRule4Lead": "Key negotiation checks (single wall, cleaning & wood floor):",
    "helpRule4Body": "Wallpaper repair is billed per damaged wall/㎡ rather than full room. House cleaning is landlord's duty unless a valid special clause (特約) applies. Partial wood flooring repair has no depreciation, while full replacement follows building useful life.",
    "helpRule3Lead": "100% offline & zero upload:",
    "helpRule3Body": "All quotes stay in this browser. Share links store data only in the URL # fragment.",
    "helpScopeHeading": "Scope (Japan Only)",
    "helpScopeBody": "Designed specifically for residential move-out settlements in Japan (JP) under MLIT guidelines. Full UI is provided in Japanese and English; unsupported languages fall back to English.",
    "clear": "Reset",
    "errorFallback": "Saved data could not be loaded cleanly.",
    "errorReset": "Reset & Reload",
    "shareApp": "Share this app"
  },
  "ja": {
    "name": "日本語",
    "appTitle": "退去原状回復チェッカー",
    "regionBadge": "JP · 国交省ガイドライン準拠試算",
    "pastTitle": "バージョン履歴",
    "pastCurrent": "現在のバージョン",
    "pastHint": "旧版は別のタブで開きます。自動更新はなく、設定は別に保存されます。現在の版には影響しません。HTML ファイルもダウンロードできます。",
    "openPast": "開く",
    "savePast": "ダウンロード",
    "pastAll": "すべてのバージョンを表示",
    "pastLoading": "読み込み中…",
    "pastEmpty": "利用できる旧版はありません。",
    "pastUnavailable": "接続を確認して履歴を開き直してください。",
    "language": "言語",
    "auto": "自動",
    "help": "使い方",
    "close": "閉じる",
    "installApple": "Safari で「共有」→「ホーム画面に追加」→「追加」。",
    "installAndroid": "Chrome で「⋮」をタップし、「インストール」または「ホーム画面に追加」を選んで画面の指示に従います。",
    "download": "オフライン版 HTML を保存",
    "browserUpdates": "ブラウザでは開くたびに更新を確認します。",
    "updates": "インストール版は「更新を確認してインストール」を押したときだけ更新され、次回起動時に反映されます。",
    "downloadHelp": "現在の版をオフライン用 HTML として保存します。インストール版は更新されません。更新後に再度ダウンロードしてください。",
    "fixedVersion": "HTML ファイルはオンラインでも自動更新されません。新版を使うには再度ダウンロードしてください。",
    "author": "TaiOne は「台湾」と響きが似ています。この小さなツールを気に入って、台湾のことも少し好きになってくれたらうれしいです。",
    "feedback": "不具合報告・ご提案・リクエスト",
    "checkUpdate": "更新を確認してインストール",
    "checking": "確認中…",
    "latest": "すでに最新版です。",
    "updated": "新版を保存しました。次回起動時に反映されます。",
    "updateFailed": "更新に失敗しました。通信状況を確認してください。",
    "residencyHeading": "居住期間（経過年数）",
    "yearsLabel": "年",
    "monthsLabel": "ヶ月",
    "preset2y": "2年",
    "preset4y": "4年",
    "preset6y": "6年以上",
    "curveTitle": "6年減価償却カーブ（壁紙クロス・CF等）",
    "curveResidualPrefix": "残存価値（6年基準）",
    "curveResidualOneYen": "残存価値 1円（6年基準・6年以上）",
    "curveAxisStart": "0年 (100%)",
    "curveAxisMid": "3年 (50%)",
    "curveAxisEnd": "6年 (1円)",
    "itemsHeading": "修繕見積りの内訳",
    "loadSample": "サンプル読込",
    "addItem": "項目を追加",
    "itemLabelPlaceholder": "箇所メモ（例：リビング壁紙）",
    "categoryLabel": "対象設備・部位",
    "causeLabel": "損耗区分",
    "causeTenant": "借主過失",
    "causeNormal": "通常損耗 0%",
    "quoteLabel": "請求額（円）",
    "removeItem": "項目を削除",
    "tenantPayLabel": "借主負担目安",
    "landlordPayLabel": "貸主負担目安",
    "catWallpaper": "壁紙・クロス（6年→1円・原則㎡／一面単位）",
    "catCushionFloor": "クッションフロア・カーペット（6年 → 残存1円）",
    "catFlooring": "フローリング（6年参考・全面張替は建物耐用年数）",
    "catEquipment6": "エアコン・給湯器・設備機器（6年 → 残存1円）",
    "catSink5": "流し台・キッチン設備（5年 → 残存1円）",
    "catFixture15": "便器・洗面台等 衛生設備（15年 → 残存1円）",
    "catTategu0": "建具・網戸・ふすま・畳表（経過年数考慮なし）",
    "catCleaning": "ハウスクリーニング・通常清掃（特約確認・原則0%）",
    "summaryHeading": "適正負担額サマリー",
    "savedRateSuffix": "削減",
    "totalTenantLabel": "借主負担の適正目安",
    "totalLandlordLabel": "貸主負担・減額見込",
    "totalQuotedLabel": "請求総額",
    "copySummary": "交渉用文面をコピー",
    "exportCard": "サマリー画像保存 (PNG)",
    "shareLink": "共有リンク",
    "resetAll": "リセット",
    "undo": "元に戻す",
    "toastCopied": "交渉用サマリー文面をコピーしました。",
    "toastLinkCopied": "共有リンクをコピーしました（#以降に保存）。",
    "toastPngSaved": "サマリーカード PNG を保存しました。",
    "toastSampleLoaded": "サンプル見積（3件）を読み込みました。",
    "toastReset": "入力内容をリセットしました。",
    "toastRestored": "直前の入力内容を復元しました。",
    "toastShareFailed": "自動コピーできませんでした。URLまたは文面を手動で選択してください。",
    "disclaimerTitle": "本機限定の参考試算（非公式・法的助言ではありません）",
    "disclaimerBody": "本ツールは国土交通省「原状回復をめぐるトラブルとガイドライン」（再改訂版・2020年民法改正対応）に基づく本機限定の参考試算であり、正式な法律・税務意見ではありません。有効な特約（ハウスクリーニング等）やフローリング全面張替の建物耐用年数基準が適用される場合は契約内容が優先されます。",
    "helpRuleHeading": "国交省ガイドラインの基本ルール",
    "helpRule1Lead": "通常損耗・経年変化は 0%：",
    "helpRule1Body": "日焼け・電気ヤケ・家具跡・画鋲穴などは毎月の家賃に含まれており、原則として貸主100%負担です。",
    "helpRule2Lead": "壁紙・CF等は6年で残存価値1円：",
    "helpRule2Body": "故意・過失がある場合でも、経過年数に応じた直線償却（流し台5年・衛生設備15年）となり、新品全額の負担は不要です。",
    "helpRule4Lead": "交渉時の重要ポイント（壁紙一面・清掃費・フローリング）：",
    "helpRule4Body": "壁紙は全室ではなく原則「損傷した一面（㎡単位）」での精算です。ハウスクリーニングは有効な特約がない限り貸主負担（0%）が原則です。フローリングは部分補修では償却せず、全面張替時は建物構造の耐用年数を目安とします。",
    "helpRule3Lead": "完全ローカル動作・送信ゼロ：",
    "helpRule3Body": "入力内容はブラウザ内にのみ保存され、共有リンクも URL の # 以降のみに保持されます。",
    "helpScopeHeading": "適用範囲（日本国内制度向け）",
    "helpScopeBody": "本アプリは日本国内の賃貸住宅退去精算（JP）専用です。UIは日本語・英語のみ提供し、その他言語では英語へフォールバックします。",
    "clear": "リセット",
    "errorFallback": "保存データの読み込み中にエラーが発生しました。",
    "errorReset": "初期化して再読み込み",
    "shareApp": "このアプリを共有"
  }
};

function matchLanguage(tag) {
  if (!tag || typeof tag !== 'string') return null;
  const clean = tag.trim().toLowerCase();
  if (clean === 'ja' || clean.startsWith('ja-')) return 'ja';
  if (clean === 'en' || clean.startsWith('en-')) return 'en';
  return null;
}

function detectLanguage(list, single) {
  const primary = Array.isArray(list) && list.length ? list[0] : single;
  return matchLanguage(primary) || 'en';
}


/* taione-share-result-i18n */
;(function(){
  var _sr = {"en":{"shareResult":"Share Result","shareCopied":"Result & link copied"},"zh-TW":{"shareResult":"分享結果","shareCopied":"已複製試算結果與連結"},"zh-HK":{"shareResult":"分享結果","shareCopied":"已複製試算結果與連結"},"zh-CN":{"shareResult":"分享结果","shareCopied":"已复制试算结果与链接"},"ja":{"shareResult":"結果を共有","shareCopied":"試算結果とリンクをコピーしました"},"ko":{"shareResult":"결과 공유","shareCopied":"계산 결과와 링크를 복사했습니다"},"de":{"shareResult":"Ergebnis teilen","shareCopied":"Ergebnis & Link kopiert"},"fr":{"shareResult":"Partager le résultat","shareCopied":"Résultat et lien copiés"},"es":{"shareResult":"Compartir resultado","shareCopied":"Resultado y enlace copiados"},"pt":{"shareResult":"Compartilhar resultado","shareCopied":"Resultado e link copiados"},"it":{"shareResult":"Condividi risultato","shareCopied":"Risultato e link copiati"},"nl":{"shareResult":"Resultaat delen","shareCopied":"Resultaat en link gekopieerd"},"sv":{"shareResult":"Dela resultat","shareCopied":"Resultat och länk kopierade"},"da":{"shareResult":"Del resultat","shareCopied":"Resultat og link kopieret"},"nb":{"shareResult":"Del resultat","shareCopied":"Resultat og lenke kopiert"},"no":{"shareResult":"Del resultat","shareCopied":"Resultat og lenke kopiert"},"pl":{"shareResult":"Udostępnij wynik","shareCopied":"Skopiowano wynik i link"},"ar":{"shareResult":"مشاركة النتيجة","shareCopied":"تم نسخ النتيجة والرابط"},"hi":{"shareResult":"परिणाम साझा करें","shareCopied":"परिणाम और लिंक कॉपी किए गए"},"id":{"shareResult":"Bagikan Hasil","shareCopied":"Hasil & tautan disalin"},"ms":{"shareResult":"Kongsi Hasil","shareCopied":"Hasil & pautan disalin"},"th":{"shareResult":"แชร์ผลลัพธ์","shareCopied":"คัดลอกผลลัพธ์และลิงก์แล้ว"},"vi":{"shareResult":"Chia sẻ kết quả","shareCopied":"Đã sao chép kết quả và liên kết"},"fil":{"shareResult":"Ibahagi ang Resulta","shareCopied":"Nakopya ang resulta at link"},"ru":{"shareResult":"Поделиться","shareCopied":"Результат и ссылка скопированы"},"tr":{"shareResult":"Sonucu Paylaş","shareCopied":"Sonuç ve bağlantı kopyalandı"},"bn":{"shareResult":"ফলাফল শেয়ার করুন","shareCopied":"ফলাফল ও লিঙ্ক কপি হয়েছে"}};
  if (typeof messages === 'object' && messages) {
    for (var _k in messages) {
      if (!Object.prototype.hasOwnProperty.call(messages, _k)) continue;
      var _t = _sr[_k] || _sr[_k.split('-')[0]] || _sr.en;
      var _o = messages[_k];
      if (!_o || typeof _o !== 'object') continue;
      var _add = {};
      if (!_o.shareResult) _add.shareResult = _t.shareResult;
      if (!_o.shareCopied) _add.shareCopied = _t.shareCopied;
      if (Object.keys(_add).length) {
        if (Object.isExtensible(_o)) Object.assign(_o, _add);
        else if (Object.isExtensible(messages)) messages[_k] = Object.freeze(Object.assign({}, _o, _add));
      }
    }
  }
})();
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { messages, matchLanguage, detectLanguage };
}
