'use strict';

// Single-engine adapter: formulas, statutory constants & LAW_META live in calc-descriptor.js + calc-kit.js.
const CK = (typeof module !== 'undefined' && module.exports)
  ? require('./calc-kit.js')
  : (typeof globalThis !== 'undefined' ? globalThis.CalculatorKit : null);
const DESC = (typeof module !== 'undefined' && module.exports)
  ? require('./calc-descriptor.js')
  : (typeof globalThis !== 'undefined' ? globalThis.CalculatorDescriptor : null);

if (!CK || !DESC) {
  throw new Error('jp-taikyo-check: calc-kit.js and calc-descriptor.js must be loaded before app.js');
}

const calcEngine = CK.createCalculatorEngine(DESC);
const LAW_META = Object.freeze({
  region: "JP",
  taxYear: "2020-2026",
  effectiveFrom: "2020-04-01",
  effectiveTo: "2026-12-31",
  reviewDue: "2027-01-01",
  authority: "国土交通省 (MLIT)",
  officialUrl: "https://www.mlit.go.jp/jutakukentiku/house/jutakukentiku_house_tk3_000020.html",
  timeZone: "Asia/Tokyo"
});

const CATEGORY_LABEL_KEYS = Object.freeze({
  wallpaper:     'catWallpaper',
  cushion_floor: 'catCushionFloor',
  flooring:      'catFlooring',
  equipment_6y:  'catEquipment6',
  sink_5y:       'catSink5',
  fixture_15y:   'catFixture15',
  tategu_0y:     'catTategu0',
  cleaning:      'catCleaning'
});

const PARAM_CATEGORIES = DESC.params.jp2020.categories;
const CATEGORIES = Object.freeze(
  Object.fromEntries(
    Object.entries(CATEGORY_LABEL_KEYS).map(([cid, labelKey]) => [
      cid,
      Object.freeze({
        lifeMonths: Number(PARAM_CATEGORIES[cid].lifeMonths),
        mode: PARAM_CATEGORIES[cid].mode,
        labelKey
      })
    ])
  )
);

function evaluateSplit(quoteInput, totalMonthsInput, categoryId, cause, overrideLifeMonthsInput) {
  const safeQuote = Math.max(0, Math.min(99999999, Math.round(Number(quoteInput) || 0)));
  const safeMonths = Math.max(0, Math.min(720, Math.round(Number(totalMonthsInput) || 0)));
  const safeOverride = Math.max(0, Math.min(600, Math.round(Number(overrideLifeMonthsInput) || 0)));
  const safeCat = Object.hasOwn(CATEGORIES, categoryId) ? categoryId : 'wallpaper';
  const safeCause = cause === 'normal' ? 'normal' : 'tenant';

  return calcEngine.evaluate(
    {
      replacementCostJpy: String(safeQuote),
      occupancyMonths: String(safeMonths),
      category: safeCat,
      cause: safeCause,
      overrideLifeMonths: String(safeOverride)
    },
    { evaluationDate: LAW_META.effectiveFrom }
  );
}

function computeSplit(quoteInput, totalMonthsInput, categoryId, cause, overrideLifeMonthsInput) {
  const safeQuote = Math.max(0, Math.min(99999999, Math.round(Number(quoteInput) || 0)));
  const safeCat = Object.hasOwn(CATEGORIES, categoryId) ? categoryId : 'wallpaper';
  const safeCause = cause === 'normal' ? 'normal' : 'tenant';
  const evalRes = evaluateSplit(safeQuote, totalMonthsInput, safeCat, safeCause, overrideLifeMonthsInput);

  if (!evalRes || !evalRes.actionsAllowed || !evalRes.snapshot) {
    return {
      quote: safeQuote,
      tenant: 0,
      landlord: safeQuote,
      ratio: 0,
      pastLife: false,
      mode: CATEGORIES[safeCat].mode,
      lifeMonths: CATEGORIES[safeCat].lifeMonths
    };
  }

  const out = evalRes.snapshot.outputs;
  const quote = Number(out.quoteJpy);
  const tenant = Number(out.tenantLiabilityJpy);
  const landlord = Number(out.landlordShareJpy);
  const lifeMonths = Number(out.effectiveLifeMonths);
  const remainingMonths = Number(out.remainingMonths);
  const pastLife = Boolean(out.pastLife);
  const mode = String(out.resultMode);

  let ratio = 0;
  if (quote > 0 && safeCause !== 'normal') {
    if (mode === 'cleaning_clause' || mode === 'fixed') ratio = 1;
    else if (!pastLife && lifeMonths > 0) ratio = remainingMonths / lifeMonths;
  }

  return { quote, tenant, landlord, ratio, pastLife, mode, lifeMonths };
}

function defaultState() {
  return {
    schemaVersion: 1,
    years: 3,
    months: 0,
    items: [
      { id: 1, label: '', category: 'wallpaper', cause: 'tenant', quote: 45000 }
    ]
  };
}

function sampleState(lang) {
  const isJa = lang === 'ja';
  return {
    schemaVersion: 1,
    years: 4,
    months: 2,
    items: [
      { id: 1, label: isJa ? 'リビング壁紙（タバコ・傷）' : 'Living room wallpaper (damage)', category: 'wallpaper', cause: 'tenant', quote: 68000 },
      { id: 2, label: isJa ? '日焼け・家具跡のクロス変色' : 'Sun fading & furniture dents', category: 'wallpaper', cause: 'normal', quote: 32000 },
      { id: 3, label: isJa ? '脱衣所クッションフロア' : 'Washroom cushion floor', category: 'cushion_floor', cause: 'tenant', quote: 24000 }
    ]
  };
}

