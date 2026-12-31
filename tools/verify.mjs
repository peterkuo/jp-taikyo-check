import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import { fixedHTML } from './history.mjs';
import { offlineHTML } from './offline.mjs';
import { isAllowedPreviewFile } from './preview.mjs';
import { validateDirectoryNames } from './directory-names.mjs';

const require = createRequire(import.meta.url);
const { messages, detectLanguage, matchLanguage } = require('../locales.js');
const { LAW_META, CATEGORIES, computeSplit, evaluateSplit, sanitizeState, defaultState } = require('../app.js');
const read = file => readFileSync(file, 'utf8').replaceAll('\r\n', '\n');

test('MLIT 6-year depreciation curve and normal wear calculation', () => {
  // 0 months -> 100% tenant share
  assert.deepEqual(
    computeSplit(60000, 0, 'wallpaper', 'tenant'),
    { quote: 60000, tenant: 60000, landlord: 0, ratio: 1, pastLife: false, mode: 'depreciate', lifeMonths: 72 }
  );
  // 36 months (3 years) -> 50% tenant share
  assert.equal(computeSplit(60000, 36, 'wallpaper', 'tenant').tenant, 30000);
  assert.equal(computeSplit(60000, 36, 'wallpaper', 'tenant').landlord, 30000);
  // 72 months (6 years) or more -> residual value 1 JPY
  const at6y = computeSplit(68000, 72, 'wallpaper', 'tenant');
  assert.equal(at6y.tenant, 1);
  assert.equal(at6y.landlord, 67999);
  assert.equal(at6y.pastLife, true);
  assert.equal(computeSplit(45000, 96, 'flooring', 'tenant').tenant, 1);
  // 5-year sink curve
  assert.equal(computeSplit(50000, 60, 'sink_5y', 'tenant').tenant, 1);
  // 15-year fixture curve
  assert.equal(computeSplit(100000, 180, 'fixture_15y', 'tenant').tenant, 1);
  // Normal wear -> 0% tenant share regardless of duration or category
  assert.equal(computeSplit(45000, 12, 'wallpaper', 'normal').tenant, 0);
  assert.equal(computeSplit(45000, 12, 'wallpaper', 'normal').landlord, 45000);
  // No depreciation item (tatami surface / doors)
  assert.equal(computeSplit(12000, 72, 'tategu_0y', 'tenant').tenant, 12000);
  // House cleaning (0% normal default, 100% if valid special clause)
  assert.equal(computeSplit(35000, 24, 'cleaning', 'normal').tenant, 0);
  assert.equal(computeSplit(35000, 24, 'cleaning', 'tenant').tenant, 35000);
  // Zero quote
  assert.equal(computeSplit(0, 72, 'wallpaper', 'tenant').tenant, 0);
  // Layout order: items-card precedes summary-card; Top Layer toast uses popover="manual"
  const page = read('index.html');
  assert.ok(page.indexOf('class="card items-card"') < page.indexOf('class="card summary-card"'), 'items-card must precede summary-card');
  assert.match(page, /id="toastBar"[^>]*popover="manual"/);
  // Sanitize invalid/corrupt state safely
  const healed = sanitizeState({ years: 999, months: -5, items: [{ category: 'bogus', quote: -100 }] });
  assert.equal(healed.years, 50);
  assert.equal(healed.months, 0);
  assert.equal(healed.items[0].category, 'wallpaper');
  assert.equal(healed.items[0].quote, 0);
  assert.equal(defaultState().items.length, 1);
});

