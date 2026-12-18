/**
 * Dịch tự động VI -> KO bằng Gemini API
 *  - Bộ nhớ dịch (tab I18N): mỗi chuỗi chỉ dịch một lần, quản trị viên có thể sửa tay.
 *  - Khách truy cập bản KO: chuỗi còn thiếu được dịch tự động (có giới hạn lượt/giờ,
 *    và chỉ dịch chuỗi THỰC SỰ có trên website => không thể bị lợi dụng làm dịch vụ dịch miễn phí).
 *  - Khóa API nằm trong Script Properties, không bao giờ gửi ra trình duyệt.
 */
var I18N_HEAD = ['vi', 'ko', 'source', 'updated'];

function i18nSheet_() { return sheet_(CFG.SHEET.i18n, I18N_HEAD); }
function i18nMap_() {
  var sh = i18nSheet_(), m = {};
  if (sh.getLastRow() < 2) return m;
  sh.getRange(2, 1, sh.getLastRow() - 1, 2).getValues().forEach(function (r) { if (r[0] && r[1]) m[String(r[0])] = String(r[1]); });
  return m;
}
function i18nAll_() {
  var sh = i18nSheet_();
  if (sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, 4).getValues().map(function (r) { return { vi: r[0], ko: r[1], source: r[2], updated: r[3] }; });
}
function saveI18n_(items, s, silent) {
  if (!Array.isArray(items)) fail_('Thiếu dữ liệu');
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var sh = i18nSheet_();
    var keys = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues().map(function (r) { return String(r[0]); }) : [];
    var appends = [];
    items.forEach(function (it) {
      var vi = clean_(it.vi, 50000), ko = cleanHtml_(clean_(it.ko, 50000));
      if (!vi) return;
      var i = keys.indexOf(vi);
      if (i >= 0) sh.getRange(i + 2, 2, 1, 3).setValues([[cell_(ko), it.source || 'manual', now_()]]);
      else { appends.push([cell_(vi), cell_(ko), it.source || 'manual', now_()]); keys.push(vi); }
    });
    if (appends.length) sh.getRange(sh.getLastRow() + 1, 1, appends.length, 4).setValues(appends);
  } finally { lock.releaseLock(); }
  if (!silent) { bump_(); log_(s ? s.u : 'system', 'i18n', items.length + ' mục'); }
  return { ok: true };
}

/** Tập hợp mọi chuỗi tiếng Việt cần dịch trên website */
function siteStrings_(data) {
  var set = {};
  var add = function (v) { v = String(v || '').trim(); if (v && /[À-ỹđĐ]/.test(v)) set[v] = 1; };
  var walk = function (v, key) {
    if (key && CFG.NO_TRANSLATE_KEYS.test(key)) return;
    if (typeof v === 'string') add(v);
    else if (Array.isArray(v)) v.forEach(function (x) { walk(x, null); });
    else if (v && typeof v === 'object') Object.keys(v).forEach(function (k) { walk(v[k], k); });
  };
  walk(data, null);
  return set;
}
function cachedSiteStrings_() {
  var c = CacheService.getScriptCache(), hit = c.get('site_strings');
  if (hit) { try { return JSON.parse(hit); } catch (e) { /* tính lại */ } }
  var set = siteStrings_(readAll_(false)), str = JSON.stringify(set);
  if (str.length < 95000) c.put('site_strings', str, 1800);
  return set;
}

