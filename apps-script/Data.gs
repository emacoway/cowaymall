/**
 * Đọc / ghi dữ liệu trên Google Sheet.
 * Mỗi bộ sưu tập (products, news...) là một tab; hàng 1 là tên cột.
 * Giá trị dạng mảng/đối tượng được lưu dưới dạng JSON trong ô.
 */

/* ---------------- tiện ích làm sạch dữ liệu */
function clean_(v, max) {
  v = String(v == null ? '' : v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
  return max ? v.slice(0, max) : v;
}
/** Loại bỏ script / thuộc tính sự kiện khỏi HTML (lớp bảo vệ thứ 2, trình duyệt còn lọc thêm) */
function cleanHtml_(s) {
  return String(s || '')
    .replace(/<(script|style|iframe|object|embed|form|svg|math)[\s\S]*?<\/\1\s*>/gi, '')
    .replace(/<(script|style|iframe|object|embed|form|svg|math|link|meta|base)\b[^>]*>/gi, '')
    .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(href|src)\s*=\s*("|')\s*(javascript|vbscript|data:text)[^"']*\2/gi, '$1="#"');
}
function cleanDeep_(v, depth) {
  depth = depth || 0;
  if (depth > 6) return null;
  if (v == null) return '';
  if (typeof v === 'string') return cleanHtml_(clean_(v, 60000));
  if (typeof v === 'number') return isFinite(v) ? v : 0;
  if (typeof v === 'boolean') return v;
  if (Array.isArray(v)) return v.slice(0, 300).map(function (x) { return cleanDeep_(x, depth + 1); });
  if (typeof v === 'object') {
    var o = {};
    Object.keys(v).slice(0, 120).forEach(function (k) { if (/^[\w-]{1,60}$/.test(k)) o[k] = cleanDeep_(v[k], depth + 1); });
    return o;
  }
  return '';
}
/** Chống "formula injection" khi ghi chuỗi vào Sheet */
function cell_(v) {
  if (v === true || v === false || typeof v === 'number') return v;
  if (v == null) return '';
  if (typeof v === 'object') return JSON.stringify(v);
  v = String(v);
  // giữ nguyên dạng chữ: công thức (=,+,-,@) và chuỗi trông giống số/ngày (SĐT 09..., "01"...)
  return /^[=+\-@\t\r]/.test(v) || /^[\d\s.,:/]+$/.test(v) || /^(TRUE|FALSE)$/i.test(v) ? "'" + v : v;
}
function uncell_(v) {
  if (typeof v === 'string') {
    var t = v.trim();
    if ((t.charAt(0) === '[' && t.slice(-1) === ']') || (t.charAt(0) === '{' && t.slice(-1) === '}')) { try { return JSON.parse(t); } catch (e) { /* giữ chuỗi */ } }
    if (t === 'TRUE') return true; if (t === 'FALSE') return false;
  }
  if (v instanceof Date) return Utilities.formatDate(v, 'Asia/Ho_Chi_Minh', 'yyyy-MM-dd');
  return v;
}

/* ---------------- phiên bản dữ liệu & cache */
function version_() { return props_().getProperty('DATA_VERSION') || '1'; }
function bump_() {
  props_().setProperty('DATA_VERSION', String(Date.now()));
  clearCache_();
}
function clearCache_() {
  var c = CacheService.getScriptCache();
  ['vi', 'ko'].forEach(function (l) { var n = +c.get('pub_' + l + '_n') || 0; var keys = ['pub_' + l + '_n']; for (var i = 0; i < n; i++) keys.push('pub_' + l + '_' + i); c.removeAll(keys); });
  c.remove('site_strings');
  return { ok: true };
}
function cachePut_(key, str) {
  var c = CacheService.getScriptCache(), size = 90000, n = Math.ceil(str.length / size), obj = {};
  for (var i = 0; i < n; i++) obj[key + '_' + i] = str.substr(i * size, size);
  obj[key + '_n'] = String(n);
  if (n < 50) c.putAll(obj, CFG.PUBLIC_CACHE_SECONDS);
}
function cacheGet_(key) {
  var c = CacheService.getScriptCache(), n = +c.get(key + '_n');
  if (!n) return null;
  var keys = []; for (var i = 0; i < n; i++) keys.push(key + '_' + i);
  var got = c.getAll(keys), out = '';
  for (var j = 0; j < n; j++) { if (got[keys[j]] == null) return null; out += got[keys[j]]; }
  return out;
}

/* ---------------- đọc bảng */
function readCollection_(name) {
  var sh = ss_().getSheetByName(name);
  if (!sh || sh.getLastRow() < 2) return [];
  var vals = sh.getDataRange().getValues(), head = vals.shift();
  return vals.filter(function (r) { return r[0] !== '' && r[0] != null; }).map(function (r) {
    var o = {};
    head.forEach(function (h, i) { if (h) o[h] = uncell_(r[i]); });
    if (o._extra && typeof o._extra === 'object') { Object.keys(o._extra).forEach(function (k) { if (o[k] === undefined) o[k] = o._extra[k]; }); delete o._extra; }
    if (o.visible === '' || o.visible == null) o.visible = true;
    return o;
  });
}
function readSettings_() {
  var sh = ss_().getSheetByName(CFG.SHEET.settings);
  var o = {};
  if (!sh || sh.getLastRow() < 2) return o;
  sh.getRange(2, 1, sh.getLastRow() - 1, 2).getValues().forEach(function (r) { if (r[0]) o[r[0]] = uncell_(r[1]); });
  return o;
}
function readAll_(includeHidden) {
  var d = { _version: version_(), settings: readSettings_() };
  CFG.COLLECTIONS.forEach(function (c) { d[c] = readCollection_(c); });
  if (!includeHidden) {
    CFG.COLLECTIONS.forEach(function (c) { d[c] = d[c].filter(function (x) { return x.visible !== false; }); });
    d.reviews = d.reviews.map(function (r) { var x = {}; Object.keys(r).forEach(function (k) { if (k !== 'phone') x[k] = r[k]; }); return x; });
    CFG.PRIVATE_SETTINGS.forEach(function (k) { delete d.settings[k]; });
  }
  return d;
}

/* ---------------- payload công khai (+ từ điển tiếng Hàn) */
function publicPayload_(lang, nocache) {
  var key = 'pub_' + lang;
  if (!nocache) { var hit = cacheGet_(key); if (hit) return JSON.parse(hit); }
  var data = readAll_(false);
  var out = { ok: true, data: data };
  if (lang === 'ko') {
    var dict = i18nMap_(), strs = siteStrings_(data), i18n = {};
    Object.keys(strs).forEach(function (s) { if (dict[s]) i18n[s] = dict[s]; });
    out.i18n = i18n;
  }
  cachePut_(key, JSON.stringify(out));
  return out;
}

/* ---------------- ghi bảng */
function ensureHeaders_(sh, keys) {
  var lastCol = Math.max(1, sh.getLastColumn());
  var head = sh.getLastRow() ? sh.getRange(1, 1, 1, lastCol).getValues()[0].filter(String) : [];
  var add = keys.filter(function (k) { return head.indexOf(k) < 0; });
  if (!head.length) { head = ['id']; add = keys.filter(function (k) { return k !== 'id'; }); }
  if (add.length) {
    head = head.concat(add);
    sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold').setBackground('#e8f1fb');
    sh.setFrozenRows(1);
  }
  return head;
}
function slug_(s) {
  return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
}
function checkCollection_(c) { if (CFG.COLLECTIONS.indexOf(c) < 0) fail_('Bộ dữ liệu không hợp lệ'); }

function saveItem_(collection, item, s, originalId) {
  checkCollection_(collection);
  if (!item || typeof item !== 'object') fail_('Thiếu dữ liệu');
  item = cleanDeep_(item);
  item.id = slug_(item.id || item.slug || item.name || item.title || item.q || ('item-' + Date.now()));
  if (!item.id) item.id = 'item-' + Date.now();
  if ('slug' in item || collection === 'products' || collection === 'news') item.slug = slug_(item.slug || item.id);
  item.updated = now_();
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var sh = sheet_(collection, ['id']);
    var head = ensureHeaders_(sh, Object.keys(item));
    var ids = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues().map(function (r) { return String(r[0]); }) : [];
    var idx = ids.indexOf(String(originalId || item.id));
    if (originalId && originalId !== item.id && ids.indexOf(item.id) >= 0) fail_('Mã "' + item.id + '" đã tồn tại');
    if (idx < 0) idx = ids.indexOf(item.id);
    if (idx < 0 && item.order == null) item.order = ids.length + 1;
    var row = head.map(function (h) { return cell_(item[h] === undefined ? '' : item[h]); });
    if (idx >= 0) {
      var old = sh.getRange(idx + 2, 1, 1, head.length).getValues()[0];
      row = row.map(function (v, i) { return item[head[i]] === undefined ? old[i] : v; });
      sh.getRange(idx + 2, 1, 1, head.length).setValues([row]);
    } else sh.appendRow(row);
  } finally { lock.releaseLock(); }
  bump_();
  log_(s.u, 'save', collection + '/' + item.id);
  return { ok: true, item: item, version: version_() };
}
function deleteItem_(collection, id, s) {
  checkCollection_(collection);
  var sh = ss_().getSheetByName(collection); if (!sh) return { ok: true };
  var ids = sh.getRange(2, 1, Math.max(1, sh.getLastRow() - 1), 1).getValues().map(function (r) { return String(r[0]); });
  var i = ids.indexOf(String(id));
  if (i >= 0) sh.deleteRow(i + 2);
  bump_(); log_(s.u, 'delete', collection + '/' + id);
  return { ok: true };
}
function reorder_(collection, ids, s) {
  checkCollection_(collection);
  var sh = ss_().getSheetByName(collection); if (!sh || !Array.isArray(ids)) return { ok: true };
  var head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0], oc = head.indexOf('order');
  if (oc < 0) { head = ensureHeaders_(sh, ['order']); oc = head.indexOf('order'); }
  var col = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues().map(function (r) { return String(r[0]); });
  var orders = col.map(function (id) { var k = ids.indexOf(id); return [k < 0 ? 999 : k + 1]; });
  sh.getRange(2, oc + 1, orders.length, 1).setValues(orders);
  bump_(); log_(s.u, 'reorder', collection);
  return { ok: true };
}
function saveSettings_(settings, s) {
  if (!settings || typeof settings !== 'object') fail_('Thiếu dữ liệu');
  settings = cleanDeep_(settings);
  var sh = sheet_(CFG.SHEET.settings, ['key', 'value', 'updated']);
  var rows = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues().map(function (r) { return r[0]; }) : [];
  Object.keys(settings).forEach(function (k) {
    var v = cell_(settings[k]), i = rows.indexOf(k);
    if (i >= 0) sh.getRange(i + 2, 2, 1, 2).setValues([[v, now_()]]);
    else { sh.appendRow([k, v, now_()]); rows.push(k); }
  });
  bump_(); log_(s.u, 'settings', Object.keys(settings).join(','));
  return { ok: true, version: version_() };
}
/** Nhập toàn bộ dữ liệu (JSON xuất từ trang quản trị hoặc data/site-data.json) */
function importAll_(data, i18n, s) {
  if (!data || typeof data !== 'object') fail_('Dữ liệu trống');
  var lock = LockService.getScriptLock(); lock.waitLock(30000);
  try {
    CFG.COLLECTIONS.forEach(function (c) {
      if (!Array.isArray(data[c])) return;
      var items = cleanDeep_(data[c]);
      var sh = sheet_(c, ['id']); sh.clear();
      var keys = ['id', 'order', 'visible'];
      items.forEach(function (it) { Object.keys(it).forEach(function (k) { if (keys.indexOf(k) < 0) keys.push(k); }); });
      sh.getRange(1, 1, 1, keys.length).setValues([keys]).setFontWeight('bold').setBackground('#e8f1fb'); sh.setFrozenRows(1);
      if (items.length) sh.getRange(2, 1, items.length, keys.length).setValues(items.map(function (it, i) { if (it.order == null) it.order = i + 1; return keys.map(function (k) { return cell_(it[k] === undefined ? '' : it[k]); }); }));
    });
    if (data.settings) {
      var st = sheet_(CFG.SHEET.settings, ['key', 'value', 'updated']); st.clear();
      var rows = [['key', 'value', 'updated']].concat(Object.keys(data.settings).map(function (k) { return [k, cell_(cleanDeep_(data.settings[k])), now_()]; }));
      st.getRange(1, 1, rows.length, 3).setValues(rows); st.getRange(1, 1, 1, 3).setFontWeight('bold').setBackground('#e8f1fb'); st.setFrozenRows(1);
    }
    if (i18n && typeof i18n === 'object') saveI18n_(Object.keys(i18n).map(function (k) { return { vi: k, ko: i18n[k] }; }), s, true);
  } finally { lock.releaseLock(); }
  bump_(); log_(s.u, 'importAll', 'ok');
  return { ok: true, version: version_() };
}
