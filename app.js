'use strict';

// MLIT useful-life categories (months)
const CATEGORIES = {
  wallpaper:     { lifeMonths: 72,  mode: 'depreciate', labelKey: 'catWallpaper' },
  cushion_floor: { lifeMonths: 72,  mode: 'depreciate', labelKey: 'catCushionFloor' },
  flooring:      { lifeMonths: 72,  mode: 'depreciate', labelKey: 'catFlooring' },
  equipment_6y:  { lifeMonths: 72,  mode: 'depreciate', labelKey: 'catEquipment6' },
  sink_5y:       { lifeMonths: 60,  mode: 'depreciate', labelKey: 'catSink5' },
  fixture_15y:   { lifeMonths: 180, mode: 'depreciate', labelKey: 'catFixture15' },
  tategu_0y:     { lifeMonths: 0,   mode: 'fixed',      labelKey: 'catTategu0' }
};

function computeSplit(quoteInput, totalMonthsInput, categoryId, cause) {
  const quote = Math.max(0, Math.round(Number(quoteInput) || 0));
  const totalMonths = Math.max(0, Math.round(Number(totalMonthsInput) || 0));
  const cat = CATEGORIES[categoryId] || CATEGORIES.wallpaper;

  if (quote === 0) {
    return { quote: 0, tenant: 0, landlord: 0, ratio: 0, pastLife: false, mode: cat.mode, lifeMonths: cat.lifeMonths };
  }
  if (cause === 'normal') {
    return { quote, tenant: 0, landlord: quote, ratio: 0, pastLife: false, mode: 'normal', lifeMonths: cat.lifeMonths };
  }
  if (cat.mode === 'fixed' || cat.lifeMonths <= 0) {
    return { quote, tenant: quote, landlord: 0, ratio: 1, pastLife: false, mode: 'fixed', lifeMonths: 0 };
  }
  if (totalMonths >= cat.lifeMonths) {
    const tenant = 1;
    return {
      quote,
      tenant,
      landlord: Math.max(0, quote - tenant),
      ratio: 0,
      pastLife: true,
      mode: 'depreciate',
      lifeMonths: cat.lifeMonths
    };
  }
  const ratio = (cat.lifeMonths - totalMonths) / cat.lifeMonths;
  const tenant = Math.min(quote, Math.max(1, Math.round(quote * ratio)));
  return {
    quote,
    tenant,
    landlord: Math.max(0, quote - tenant),
    ratio,
    pastLife: false,
    mode: 'depreciate',
    lifeMonths: cat.lifeMonths
  };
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
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      bar.hidden = true;
      undoBtn.hidden = true;
      undoBackup = null;
    }, showUndo ? 4200 : 1800);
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
      readout.textContent = pct.toFixed(1) + '%';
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

      const causeWrap = document.createElement('label');
      causeWrap.className = 'field-stack';
      const causeSpan = document.createElement('span');
      causeSpan.textContent = t.causeLabel;
      const causeSel = document.createElement('select');
      causeSel.dataset.field = 'cause';
      causeSel.add(new Option(t.causeTenant, 'tenant'));
      causeSel.add(new Option(t.causeNormal, 'normal'));
      causeSel.value = item.cause;
      causeWrap.append(causeSpan, causeSel);

      const quoteWrap = document.createElement('label');
      quoteWrap.className = 'field-stack';
      const quoteSpan = document.createElement('span');
      quoteSpan.textContent = t.quoteLabel;
      const quoteInput = document.createElement('input');
      quoteInput.type = 'number';
      quoteInput.min = '0';
      quoteInput.max = '99999999';
      quoteInput.step = '100';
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

  function exportSummaryPng() {
    const lang = currentLang();
    const t = messages[lang];
    const { rows, totalQuoted, totalTenant, totalLandlord } = computeAll();
    const width = 880;
    const headerH = 148;
    const rowH = 68;
    const footerH = 152;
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
    ctx.fillText(t.appTitle, 56, 80);

    ctx.fillStyle = '#59655c';
    ctx.font = '18px system-ui, sans-serif';
    const durText = lang === 'ja'
      ? `居住期間: ${state.years}年${state.months}ヶ月  |  ${t.regionBadge}`
      : `Residency: ${state.years}y ${state.months}m  |  ${t.regionBadge}`;
    ctx.fillText(durText, 56, 114);

    let y = headerH;
    rows.forEach(({ item, res }, idx) => {
      ctx.fillStyle = idx % 2 === 0 ? '#f5f3ec' : '#fffef9';
      ctx.fillRect(52, y, width - 104, rowH - 8);
      ctx.fillStyle = '#2c382f';
      ctx.font = 'bold 18px system-ui, sans-serif';
      const title = (item.label.trim() || t[CATEGORIES[item.category].labelKey]).slice(0, 34);
      ctx.fillText(`${idx + 1}. ${title}`, 68, y + 26);

      ctx.fillStyle = '#59655c';
      ctx.font = '15px system-ui, sans-serif';
      ctx.fillText(basisText(res, t, lang), 68, y + 49);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#345747';
      ctx.font = 'bold 20px system-ui, sans-serif';
      ctx.fillText(`${t.tenantPayLabel}: ${formatYen(res.tenant)}`, width - 68, y + 27);
      ctx.fillStyle = '#59655c';
      ctx.font = '15px system-ui, sans-serif';
      ctx.fillText(`${t.quoteLabel}: ${formatYen(res.quote)}`, width - 68, y + 49);
      ctx.textAlign = 'left';
      y += rowH;
    });

    y += 14;
    ctx.fillStyle = '#e6ece8';
    ctx.fillRect(52, y, width - 104, 72);
    ctx.fillStyle = '#2c382f';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText(`${t.totalTenantLabel}: ${formatYen(totalTenant)}`, 72, y + 32);
    ctx.font = '17px system-ui, sans-serif';
    ctx.fillStyle = '#59655c';
    ctx.fillText(`${t.totalLandlordLabel}: ${formatYen(totalLandlord)}   |   ${t.totalQuotedLabel}: ${formatYen(totalQuoted)}`, 72, y + 58);

    ctx.fillStyle = '#59655c';
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillText(t.disclaimerTitle, 52, height - 46);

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

  el('yearsInput').addEventListener('input', e => {
    state.years = Math.max(0, Math.min(50, Math.round(Number(e.target.value) || 0)));
    persistState();
    renderCurve();
    renderSummary();
  });
  el('monthsInput').addEventListener('input', e => {
    state.months = Math.max(0, Math.min(11, Math.round(Number(e.target.value) || 0)));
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
      item.quote = Math.max(0, Math.min(99999999, Math.round(Number(e.target.value) || 0)));
    }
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
    } else if (field === 'cause' && (e.target.value === 'tenant' || e.target.value === 'normal')) {
      item.cause = e.target.value;
    }
    persistState();
    renderSummary();
  });

  el('itemsList').addEventListener('click', e => {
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
    state = sampleState(currentLang());
    nextRowId = state.items.reduce((m, r) => Math.max(m, r.id), 0) + 1;
    persistState();
    syncDurationInputs();
    renderItems();
    showToast(messages[currentLang()].toastSampleLoaded, false);
  };

  el('resetAll').onclick = () => {
    undoBackup = { schemaVersion: 1, years: state.years, months: state.months, items: state.items.map(x => ({ ...x })) };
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
    } catch {}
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
  module.exports = { CATEGORIES, computeSplit, sanitizeState, defaultState };
}
