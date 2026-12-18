/**
 * Điểm vào Web App: doGet (đọc công khai) & doPost (ghi / quản trị)
 * Triển khai: Deploy › New deployment › Web app
 *   - Execute as: Me      - Who has access: Anyone
 */
function doGet(e) {
  var p = (e && e.parameter) || {};
  try {
    switch (p.action) {
      case 'public': return json_(publicPayload_(p.lang === 'ko' ? 'ko' : 'vi', p.nocache === '1'));
      case 'recent': return json_({ ok: true, items: recentLeads_() });
      case 'ping': return json_({ ok: true, version: version_(), time: new Date().toISOString() });
      default: return json_({ ok: false, error: 'Unknown action' });
    }
  } catch (err) { return json_({ ok: false, error: String(err.message || err) }); }
}

function doPost(e) {
  var body;
  try {
    if (!e || !e.postData || e.postData.length > 12 * 1024 * 1024) throw new Error('Payload quá lớn');
    body = JSON.parse(e.postData.contents || '{}');
  } catch (err) { return json_({ ok: false, error: 'Dữ liệu không hợp lệ' }); }
  try {
    var a = String(body.action || '');
    // ---------- công khai (có chống spam)
    if (a === 'lead') return json_(submitLead_(body));
    if (a === 'review') return json_(submitReview_(body));
    if (a === 'translate') return json_(publicTranslate_(body.strings));
    if (a === 'login') return json_(login_(body.username, body.password));
    // ---------- cần đăng nhập
    var s = auth_(body.token);
    var admin = function () { if (s.role !== 'admin') throw new Error('Không đủ quyền'); };
    switch (a) {
      case 'logout': return json_(logout_(body.token));
      case 'me': return json_({ ok: true, user: s.u, role: s.role });
      case 'getAll': return json_({ ok: true, data: readAll_(true), version: version_() });
      case 'save': return json_(saveItem_(body.collection, body.item, s, body.originalId ? String(body.originalId) : ''));
      case 'delete': return json_(deleteItem_(body.collection, body.id, s));
      case 'reorder': return json_(reorder_(body.collection, body.ids, s));
      case 'saveSettings': return json_(saveSettings_(body.settings, s));
      case 'upload': return json_(upload_(body, s));
      case 'listImages': return json_(listImages_());
      case 'deleteImage': return json_(deleteImage_(body.id, s));
      case 'listLeads': return json_(listLeads_(body));
      case 'updateLead': return json_(updateLead_(body, s));
      case 'deleteLead': admin(); return json_(deleteLead_(body.id, s));
      case 'getI18n': return json_({ ok: true, i18n: i18nAll_() });
      case 'saveI18n': return json_(saveI18n_(body.items, s));
      case 'translateAll': return json_(translateAll_(!!body.force, s));
      case 'changePassword': return json_(changePassword_(s.u, body.oldPassword, body.newPassword));
      case 'listUsers': admin(); return json_(listUsers_());
      case 'saveUser': admin(); return json_(saveUser_(body.user, s));
      case 'importAll': admin(); return json_(importAll_(body.data, body.i18n, s));
      case 'clearCache': return json_(clearCache_());
      case 'log': admin(); return json_(readLog_());
      default: return json_({ ok: false, error: 'Unknown action' });
    }
  } catch (err) {
    return json_({ ok: false, error: String(err.message || err), code: err.code || '' });
  }
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
function fail_(msg, code) { var e = new Error(msg); e.code = code || ''; throw e; }
function now_() { return new Date().toISOString(); }
function log_(user, action, detail) {
  try { sheet_(CFG.SHEET.log, ['time', 'user', 'action', 'detail']).appendRow([now_(), user, action, clean_(String(detail || ''), 300)]); } catch (e) { /* bỏ qua */ }
}
function readLog_() {
  var sh = sheet_(CFG.SHEET.log, ['time', 'user', 'action', 'detail']);
  var n = sh.getLastRow(); if (n < 2) return { ok: true, items: [] };
  var from = Math.max(2, n - 199);
  var rows = sh.getRange(from, 1, n - from + 1, 4).getValues().reverse();
  return { ok: true, items: rows.map(function (r) { return { time: r[0], user: r[1], action: r[2], detail: r[3] }; }) };
}