function sanitizeState(raw) {
  const base = defaultState();
  if (!raw || typeof raw !== 'object') return base;
  const years = Math.max(0, Math.min(50, Math.round(Number(raw.years) || 0)));
  const months = Math.max(0, Math.min(11, Math.round(Number(raw.months) || 0)));
  const items = [];
  if (Array.isArray(raw.items)) {
    let nextId = 1;
    for (const row of raw.items.slice(0, 30)) {
      if (!row || typeof row !== 'object') continue;
      const category = Object.hasOwn(CATEGORIES, row.category) ? row.category : 'wallpaper';
      const cause = row.cause === 'normal' ? 'normal' : 'tenant';
      const quote = Math.max(0, Math.min(99999999, Math.round(Number(row.quote) || 0)));
      const label = typeof row.label === 'string' ? row.label.slice(0, 80) : '';
      items.push({ id: nextId++, label, category, cause, quote });
    }
  }
  return {
    schemaVersion: 1,
    years,
    months,
    items: items.length ? items : base.items
  };
}

if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  const el = id => document.getElementById(id);
  const langStorageKey = 'jp-taikyo-check.language';
  const stateStorageKey = 'jp-taikyo-check.state.v1';
  const languageSelect = el('language');
  const dialog = document.querySelector('dialog');
  const yenFmt = new Intl.NumberFormat('ja-JP');
  const formatYen = n => '¥' + yenFmt.format(Math.max(0, Math.round(n)));

  let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
  try { choice ||= matchLanguage(localStorage.getItem(langStorageKey)); } catch {}
  el('version').textContent = RELEASE;
  languageSelect.add(new Option('', 'auto'));
  for (const [code, text] of Object.entries(messages)) {
    languageSelect.add(new Option(text.name, code));
  }

  let state = defaultState();
  let undoBackup = null;
  let toastTimer = null;
  let nextRowId = 10;

  function loadInitialState() {
    // Check #s= share fragment first (non-destructive, never sent to server)
    const hash = location.hash || '';
    const match = /^#s=([A-Za-z0-9_-]+)$/.exec(hash);
    if (match) {
      try {
        const b64 = match[1].replaceAll('-', '+').replaceAll('_', '/');
        const bin = atob(b64);
        const bytes = Uint8Array.from(bin, c => c.charCodeAt(0));
        const decoded = JSON.parse(new TextDecoder().decode(bytes));
        state = sanitizeState(decoded);
        nextRowId = state.items.reduce((m, r) => Math.max(m, r.id), 0) + 1;
        return;
      } catch { /* fall back to saved storage */ }
    }
    try {
      const saved = localStorage.getItem(stateStorageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        state = sanitizeState(parsed);
        nextRowId = state.items.reduce((m, r) => Math.max(m, r.id), 0) + 1;
      }
    } catch {
      state = defaultState();
    }
  }

  function persistState() {
    try {
      localStorage.setItem(stateStorageKey, JSON.stringify(state));
    } catch {}
  }

  function currentLang() {
    return choice || detectLanguage(navigator.languages, navigator.language);
  }

  function showToast(msg, showUndo) {
    const bar = el('toastBar');
    const msgEl = el('toastMsg');
    const undoBtn = el('undoReset');
    if (!bar || !msgEl || !undoBtn) return;
    msgEl.textContent = msg;
    undoBtn.hidden = !showUndo;
    bar.hidden = false;
    try { if (typeof bar.showPopover === 'function') bar.showPopover(); } catch {}
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      try { if (typeof bar.hidePopover === 'function') bar.hidePopover(); } catch {}
      bar.hidden = true;
      undoBtn.hidden = true;
      undoBackup = null;
    }, showUndo ? 5000 : 1800);
  }

  function snapshotState() {
    return { schemaVersion: 1, years: state.years, months: state.months, items: state.items.map(x => ({ ...x })) };
  }

  function totalMonths() {
    return state.years * 12 + state.months;
  }

  function renderCurve() {
    const m = totalMonths();
    const t = messages[currentLang()];
    const readout = el('curveReadout');
    if (m >= 72) {
      readout.textContent = t.curveResidualOneYen;
    } else {
      const pct = ((72 - m) / 72) * 100;
      readout.textContent = `${t.curveResidualPrefix} ${pct.toFixed(1)}%`;
    }
    const clamped = Math.min(96, Math.max(0, m));
    const x = 28 + (clamped / 96) * (342 - 28);
    const y = clamped >= 72 ? 85 : 14 + (clamped / 72) * (85 - 14);
    const dot = el('curveDot');
    const guide = el('curveGuide');
    if (dot) {
      dot.setAttribute('cx', x.toFixed(2));
      dot.setAttribute('cy', y.toFixed(2));
    }
    if (guide) {
      guide.setAttribute('x1', x.toFixed(2));
      guide.setAttribute('x2', x.toFixed(2));
    }
    const p2 = el('preset2y'), p4 = el('preset4y'), p6 = el('preset6y');
    if (p2) p2.setAttribute('aria-pressed', String(state.years === 2 && state.months === 0));
    if (p4) p4.setAttribute('aria-pressed', String(state.years === 4 && state.months === 0));
    if (p6) p6.setAttribute('aria-pressed', String(state.years === 6 && state.months === 0));
  }

  function basisText(res, t, lang) {
    if (res.quote === 0) return lang === 'ja' ? '請求額 ¥0' : '¥0 quoted';
    if (res.mode === 'cleaning_normal') return lang === 'ja' ? '通常清掃・特約なければ貸主負担 (0%)' : 'Normal cleaning (0% unless valid clause)';
    if (res.mode === 'cleaning_clause') return lang === 'ja' ? '有効な特約・汚損あり (100%)' : 'Special clause / heavy dirt (100%)';
    if (res.mode === 'normal') return lang === 'ja' ? '通常損耗・経年変化 (借主 0%)' : 'Normal wear (Tenant 0%)';
    if (res.mode === 'fixed') return lang === 'ja' ? '経過年数考慮なし (100%)' : 'No depreciation (100%)';
    const lifeYr = Math.round(res.lifeMonths / 12);
    if (res.pastLife) {
      return lang === 'ja' ? `${lifeYr}年超 · 残存価値 1円` : `>${lifeYr} yr · ¥1 residual`;
    }
    const pct = (res.ratio * 100).toFixed(1);
    return lang === 'ja' ? `${lifeYr}年償却 · 残存 ${pct}%` : `${lifeYr}y curve · ${pct}% left`;
  }

  function computeAll() {
    const m = totalMonths();
    let totalQuoted = 0;
    let totalTenant = 0;
    let totalLandlord = 0;
    const rows = state.items.map(item => {
      const res = computeSplit(item.quote, m, item.category, item.cause);
      totalQuoted += res.quote;
      totalTenant += res.tenant;
      totalLandlord += res.landlord;
      return { item, res };
    });
    return { rows, totalQuoted, totalTenant, totalLandlord };
  }

  function renderSummary() {
    const { rows, totalQuoted, totalTenant, totalLandlord } = computeAll();
    const lang = currentLang();
    const t = messages[lang];
    el('totalTenant').textContent = formatYen(totalTenant);
    el('totalLandlord').textContent = formatYen(totalLandlord);
    el('totalQuoted').textContent = formatYen(totalQuoted);
    const badge = el('savedRateBadge');
    if (badge) {
      if (totalQuoted > 0 && totalLandlord > 0) {
        const pct = Math.round((totalLandlord / totalQuoted) * 100);
        badge.textContent = `${pct === 100 && totalTenant > 0 ? "≈" : ""}-${pct}% ${t.savedRateSuffix}`;
        badge.hidden = false;
      } else {
        badge.hidden = true;
      }
    }

    for (const { item, res } of rows) {
      const rowNode = el('itemsList').querySelector(`[data-item-id="${item.id}"]`);
      if (!rowNode) continue;
      const tenantEl = rowNode.querySelector('[data-role="tenant"]');
      const landlordEl = rowNode.querySelector('[data-role="landlord"]');
      const basisEl = rowNode.querySelector('[data-role="basis"]');
      if (tenantEl) tenantEl.textContent = `${t.tenantPayLabel}: ${formatYen(res.tenant)}`;
      if (landlordEl) landlordEl.textContent = `${t.landlordPayLabel}: ${formatYen(res.landlord)}`;
      if (basisEl) basisEl.textContent = basisText(res, t, lang);
    }
  }

  function renderItems() {
    const container = el('itemsList');
    const lang = currentLang();
    const t = messages[lang];
    container.replaceChildren();

    for (const item of state.items) {
      const row = document.createElement('div');
      row.className = 'item-row';
      row.dataset.itemId = String(item.id);

      const top = document.createElement('div');
      top.className = 'item-top';

      const labelInput = document.createElement('input');
      labelInput.type = 'text';
      labelInput.value = item.label;
      labelInput.placeholder = t.itemLabelPlaceholder;
      labelInput.setAttribute('aria-label', t.itemLabelPlaceholder);
      labelInput.dataset.field = 'label';

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'item-remove';
      delBtn.setAttribute('aria-label', t.removeItem);
      delBtn.dataset.action = 'remove';
      delBtn.disabled = state.items.length <= 1;
      const delSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      delSvg.setAttribute('width', '16');
      delSvg.setAttribute('height', '16');
      delSvg.setAttribute('viewBox', '0 0 24 24');
      delSvg.setAttribute('fill', 'none');
      delSvg.setAttribute('stroke', 'currentColor');
      delSvg.setAttribute('stroke-width', '2');
      delSvg.setAttribute('stroke-linecap', 'round');
      delSvg.setAttribute('aria-hidden', 'true');
      const p1 = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      p1.setAttribute('x1', '18'); p1.setAttribute('y1', '6'); p1.setAttribute('x2', '6'); p1.setAttribute('y2', '18');
      const p2 = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      p2.setAttribute('x1', '6'); p2.setAttribute('y1', '6'); p2.setAttribute('x2', '18'); p2.setAttribute('y2', '18');
      delSvg.append(p1, p2);
      delBtn.append(delSvg);

      top.append(labelInput, delBtn);

      const fields = document.createElement('div');
      fields.className = 'item-fields';

      const catWrap = document.createElement('label');
      catWrap.className = 'field-stack';
      const catSpan = document.createElement('span');
      catSpan.textContent = t.categoryLabel;
      const catSel = document.createElement('select');
      catSel.dataset.field = 'category';
      for (const [cid, cmeta] of Object.entries(CATEGORIES)) {
        catSel.add(new Option(t[cmeta.labelKey], cid));
      }
      catSel.value = item.category;
      catWrap.append(catSpan, catSel);

      const causeWrap = document.createElement('div');
      causeWrap.className = 'field-stack';
      const causeSpan = document.createElement('span');
      causeSpan.textContent = t.causeLabel;
      const causeGroup = document.createElement('div');
      causeGroup.className = 'cause-toggle';
      causeGroup.setAttribute('role', 'group');
      causeGroup.setAttribute('aria-label', t.causeLabel);
      for (const [val, text] of [['tenant', t.causeTenant], ['normal', t.causeNormal]]) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'cause-btn';
        btn.dataset.action = 'cause';
        btn.dataset.cause = val;
        btn.setAttribute('aria-pressed', String(item.cause === val));
        btn.textContent = text;
        causeGroup.append(btn);
      }
      causeWrap.append(causeSpan, causeGroup);

      const quoteWrap = document.createElement('label');
      quoteWrap.className = 'field-stack';
      const quoteSpan = document.createElement('span');
      quoteSpan.textContent = t.quoteLabel;
      const quoteInput = document.createElement('input');
      quoteInput.type = 'number';
      quoteInput.min = '0';
      quoteInput.max = '99999999';
      quoteInput.step = '1';
      quoteInput.inputMode = 'numeric';
      quoteInput.value = String(item.quote);
      quoteInput.dataset.field = 'quote';
      quoteWrap.append(quoteSpan, quoteInput);

      fields.append(catWrap, causeWrap, quoteWrap);

      const resultRow = document.createElement('div');
      resultRow.className = 'item-result';
      const splitDiv = document.createElement('div');
      splitDiv.className = 'item-split';
      const tenantStrong = document.createElement('strong');
      tenantStrong.className = 'item-tenant';
      tenantStrong.dataset.role = 'tenant';
      const landlordSpan = document.createElement('span');
      landlordSpan.dataset.role = 'landlord';
      splitDiv.append(tenantStrong, landlordSpan);
      const basisSpan = document.createElement('span');
      basisSpan.className = 'item-basis';
      basisSpan.dataset.role = 'basis';
      resultRow.append(splitDiv, basisSpan);

      row.append(top, fields, resultRow);
      container.append(row);
    }
    renderSummary();
  }

  function syncDurationInputs() {
    el('yearsInput').value = String(state.years);
    el('monthsInput').value = String(state.months);
    renderCurve();
    renderSummary();
  }

  function translate() {
    const code = currentLang();
    const t = messages[code];
    document.documentElement.lang = code;
    document.documentElement.dir = 'ltr';
    document.title = t.appTitle;
    languageSelect.options[0].textContent = t.auto;
    languageSelect.value = choice || 'auto';
    for (const id of ['language', 'help', 'close']) {
      el(id).setAttribute('aria-label', t[id]);
    }
    for (const node of document.querySelectorAll('[data-text]')) {
      const key = node.dataset.text;
      if (Object.hasOwn(t, key)) node.textContent = t[key];
    }
    const fb = el('feedback');
    if (fb) {
      const ver = typeof RELEASE === 'string' ? RELEASE : '';
      const params = new URLSearchParams({ app: 'jp-taikyo-check', v: ver, lang: code });
      fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
    }
    renderCurve();
    renderItems();
  }

  async function copyTextSafe(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {}
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.append(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }

  function buildDisputeText() {
    const lang = currentLang();
    const t = messages[lang];
    const { rows, totalQuoted, totalTenant, totalLandlord } = computeAll();
    const dur = lang === 'ja' ? `${state.years}年${state.months}ヶ月` : `${state.years} yr ${state.months} mo`;
    const lines = [];
    if (lang === 'ja') {
      lines.push('【退去時原状回復費用のご確認（国交省ガイドライン基準試算）】');
      lines.push(`居住期間：${dur}`);
      lines.push('');
      rows.forEach(({ item, res }, idx) => {
        const name = item.label.trim() || t[CATEGORIES[item.category].labelKey];
        lines.push(`${idx + 1}. ${name}`);
        lines.push(`   請求額 ${formatYen(res.quote)} → 借主負担目安 ${formatYen(res.tenant)} / 貸主負担 ${formatYen(res.landlord)}（${basisText(res, t, lang)}）`);
      });
      lines.push('');
      lines.push(`合計：請求総額 ${formatYen(totalQuoted)} / 借主負担目安 ${formatYen(totalTenant)} / 減額見込 ${formatYen(totalLandlord)}`);
      lines.push('※国土交通省「原状回復をめぐるトラブルとガイドライン」に基づく試算メモ');
    } else {
      lines.push('[Move-Out Restoration Split Summary — MLIT Guideline Estimate]');
      lines.push(`Residency: ${dur}`);
      lines.push('');
      rows.forEach(({ item, res }, idx) => {
        const name = item.label.trim() || t[CATEGORIES[item.category].labelKey];
        lines.push(`${idx + 1}. ${name}`);
        lines.push(`   Quoted ${formatYen(res.quote)} -> Tenant ${formatYen(res.tenant)} / Landlord ${formatYen(res.landlord)} (${basisText(res, t, lang)})`);
      });
      lines.push('');
      lines.push(`Total: Quoted ${formatYen(totalQuoted)} / Tenant Share ${formatYen(totalTenant)} / Saved ${formatYen(totalLandlord)}`);
      lines.push('* Local reference estimate per Japan MLIT Guidelines');
    }
    return lines.join('\n');
  }

  function fitCanvasText(ctx, text, maxWidth) {
    if (ctx.measureText(text).width <= maxWidth) return text;
    let lo = 0;
    let hi = text.length;
    while (lo < hi) {
      const mid = Math.ceil((lo + hi) / 2);
      if (ctx.measureText(text.slice(0, mid) + '…').width <= maxWidth) lo = mid;
      else hi = mid - 1;
    }
    return text.slice(0, Math.max(1, lo)) + '…';
  }

  function exportSummaryPng() {
    const lang = currentLang();
    const t = messages[lang];
    const { rows, totalQuoted, totalTenant, totalLandlord } = computeAll();
    const width = 880;
    const headerH = 148;
    const rowH = 68;
    const footerH = 160;
    const height = headerH + rows.length * rowH + footerH;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#f5f3ec';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#fffef9';
    ctx.fillRect(28, 28, width - 56, height - 56);
    ctx.strokeStyle = '#dcdbd0';
    ctx.lineWidth = 2;
    ctx.strokeRect(28, 28, width - 56, height - 56);

    ctx.fillStyle = '#345747';
    ctx.fillRect(28, 28, width - 56, 10);

    ctx.fillStyle = '#2c382f';
    ctx.font = 'bold 28px system-ui, sans-serif';
    ctx.fillText(t.appTitle, 56, 80, width - 112);

    ctx.fillStyle = '#59655c';
    ctx.font = '18px system-ui, sans-serif';
    const durText = lang === 'ja'
      ? `居住期間: ${state.years}年${state.months}ヶ月  |  ${t.regionBadge}`
      : `Residency: ${state.years}y ${state.months}m  |  ${t.regionBadge}`;
    ctx.fillText(durText, 56, 114, width - 112);

    let y = headerH;
    rows.forEach(({ item, res }, idx) => {
      ctx.fillStyle = idx % 2 === 0 ? '#f5f3ec' : '#fffef9';
      ctx.fillRect(52, y, width - 104, rowH - 8);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#345747';
      ctx.font = 'bold 20px system-ui, sans-serif';
      const rightTop = `${t.tenantPayLabel}: ${formatYen(res.tenant)}`;
      const rightTopW = ctx.measureText(rightTop).width;
      ctx.fillText(rightTop, width - 68, y + 27);

      ctx.fillStyle = '#59655c';
      ctx.font = '15px system-ui, sans-serif';
      const rightSub = `${t.quoteLabel}: ${formatYen(res.quote)}`;
      const rightSubW = ctx.measureText(rightSub).width;
      ctx.fillText(rightSub, width - 68, y + 49);
      ctx.textAlign = 'left';

      const maxLeftTopW = Math.max(180, width - 136 - rightTopW - 20);
      const maxLeftSubW = Math.max(180, width - 136 - rightSubW - 20);

      ctx.fillStyle = '#2c382f';
      ctx.font = 'bold 18px system-ui, sans-serif';
      const rawTitle = `${idx + 1}. ${item.label.trim() || t[CATEGORIES[item.category].labelKey]}`;
      ctx.fillText(fitCanvasText(ctx, rawTitle, maxLeftTopW), 68, y + 26, maxLeftTopW);

      ctx.fillStyle = '#59655c';
      ctx.font = '15px system-ui, sans-serif';
      ctx.fillText(fitCanvasText(ctx, basisText(res, t, lang), maxLeftSubW), 68, y + 49, maxLeftSubW);
      y += rowH;
    });

    y += 14;
    ctx.fillStyle = '#e6ece8';
    ctx.fillRect(52, y, width - 104, 78);
    ctx.fillStyle = '#2c382f';
    ctx.font = 'bold 21px system-ui, sans-serif';
    ctx.fillText(`${t.totalTenantLabel}: ${formatYen(totalTenant)}`, 72, y + 34, width - 310);

    if (totalQuoted > 0 && totalLandlord > 0) {
      const savedPct = Math.round((totalLandlord / totalQuoted) * 100);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#345747';
      ctx.font = 'bold 21px system-ui, sans-serif';
      ctx.fillText(`${savedPct === 100 && totalTenant > 0 ? "≈" : ""}-${savedPct}% ${t.savedRateSuffix}`, width - 72, y + 34);
      ctx.textAlign = 'left';
    }

    ctx.font = '17px system-ui, sans-serif';
    ctx.fillStyle = '#59655c';
    ctx.fillText(`${t.totalLandlordLabel}: ${formatYen(totalLandlord)}   |   ${t.totalQuotedLabel}: ${formatYen(totalQuoted)}`, 72, y + 62, width - 144);

    ctx.fillStyle = '#59655c';
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillText(t.disclaimerTitle, 52, height - 44, width - 104);

    const dataUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.setAttribute('href', dataUrl);
    a.setAttribute('download', 'jp-taikyo-summary.png');
    document.body.append(a);
    a.click();
    a.remove();
    showToast(t.toastPngSaved, false);
  }

  function buildShareUrl() {
    const bytes = new TextEncoder().encode(JSON.stringify(state));
    let bin = '';
    for (const b of bytes) bin += String.fromCharCode(b);
    const token = btoa(bin).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
    const url = new URL(location.href);
    url.hash = 's=' + token;
    return url.toString();
  }

  // Event wiring
  languageSelect.onchange = () => {
    choice = matchLanguage(languageSelect.value);
    try {
      if (choice) localStorage.setItem(langStorageKey, choice);
      else localStorage.removeItem(langStorageKey);
    } catch {}
    if (location.protocol !== 'file:') {
      const url = new URL(location.href);
      url.searchParams.delete('lang');
      history.replaceState(null, '', url);
    }
    translate();
  };
  window.addEventListener('languagechange', () => { if (!choice) translate(); });
  el('help').onclick = () => dialog.showModal();

  function clampInput(inputEl, min, max, forceSync) {
    const raw = inputEl.value.trim();
    const num = Math.max(min, Math.min(max, Math.round(Number(raw) || 0)));
    if (forceSync || (raw !== '' && String(num) !== raw)) {
      inputEl.value = String(num);
    }
    return num;
  }

  el('yearsInput').addEventListener('input', e => {
    state.years = clampInput(e.target, 0, 50, false);
    persistState();
    renderCurve();
    renderSummary();
  });
  el('yearsInput').addEventListener('blur', e => {
    state.years = clampInput(e.target, 0, 50, true);
    persistState();
    renderCurve();
    renderSummary();
  });
  el('monthsInput').addEventListener('input', e => {
    state.months = clampInput(e.target, 0, 11, false);
    persistState();
    renderCurve();
    renderSummary();
  });
  el('monthsInput').addEventListener('blur', e => {
    state.months = clampInput(e.target, 0, 11, true);
    persistState();
    renderCurve();
    renderSummary();
  });
  const setPreset = yrs => {
    state.years = yrs;
    state.months = 0;
    persistState();
    syncDurationInputs();
  };
  el('preset2y').onclick = () => setPreset(2);
  el('preset4y').onclick = () => setPreset(4);
  el('preset6y').onclick = () => setPreset(6);

  el('itemsList').addEventListener('input', e => {
    const rowEl = e.target.closest('[data-item-id]');
    if (!rowEl) return;
    const item = state.items.find(x => x.id === Number(rowEl.dataset.itemId));
    if (!item) return;
    const field = e.target.dataset.field;
    if (field === 'label') {
      item.label = e.target.value.slice(0, 80);
    } else if (field === 'quote') {
      item.quote = clampInput(e.target, 0, 99999999, false);
    }
    persistState();
    renderSummary();
  });

  el('itemsList').addEventListener('focusout', e => {
    if (e.target.dataset.field !== 'quote') return;
    const rowEl = e.target.closest('[data-item-id]');
    if (!rowEl) return;
    const item = state.items.find(x => x.id === Number(rowEl.dataset.itemId));
    if (!item) return;
    item.quote = clampInput(e.target, 0, 99999999, true);
    persistState();
    renderSummary();
  });

  el('itemsList').addEventListener('change', e => {
    const rowEl = e.target.closest('[data-item-id]');
    if (!rowEl) return;
    const item = state.items.find(x => x.id === Number(rowEl.dataset.itemId));
    if (!item) return;
    const field = e.target.dataset.field;
    if (field === 'category' && Object.hasOwn(CATEGORIES, e.target.value)) {
      item.category = e.target.value;
      if (item.category === 'cleaning' && item.cause !== 'normal') {
        item.cause = 'normal';
        for (const btn of rowEl.querySelectorAll('[data-action="cause"]')) {
          btn.setAttribute('aria-pressed', String(btn.dataset.cause === 'normal'));
        }
      }
    }
    persistState();
    renderSummary();
  });

  el('itemsList').addEventListener('click', e => {
    const causeBtn = e.target.closest('[data-action="cause"]');
    if (causeBtn) {
      const rowEl = causeBtn.closest('[data-item-id]');
      if (!rowEl) return;
      const item = state.items.find(x => x.id === Number(rowEl.dataset.itemId));
      const nextCause = causeBtn.dataset.cause;
      if (!item || (nextCause !== 'tenant' && nextCause !== 'normal')) return;
      item.cause = nextCause;
      for (const btn of rowEl.querySelectorAll('[data-action="cause"]')) {
        btn.setAttribute('aria-pressed', String(btn.dataset.cause === nextCause));
      }
      persistState();
      renderSummary();
      return;
    }
    const btn = e.target.closest('[data-action="remove"]');
    if (!btn || state.items.length <= 1) return;
    const rowEl = btn.closest('[data-item-id]');
    if (!rowEl) return;
    const targetId = Number(rowEl.dataset.itemId);
    state.items = state.items.filter(x => x.id !== targetId);
    persistState();
    renderItems();
  });

  el('addItem').onclick = () => {
    if (state.items.length >= 30) return;
    state.items.push({ id: nextRowId++, label: '', category: 'wallpaper', cause: 'tenant', quote: 15000 });
    persistState();
    renderItems();
  };

  el('loadSample').onclick = () => {
    undoBackup = snapshotState();
    state = sampleState(currentLang());
    nextRowId = state.items.reduce((m, r) => Math.max(m, r.id), 0) + 1;
    persistState();
    syncDurationInputs();
    renderItems();
    showToast(messages[currentLang()].toastSampleLoaded, true);
  };

  el('resetAll').onclick = () => {
    undoBackup = snapshotState();
    state = defaultState();
    nextRowId = 2;
    persistState();
    syncDurationInputs();
    renderItems();
    showToast(messages[currentLang()].toastReset, true);
  };

  el('undoReset').onclick = () => {
    if (!undoBackup) return;
    state = sanitizeState(undoBackup);
    undoBackup = null;
    nextRowId = state.items.reduce((m, r) => Math.max(m, r.id), 0) + 1;
    persistState();
    syncDurationInputs();
    renderItems();
    showToast(messages[currentLang()].toastRestored, false);
  };

  el('copySummary').onclick = async () => {
    const ok = await copyTextSafe(buildDisputeText());
    const t = messages[currentLang()];
    showToast(ok ? t.toastCopied : t.toastShareFailed, false);
  };

  el('exportCard').onclick = () => exportSummaryPng();

  el('shareLink').onclick = async () => {
    const url = buildShareUrl();
    const t = messages[currentLang()];
    let ok = false;
    try {
      if (navigator.share) {
        await navigator.share({ title: t.appTitle, url });
        ok = true;
      }
    } catch (err) {
      if (err && err.name === 'AbortError') return;
    }
    if (!ok) {
      ok = await copyTextSafe(url);
      showToast(ok ? t.toastLinkCopied : t.toastShareFailed, false);
    }
  };

  el('fatalReset').onclick = () => {
    try { localStorage.removeItem(stateStorageKey); } catch {}
    try { localStorage.removeItem(langStorageKey); } catch {}
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
    state = defaultState();
    nextRowId = 2;
    syncDurationInputs();
    renderItems();
    const b = el('fatalBanner');
    if (b) b.hidden = true;
  };

  window.addEventListener('error', () => { const b = el('fatalBanner'); if (b) b.hidden = false; });
  window.addEventListener('unhandledrejection', () => { const b = el('fatalBanner'); if (b) b.hidden = false; });

  loadInitialState();
  syncDurationInputs();
  translate();
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { LAW_META, CATEGORIES, computeSplit, evaluateSplit, sanitizeState, defaultState };
}