test('manual update instructions require a visible update control', () => {
  const page = read('index.html');
  assert.match(page, /id="update"[^>]*hidden[^>]*>[^<]*<\/button>\s*<p data-text="browserUpdates"/);
  assert.match(read('style.css'), /#update\[hidden\]\s*\{\s*display:\s*none/);
  assert.match(page, /id="offline"[\s\S]*?<\/a>\s*<p data-text="downloadHelp"/);
  assert.doesNotMatch(read('offline.html'), /data-text="(?:updates|browserUpdates|downloadHelp)"/);
});

test('Class (A) JP region-restricted languages: complete ja + en and safe fallback', () => {
  assert.deepEqual(Object.keys(messages).sort(), ['en', 'ja']);
  for (const [lang, t] of Object.entries(messages)) {
    assert.equal(detectLanguage([lang]), lang);
    for (const field of Object.keys(messages.en)) assert.ok(t[field]?.trim(), lang + ' ' + field);
    for (const [, field] of read('index.html').matchAll(/data-text="([^"]+)"/g)) assert.ok(t[field], field);
  }
  assert.equal(detectLanguage(['ja-JP']), 'ja');
  assert.equal(detectLanguage(['en-US']), 'en');
  assert.equal(detectLanguage(['pl-PL', 'ja']), 'en');
  assert.equal(detectLanguage(['zh-TW']), 'en');
  assert.equal(matchLanguage('fr'), null);
});

test('one portable file with same version and full license', () => {
  const html = read('offline.html');
  assert.equal(html, offlineHTML(), 'Rebuild with node tools/offline.mjs');
  assert.ok(html.includes(read('LICENSE').trimEnd()));
  assert.match(read('version.js').trim(), /^const RELEASE = 'v(?:\d{3}|[1-9]\d{3,})';$/);
  assert.ok(html.includes(read('version.js').trim()));
  assert.equal(html.split("<a id=\"moreApps\" href=\"https://peterkuo.github.io/webApps/\" target=\"_blank\" rel=\"noopener noreferrer\">Web Apps ↗</a>").length, 2);
  const stripped = html.replace("<a id=\"moreApps\" href=\"https://peterkuo.github.io/webApps/\" target=\"_blank\" rel=\"noopener noreferrer\">Web Apps ↗</a>", '').replace(/<a id="feedback" href="https:\/\/peterkuo\.github\.io\/webApps\/feedback\/\?[^"]*" target="_blank" rel="noopener noreferrer" data-text="feedback">[^<]*<\/a>/g, '');
  assert.doesNotMatch(stripped, /(?:href|src)\s*=|goatcounter|google-site-verification/i);
  assert.match(html, /id="feedback" href="https:\/\/peterkuo\.github\.io\/webApps\/feedback\/\?app=[^"&]+&amp;lang=en"/);
  assert.doesNotMatch(read('style.css'), /@import\b|url\(/i);
  assert.match(read('index.html'), /href="\.\/offline.html" download=/);
});

test('keyboard shortcuts trigger the download link', () => {
  let keydown, calls = 0;
  runInNewContext(read('download.js'), {
    document: {
      addEventListener(type, fn) { if (type === 'keydown') keydown = fn; },
      getElementById(id) { assert.equal(id, 'offline'); return { click() { calls++; } }; }
    }
  });
  for (const [ctrlKey, metaKey] of [[false, true], [true, false], [false, false]]) {
    keydown({ ctrlKey, metaKey, key: 's', cancelable: true, preventDefault() {} });
  }
  assert.equal(calls, 2);
});

test('cache and home screen assets are local', () => {
  const files = new Set();
  const self = { registration: { scope: 'https://example.org/project/' }, addEventListener() {} };
  runInNewContext(read('sw.js') + '\nfor (const f of files) seen.add(f);',
    { self, seen: files, importScripts() {}, RELEASE: 'test' });
  for (const f of files) assert.ok(f.startsWith('./') && existsSync(f), f);
  for (const [, url] of read('index.html').matchAll(/(?:href|src)="(\.\/[^"]+)"/g)) assert.ok(files.has(url), url);
  const manifest = JSON.parse(read('manifest.webmanifest'));
  assert.equal(manifest.scope, './');
  assert.equal(manifest.start_url, './');
  for (const icon of manifest.icons) assert.ok(files.has(icon.src), icon.src);
});

test('Help distinguishes browser and installed updates from fixed offline files', () => {
  const page = read('index.html');
  const file = read('offline.html');
  assert.match(page, /id="update".*data-text="checkUpdate"/);
  assert.match(page, /id="update"[\s\S]*?data-text="browserUpdates"[\s\S]*?id="offline"[\s\S]*?data-text="downloadHelp"/);
  assert.match(file, /data-text="fixedVersion"/);
  assert.doesNotMatch(file, /data-text="updates"|serviceWorker|location\.reload|id="offline"|id="update"|\bfetch\(/);
  for (const t of Object.values(messages)) {
    for (const key of ['checking', 'latest', 'updated', 'updateFailed', 'checkUpdate']) assert.ok(t[key]?.trim());
    assert.ok(t.downloadHelp.includes('HTML'));
    assert.ok(t.updates && t.browserUpdates && t.updates !== t.browserUpdates && t.fixedVersion.includes('HTML'));
  }
  assert.match(page, /<dialog\b(?:(?!<\/dialog>)[\s\S])*id="update"/);
});

test('a download keeps the blank HTML for the displayed release', async () => {
  const file = read('offline.html');
  for (const match of [true, false]) {
    const link = { href: './offline.html' };
    const urls = [];
    runInNewContext(read('version.js') + '\n' + read('download.js'), {
      document: { getElementById: () => link, addEventListener() {} },
      installedMode: true, window: { caches: {} }, navigator: { serviceWorker: { ready: Promise.resolve({ scope: 'https://example.org/app/' }) } },
      caches: {
        match: async (url, options) => {
          assert.equal(options.cacheName, 'webapp:https://example.org/app/:manual');
          return new Response(match ? file : file.replace(read('version.js').trim(), "const RELEASE = 'other';"));
        }
      },
      URL: { createObjectURL(blob) { urls.push(blob); return 'blob:snapshot'; } }
    });
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(link.href, match ? 'blob:snapshot' : './offline.html');
    if (match) assert.equal(await urls[0].text(), file);
  }
});

test('opening and worker replacement keep the installed release until a manual request', async () => {
  const events = {}, calls = [], replies = [];
  let online = 2, installed = 2;
  const version = n => new Response("const RELEASE = 'v00" + n + "';");
  const cache = {
    match: async () => version(installed),
    addAll: async requests => {
      calls.push('install');
      assert.ok(requests.length > 5);
      if (online === 4) throw Error('incomplete download');
      installed = online;
    }
  };
  const self = {
    registration: { scope: 'https://example.org/app/' },
    addEventListener(type, fn) { events[type] = fn; }, skipWaiting() {}, clients: { claim() {} }
  };
  runInNewContext(read('sw.js'), {
    self, Request: class {},
    caches: { open: async () => cache, keys: async () => ['webapp:https://example.org/other/:manual'] },
    fetch: async url => { calls.push(url); return version(online); }
  });
  let ready;
  const event = { waitUntil(p) { ready = p; }, ports: [{ postMessage: n => replies.push(n) }] };
  for (const stage of ['install', 'activate']) {
    events[stage](event);
    await ready;
  }
  assert.deepEqual(calls, []);
  for (online of [2, 3, 4]) {
    events.message({ ...event, data: 'check-and-update' });
    await ready;
  }
  assert.deepEqual(calls, ['./version.js', './version.js', 'install', './version.js', 'install']);
  assert.deepEqual(replies, [2, 3, null]);
  assert.equal(installed, 3);
});

test('only a click checks for updates and work in progress prevents a reload', async () => {
  for (const busy of [false, true]) {
    let checks = 0, reloads = 0;
    const hint = { dataset: { text: 'browserUpdates' } };
    const elements = {
      update: {}, updateStatus: { dataset: {} }, language: { addEventListener() {} }
    };
    const document = {
      documentElement: { lang: 'en' }, visibilityState: 'visible',
      getElementById: id => elements[id],
      querySelector: q => q === '[data-text="browserUpdates"]' ? hint : q === 'dialog' ? { open: true } : null,
      querySelectorAll: () => busy ? [{}, {}] : [{}]
    };
    const active = {
      postMessage(message, [port]) {
        assert.equal(message, 'check-and-update');
        checks++;
        port.postMessage(10);
      }
    };
    const navigator = { standalone: true, serviceWorker: { controller: active, register: async () => ({}), ready: Promise.resolve({ active }) } };
    runInNewContext(read('site.js'), {
      document, navigator, messages, RELEASE: 'v009',
      matchLanguage: () => null, URLSearchParams, MessageChannel, setTimeout, clearTimeout,
      location: { protocol: 'https:', search: '', reload: () => reloads++ }
    });
    assert.equal(hint.dataset.text, 'updates');
    assert.equal(hint.textContent, messages.en.updates);
    assert.equal(checks, 0);
    await elements.update.onclick();
    assert.equal(checks, 1);
    assert.equal(reloads, busy ? 0 : 1);
    assert.equal(elements.updateStatus.textContent, messages.en.updated);
  }
});

test('reserve extra space below the top inset', () => {
  assert.match(read('index.html'), /viewport-fit=cover/);
  const css = read('style.css');
  assert.match(css, /calc\(env\(safe-area-inset-top,\s*0px\) \+ var\(--top-gap\)\)/);
  assert.match(css, /--top-gap:\s*[1-9]\d*px/);
});

test('localized public directory names (all 18 languages)', () => {
  const names = JSON.parse(read('tools/directory-names.json'));
  assert.deepEqual(Object.keys(names).sort(), [
    'ar', 'bn', 'de', 'en', 'es', 'fr', 'hi', 'id', 'it', 'ja', 'ko', 'pt', 'ru', 'th', 'tr', 'vi', 'zh-CN', 'zh-TW'
  ]);
  validateDirectoryNames(names, 'jp-taikyo-check');
});

test('browser launches advance independently from installed windows, including offline retries', async () => {
  const scope = 'https://example.org/app/';
  const events = {}, state = { manual: 1, browser: 1 };
  let online = 2, checks = 0, broken = false;
  const version = n => new Response("const RELEASE = 'v00" + n + "';");
  const mode = key => key.split(':').at(-1);
  const caches = {
    open: async key => ({
      match: async () => version(state[mode(key)]),
      addAll: async () => { if (broken) throw Error('offline'); state[mode(key)] = online; }
    }),
    match: async (file, { cacheName }) => new Response('<head></head><script src="./app.js"></script>' + state[mode(cacheName)])
  };
  const self = { registration: { scope }, addEventListener(k, fn) { events[k] = fn; } };
  runInNewContext(read('sw.js'), {
    self, caches, Request: class {}, Response, URL, setTimeout, clearTimeout,
    fetch: async () => { checks++; return version(online); }
  });
  async function open(search) {
    let result;
    events.fetch({ request: { url: scope + search, mode: 'navigate', method: 'GET' }, respondWith(p) { result = p; } });
    return (await result).text();
  }
  assert.match(await open('?lang=ja'), /navigator.standalone/);
  assert.match(await open('?__launch=installed'), /__assets=installed.*1$/);
  assert.equal(checks, 0);
  assert.match(await open('?__launch=browser'), /__assets=browser.*2$/);
  assert.equal(checks, 1);
  online = 3; broken = true;
  assert.match(await open('?__launch=browser'), /__assets=browser.*2$/);
  assert.equal(checks, 2);
  broken = false;
  assert.match(await open('?__launch=installed'), /__assets=installed.*1$/);
  assert.equal(checks, 2);
  assert.match(await open('?__launch=browser'), /__assets=browser.*3$/);
  assert.deepEqual(state, { manual: 1, browser: 3 });
});

test('one public GoatCounter visit, isolated from private URLs and offline use', () => {
  const entry = 'https://peterkuo.github.io/jp-taikyo-check/';
  const code = read('site.js').split('// Count public page visits only.')[1].split('// End page count.')[0];
  function simulate(url, online = true, frame = false) {
    const hits = [], handlers = new Set();
    const document = {
      visibilityState: 'hidden', title: 'private',
      addEventListener: (_, fn) => handlers.add(fn),
      removeEventListener: (_, fn) => handlers.delete(fn)
    };
    const self = {};
    runInNewContext(code.slice(code.indexOf('\n')), {
      location: new URL(url), navigator: { onLine: online }, window: { self, top: frame ? {} : self },
      document, fetch: (u, options) => { hits.push([new URL(u), options]); return Promise.reject(Error('blocked')); }
    });
    assert.equal(hits.length, 0);
    document.visibilityState = 'visible';
    for (let i = 0; i < 2; i++) for (const fn of handlers) fn();
    return hits;
  }
  for (const suffix of ['?lang=ja#s=private', 'index.html']) {
    const hits = simulate(entry + suffix);
    assert.equal(hits.length, 1);
    const [[u, options]] = hits;
    assert.equal(u.origin + u.pathname, 'https://taione.goatcounter.com/count');
    assert.deepEqual([...u.searchParams.keys()], ['p', 't', 'rnd']);
    assert.equal(u.searchParams.get('p'), '/jp-taikyo-check/');
    assert.equal(u.searchParams.get('t'), 'jp-taikyo-check');
    assert.equal(options.credentials, 'omit');
    assert.equal(options.referrerPolicy, 'origin');
  }
  for (const addr of ['file:///jp-taikyo-check/index.html', 'http://localhost/jp-taikyo-check/',
    'https://example.org/jp-taikyo-check/', entry + 'other.html', entry + 'offline.html', entry + 'nested/']) {
    assert.equal(simulate(addr).length, 0);
  }
  assert.equal(simulate(entry, false).length, 0);
  assert.equal(simulate(entry, true, true).length, 0);
});

test('history stays on demand, separate from offline files and automatic upgrades', () => {
  const page = read('index.html'), worker = read('sw.js');
  assert.match(page, /<dialog\b[^>]*aria-labelledby="guide"[\s\S]*?id="versions"[\s\S]*?<\/dialog>/);
  assert.match(page, /src="\.\/versions\.js"/);
  assert.ok(worker.includes("'./versions.js'"));
  assert.doesNotMatch(worker, /\.\/history\//);
  assert.doesNotMatch(read('offline.html'), /id="versions"|\.\/history\/|src="\.\/versions\.js"/);
  for (const t of Object.values(messages)) {
    for (const key of ['pastTitle', 'pastCurrent', 'pastHint', 'openPast', 'savePast', 'pastAll',
      'pastLoading', 'pastEmpty', 'pastUnavailable']) assert.ok(t[key]?.trim(), key);
  }
});

test('archive index is complete, newest first, with isolated, fixed, licensed copies', () => {
  const rows = JSON.parse(read('history/index.json'));
  const blocked = JSON.parse(read('tools/blocked-versions.json'));
  assert.ok(Array.isArray(rows) && Array.isArray(blocked));
  const files = ['index.json'];
  let previous = Infinity;
  for (const version of blocked) assert.match(version, /^v\d{3,}$/);
  for (const { version, date, commit } of rows) {
    assert.match(version, /^v\d{3,}$/);
    assert.ok(!blocked.includes(version), version + ' is blocked');
    assert.match(date, /^\d{4}-\d{2}-\d{2}$/);
    assert.match(commit, /^[0-9a-f]{40}$/);
    const number = Number(version.slice(1));
    assert.ok(number > 0 && number < previous);
    previous = number;
    const file = version + '.html';
    files.push(file);
    const html = read('history/' + file);
    assert.ok(html.includes("const RELEASE = '" + version + "';"));
    assert.match(html, /Content-Security-Policy.*default-src 'none'/);
    assert.match(html, /MIT License/);
    assert.doesNotMatch(html, /serviceWorker|goatcounter|indexedDB|sessionStorage|\bfetch\s*\(/i);
    for (const call of html.matchAll(/localStorage\.\w+\((.*)/g)) {
      assert.ok(call[1].startsWith("'archive:jp-taikyo-check:" + version + ":' + "), file);
    }
  }
  assert.deepEqual(readdirSync('history').sort(), files.sort());
});

test('archive builder refuses networked, unlicensed or unsupported storage copies', () => {
  const html = read('offline.html'), license = read('LICENSE');
  const version = html.match(/const RELEASE = '(v\d+)';/)[1];
  assert.match(fixedHTML(html, version, license), /Content-Security-Policy/);
  assert.throws(() => fixedHTML(html + 'fetch(url)', version, license));
  assert.throws(() => fixedHTML(html, version, ''));
  assert.throws(() => fixedHTML(html + 'localStorage.clear()', version, license));
});

test('preview server allows every local asset referenced by index.html and sw.js', () => {
  const files = new Set();
  const self = { registration: { scope: 'https://example.org/project/' }, addEventListener() {} };
  runInNewContext(read('sw.js') + '\nfor (const f of files) seen.add(f);',
    { self, seen: files, importScripts() {}, RELEASE: 'test' });
  for (const [, url] of read('index.html').matchAll(/(?:href|src)="(\.\/[^"]+)"/g)) files.add(url);
  for (const f of files) {
    if (f === './') continue;
    const rel = f.replace(/^\.\//, '');
    assert.ok(isAllowedPreviewFile(rel), 'preview.mjs must allow ' + rel);
  }
});

test('qr.js helper must be called directly instead of QrEncode.encodeQR', () => {
  if (!existsSync('qr.js')) return;
  const targets = ['index.html', ...readdirSync('.').filter(f => f.endsWith('.js') && f !== 'qr.js')];
  for (const file of targets) {
    assert.doesNotMatch(read(file), /\bQrEncode\.encodeQR\b/, file + ' must call QrEncode(url, ...) directly');
  }
});

test('interactive controls with ids in index.html are wired in scripts', () => {
  const html = read('index.html');
  const scripts = readdirSync('.').filter(f => f.endsWith('.js') && f !== 'sw.js').map(read).join('\n');
  const dialogFormCloseIds = new Set(
    [...html.matchAll(/<form[^>]*method="dialog"[^>]*>[\s\S]*?<\/form>/gi)]
      .flatMap(m => [...m[0].matchAll(/<button\b[^>]*\bid="([^"]+)"/gi)].map(b => b[1]))
  );
  for (const [, tag, id] of html.matchAll(/<(button|select|input)\b[^>]*\bid="([^"]+)"/gi)) {
    if (dialogFormCloseIds.has(id)) continue;
    const escaped = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const wired = new RegExp(`(['"\`#])${escaped}\\b`).test(scripts);
    assert.ok(wired, `Orphan <${tag} id="${id}"> in index.html is never referenced by any script`);
  }
});

test('calculator-kit single-engine parity, exact rounding, LAW_META and state migration/rollback', () => {
  const desc = JSON.parse(read('tools/calculator-kit/descriptor.json'));
  const oracleDoc = JSON.parse(read('tools/oracles/index.json'));
  const lock = JSON.parse(read('tools/calculator-kit/calculator-kit.lock.json'));
  assert.equal(desc.id, 'jp-taikyo-check');
  assert.equal(oracleDoc.appId, 'jp-taikyo-check');
  assert.equal(LAW_META.reviewDue, '2027-01-01');
  for (const field of ['region', 'taxYear', 'effectiveFrom', 'effectiveTo', 'reviewDue', 'authority', 'officialUrl', 'timeZone']) {
    assert.equal(LAW_META[field], desc.LAW_META[field], `LAW_META.${field} drifted from descriptor.json`);
  }
  assert.ok(lock.hashes?.browserBundle && lock.hashes?.descriptor && lock.hashes?.oracles);

  // Verify index.html & offline.html load classic bundle before app.js
  const page = read('index.html');
  assert.ok(page.indexOf('./calc-kit.js') > -1 && page.indexOf('./calc-kit.js') < page.indexOf('./app.js'));
  assert.ok(page.indexOf('./calc-descriptor.js') > -1 && page.indexOf('./calc-descriptor.js') < page.indexOf('./app.js'));

  // Exact HALF_UP rational rounding regression (fixes legacy float 57.49999999999999 -> 57)
  const exactHalf = computeSplit(90, 26, 'wallpaper', 'tenant');
  assert.equal(exactHalf.tenant, 58);
  assert.equal(exactHalf.landlord, 32);

  // Monotonicity ¥1 residual floor before end of useful life
  const floorOne = computeSplit(10, 70, 'wallpaper', 'tenant');
  assert.equal(floorOne.tenant, 1);
  assert.equal(floorOne.landlord, 9);
  assert.equal(floorOne.pastLife, false);

  // LAW-SPEC Case 5: 8-year equipment (96 months) override
  const eq8 = evaluateSplit(80000, 24, 'equipment_6y', 'tenant', 96);
  assert.equal(eq8.actionsAllowed, true);
  assert.equal(eq8.snapshot.outputs.tenantLiabilityJpy.toString(), '60000');
  assert.equal(eq8.snapshot.outputs.tenantShareBps.toString(), '7500');

  // Extreme months > 720 still cleanly clamp as pastLife ¥1 residual
  assert.equal(computeSplit(45000, 9999, 'wallpaper', 'tenant').tenant, 1);

  // All CATEGORIES match descriptor parameters with zero drift
  for (const [cid, meta] of Object.entries(CATEGORIES)) {
    const p = desc.params.jp2020.categories[cid];
    assert.ok(p, `Missing category ${cid} in descriptor`);
    assert.equal(meta.lifeMonths, Number(p.lifeMonths));
    assert.equal(meta.mode, p.mode);
  }

  // State migration & rollback idempotence (v1 stored -> upgraded load + add item -> rollback read -> reload)
  const legacySaved = {
    schemaVersion: 1,
    years: 4,
    months: 2,
    items: [
      { id: 1, label: 'Wall A', category: 'wallpaper', cause: 'tenant', quote: 68000 },
      { id: 2, label: 'Cleaning', category: 'cleaning', cause: 'normal', quote: 32000 }
    ]
  };
  const afterUpgrade = sanitizeState(JSON.parse(JSON.stringify(legacySaved)));
  assert.deepEqual(afterUpgrade, legacySaved);
  afterUpgrade.items.push({ id: 3, label: 'Sink', category: 'sink_5y', cause: 'tenant', quote: 50000 });
  const afterRollback = sanitizeState(JSON.parse(JSON.stringify(afterUpgrade)));
  assert.equal(afterRollback.items.length, 3);
  assert.equal(afterRollback.items[2].category, 'sink_5y');
  assert.equal(afterRollback.items[2].quote, 50000);
  const afterReupgrade = sanitizeState(JSON.parse(JSON.stringify(afterRollback)));
  assert.deepEqual(afterReupgrade, afterRollback);
});