function gemini_(texts) {
  var key = props_().getProperty('GEMINI_API_KEY');
  if (!key) fail_('Chưa cấu hình GEMINI_API_KEY trong Script Properties');
  var model = props_().getProperty('GEMINI_MODEL') || CFG.DEFAULT_MODEL;
  var sys = 'You are a professional Vietnamese→Korean translator for "Coway Mall", an e-commerce site selling Coway (Korean brand) water purifiers and air purifiers in Vietnam. ' +
    'Translate every Vietnamese string in the input JSON array into natural, polished Korean as used on Korean shopping sites such as cowaymall.co.kr. Rules: ' +
    '1) Keep HTML tags/attributes exactly; translate only the visible text. 2) Keep numbers, units, model codes (e.g. CHP-7320L, AP-1516D), product names in Latin (VILLAEM, AIS, CORE...). ' +
    '3) Use these terms: máy lọc nước=정수기, máy lọc không khí=공기청정기, thuê=렌탈, Heart Service=하트 서비스, Cody=코디, lõi lọc/màng lọc=필터, nóng/ấm/thường/lạnh=온수/미온수/정수/냉수, ₫ or VND=동. ' +
    '4) Vietnamese street addresses: keep as is. 5) Return ONLY a JSON array of strings with exactly the same length and order as the input.';
  var res = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent', {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    headers: { 'x-goog-api-key': key },
    payload: JSON.stringify({
      systemInstruction: { parts: [{ text: sys }] },
      contents: [{ role: 'user', parts: [{ text: JSON.stringify(texts) }] }],
      generationConfig: { responseMimeType: 'application/json' },
    }),
  });
  if (res.getResponseCode() !== 200) fail_('Gemini lỗi ' + res.getResponseCode() + ': ' + res.getContentText().slice(0, 200));
  var j = JSON.parse(res.getContentText());
  var txt = (((j.candidates || [])[0] || {}).content || {}).parts;
  txt = (txt || []).map(function (p) { return p.text || ''; }).join('');
  var arr = JSON.parse(txt.replace(/^```(json)?|```$/g, '').trim());
  if (!Array.isArray(arr) || arr.length !== texts.length) fail_('Kết quả dịch không khớp số lượng');
  return arr.map(function (x) { return String(x); });
}
function translateBatch_(list) {
  var out = {}, batch = [], size = 0;
  var flush = function () {
    if (!batch.length) return;
    var ko = gemini_(batch);
    batch.forEach(function (v, i) { out[v] = ko[i]; });
    batch = []; size = 0;
  };
  list.forEach(function (v) { if (size + v.length > 12000 || batch.length >= 40) flush(); batch.push(v); size += v.length; });
  flush();
  saveI18n_(Object.keys(out).map(function (k) { return { vi: k, ko: out[k], source: 'gemini' }; }), null, true);
  return out;
}

/** Khách truy cập bản KO: dịch các chuỗi còn thiếu */
function publicTranslate_(strings) {
  if (!Array.isArray(strings) || !strings.length) return { ok: true, i18n: {} };
  if (!props_().getProperty('GEMINI_API_KEY')) return { ok: true, i18n: {} };
  var c = CacheService.getScriptCache(), k = 'tr_count', n = +c.get(k) || 0;
  if (n >= CFG.TRANSLATE_PUBLIC_PER_HOUR) return { ok: true, i18n: {} };
  c.put(k, String(n + 1), 3600);
  var site = cachedSiteStrings_(), have = i18nMap_();
  var need = strings.slice(0, 120).map(function (x) { return String(x || '').trim(); }).filter(function (x, i, a) { return x && site[x] && !have[x] && a.indexOf(x) === i; }).slice(0, 60);
  if (!need.length) return { ok: true, i18n: {} };
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) return { ok: true, i18n: {} };
  try { var got = translateBatch_(need); } finally { lock.releaseLock(); }
  clearCache_();
  return { ok: true, i18n: got };
}

/** Quản trị: dịch toàn bộ chuỗi còn thiếu (chạy nhiều lần nếu nhiều nội dung) */
function translateAll_(force, s) {
  var t0 = Date.now();
  var site = Object.keys(siteStrings_(readAll_(false)));
  var have = force ? {} : i18nMap_();
  var need = site.filter(function (x) { return !have[x]; });
  var done = 0, chunk = [];
  while (need.length && Date.now() - t0 < 240000) {
    chunk = need.splice(0, 40);
    translateBatch_(chunk);
    done += chunk.length;
  }
  bump_();
  if (s) log_(s.u, 'translateAll', done + ' chuỗi');
  return { ok: true, translated: done, remaining: need.length };
}