if (typeof document !== 'undefined' && document.getElementById('lawReview')) {
  const notice = document.getElementById('lawReview');
  const messagesByLanguage = {
    "en": "Reference rules are due for review. Check the latest guidance before relying on these results.",
    "ja": "基準の確認時期を過ぎています。最新の案内をご確認ください。"
  };
  function updateReviewNotice() {
    const now = new Date();
    const today = [now.getFullYear(), now.getMonth() + 1, now.getDate()]
      .map(value => String(value).padStart(2, '0')).join('-');
    notice.hidden = today < LAW_META.reviewDue;
    notice.textContent = messagesByLanguage[document.documentElement.lang] || messagesByLanguage.en;
  }
  updateReviewNotice();
  window.addEventListener('pageshow', updateReviewNotice);
  document.addEventListener('visibilitychange', updateReviewNotice);
  new MutationObserver(updateReviewNotice).observe(document.documentElement, { attributeFilter: ['lang'] });
}

;(() => {
  const b = typeof document !== 'undefined' && document.getElementById('helpShareApp');
  if (!b || b.dataset.boundShareApp) return;
  b.dataset.boundShareApp = '1';
  b.addEventListener('click', async () => {
    const u = (location.protocol === 'http:' || location.protocol === 'https:') ? (location.origin + location.pathname) : location.href;
    const title = document.title || '';
    try {
      if (navigator.share) { await navigator.share({ title, url: u }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(u); } catch { window.prompt('URL', u); }
  });
})();

/* taione-share-result-v1 */
;(function () {
  if (typeof document === 'undefined' || typeof window === 'undefined' || typeof document.getElementById !== 'function') return;
  function getFields() {
    var form = (document.querySelector && (document.querySelector('main form') || document.querySelector('form') || document.querySelector('main'))) || document.body;
    if (!form || typeof form.querySelectorAll !== 'function') return [];
    var out = [];
    var nodes = form.querySelectorAll('input, select');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (!el || !el.id || el.id === 'langSelect' || el.id === 'manualCopyArea' || el.id === 'manualCopyInput') continue;
      if (el.type === 'hidden' || el.type === 'file' || el.type === 'button' || el.type === 'submit' || el.type === 'reset') continue;
      out.push(el);
    }
    return out;
  }
  function encodeState() {
    var fields = getFields();
    var obj = {};
    for (var i = 0; i < fields.length; i++) {
      var el = fields[i];
      if (el.type === 'checkbox') obj[el.id] = el.checked ? 1 : 0;
      else if (el.type === 'radio') { if (el.checked) obj[el.id] = 1; }
      else if (el.value !== '') obj[el.id] = el.value;
    }
    try { return encodeURIComponent(JSON.stringify(obj)); } catch (_) { return ''; }
  }
  function applyHashState() {
    if (typeof location === 'undefined') return;
    var h = location.hash || '';
    if (h.indexOf('#s=') !== 0) return;
    var raw = h.slice(3);
    if (!raw || raw.length > 4096) return;
    var data;
    try { data = JSON.parse(decodeURIComponent(raw)); } catch (_) { return; }
    if (!data || typeof data !== 'object' || Array.isArray(data)) return;
    var fields = getFields();
    var changed = false;
    for (var i = 0; i < fields.length; i++) {
      var el = fields[i];
      if (!Object.prototype.hasOwnProperty.call(data, el.id)) continue;
      var val = data[el.id];
      if (el.type === 'checkbox') {
        el.checked = Boolean(val);
        if (typeof el.dispatchEvent === 'function' && typeof Event === 'function') el.dispatchEvent(new Event('change', { bubbles: true }));
        changed = true;
      } else if (el.type === 'radio') {
        if (val) { el.checked = true; if (typeof el.dispatchEvent === 'function' && typeof Event === 'function') el.dispatchEvent(new Event('change', { bubbles: true })); changed = true; }
      } else if (typeof val === 'string' || typeof val === 'number') {
        el.value = String(val);
        if (typeof el.dispatchEvent === 'function' && typeof Event === 'function') el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
        changed = true;
      }
    }
    if (changed && typeof window.recalc === 'function') { try { window.recalc(); } catch (_) {} }
  }
  function buildSummary() {
    var lines = [document.title || 'TaiOne'];
    for (var i = 0; i < 4; i++) {
      var v = document.getElementById('kpi' + i + 'Val');
      if (!v) continue;
      var txt = (v.textContent || '').trim();
      if (!txt || txt === '—' || txt === '-') continue;
      var card = typeof v.closest === 'function' ? v.closest('.kpi, .kpi-card, .metric, div') : null;
      var lblEl = card && typeof card.querySelector === 'function' ? card.querySelector('.kpi-label, .label, dt, small, span') : null;
      var lbl = lblEl && lblEl !== v ? (lblEl.textContent || '').trim() : '';
      lines.push(lbl ? (lbl + ': ' + txt) : txt);
    }
    if (lines.length === 1 && typeof document.querySelectorAll === 'function') {
      var dts = document.querySelectorAll('main dt');
      for (var j = 0; j < Math.min(4, dts.length); j++) {
        var dd = dts[j].nextElementSibling;
        if (dd && dd.tagName === 'DD' && (dd.textContent || '').trim() && (dd.textContent || '').trim() !== '—') {
          lines.push((dts[j].textContent || '').trim() + ': ' + (dd.textContent || '').trim());
        }
      }
    }
    var isHttp = typeof location !== 'undefined' && /^https?:$/.test(location.protocol || '');
    var url = '';
    if (isHttp) {
      var enc = encodeState();
      url = location.origin + location.pathname + (location.search || '') + (enc ? '#s=' + enc : '');
      lines.push(url);
    }
    return { title: document.title || 'TaiOne', text: lines.join('\n'), url: url };
  }
  function getMsg(key, fallback) {
    var lang = (document.documentElement && document.documentElement.lang) || 'en';
    var M = (typeof messages === 'object' && messages) ? messages : (window.messages || null);
    if (M) {
      var d = M[lang] || M[lang.split('-')[0]] || M.en;
      if (d && d[key]) return d[key];
    }
    return fallback;
  }
  function initShareResult() {
    applyHashState();
    var btn = document.getElementById('shareResultBtn');
    if (!btn || typeof btn.addEventListener !== 'function') return;
    var copyBtn = document.getElementById('copyBtn');
    if (copyBtn && typeof MutationObserver !== 'undefined') {
      try {
        btn.disabled = !!copyBtn.disabled;
        new MutationObserver(function () { btn.disabled = !!copyBtn.disabled; })
          .observe(copyBtn, { attributes: true, attributeFilter: ['disabled'] });
      } catch (_) {}
    }
    btn.addEventListener('click', function () {
      var payload = buildSummary();
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        var shareData = payload.url ? { title: payload.title, text: payload.text, url: payload.url } : { title: payload.title, text: payload.text };
        navigator.share(shareData).catch(function (err) {
          if (err && err.name === 'AbortError') return;
          fallbackCopy(payload.text, btn);
        });
        return;
      }
      fallbackCopy(payload.text, btn);
    });
  }
  function fallbackCopy(text, btn) {
    var orig = btn.textContent;
    var okMsg = getMsg('shareCopied', 'Copied');
    var showOk = function () {
      btn.textContent = okMsg;
      setTimeout(function () { btn.textContent = getMsg('shareResult', orig); }, 1800);
    };
    if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(showOk).catch(function () { showManual(text); });
    } else {
      showManual(text);
    }
  }
  function showManual(text) {
    var box = document.getElementById('manualCopyBox');
    var area = document.getElementById('manualCopyArea') || document.getElementById('manualCopyInput');
    if (box && area) {
      area.value = text;
      box.hidden = false;
      if (typeof area.focus === 'function') area.focus();
      if (typeof area.select === 'function') area.select();
    }
  }
  try {
    if (document.readyState === 'loading' && typeof document.addEventListener === 'function') {
      document.addEventListener('DOMContentLoaded', initShareResult);
    } else {
      initShareResult();
    }
  } catch (_) {}
})();
