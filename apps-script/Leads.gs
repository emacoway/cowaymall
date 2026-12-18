/**
 * Khách hàng đăng ký tư vấn (Leads) & đánh giá
 *  - Kiểm tra dữ liệu, chặn bot (honeypot + thời gian điền form), giới hạn tần suất
 *  - Thông báo email cho quản trị viên (Settings › notifyEmail)
 *  - Tự xóa dữ liệu cá nhân sau 90 ngày (trigger hằng ngày tạo trong setup())
 */
var LEAD_HEAD = ['id', 'created', 'name', 'phone', 'interest', 'product', 'mode', 'note', 'page', 'lang', 'status', 'staffNote', 'updated'];
var PHONE_RE = /^(0|\+?84)(3|5|7|8|9)\d{8}$/;

function leadSheet_() { return sheet_(CFG.SHEET.leads, LEAD_HEAD); }

function submitLead_(b) {
  if (b.website) return { ok: true };                      // honeypot
  if (+b.elapsed < 1500) return { ok: true };               // điền quá nhanh => bot
  var name = clean_(b.name, 60).trim(), phone = String(b.phone || '').replace(/[\s.\-()]/g, '');
  if (name.length < 2) fail_('Vui lòng nhập họ tên');
  if (!PHONE_RE.test(phone)) fail_('Số điện thoại không hợp lệ');
  var c = CacheService.getScriptCache();
  var h = +c.get('lead_h') || 0; if (h >= CFG.LEADS_PER_HOUR) fail_('Hệ thống đang bận, vui lòng gọi hotline', 'RATE');
  var pk = 'lead_p_' + phone, pc = +c.get(pk) || 0; if (pc >= CFG.LEADS_PER_PHONE_DAY) fail_('Bạn đã đăng ký, chuyên viên sẽ liên hệ sớm', 'RATE');
  c.put('lead_h', String(h + 1), 3600); c.put(pk, String(pc + 1), 86400);
  var row = {
    id: 'L' + Date.now().toString(36).toUpperCase(), created: now_(), name: name, phone: phone,
    interest: clean_(b.interest, 200), product: clean_(b.product, 80), mode: clean_(b.mode, 30), note: clean_(b.note, 500),
    page: clean_(b.page, 150), lang: b.lang === 'ko' ? 'ko' : 'vi', status: 'new', staffNote: '', updated: now_(),
  };
  var lock = LockService.getScriptLock(); lock.waitLock(15000);
  try { leadSheet_().appendRow(LEAD_HEAD.map(function (k) { return cell_(row[k]); })); } finally { lock.releaseLock(); }
  notify_(row);
  return { ok: true };
}
function notify_(row) {
  try {
    var to = readSettings_().notifyEmail;
    if (!to || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(to)) return;
    MailApp.sendEmail({
      to: to, subject: '[Coway Mall] Khách đăng ký tư vấn: ' + row.name,
      body: 'Họ tên: ' + row.name + '\nSĐT: ' + row.phone + '\nQuan tâm: ' + row.interest + '\nSản phẩm: ' + row.product + ' ' + row.mode + '\nGhi chú: ' + row.note + '\nTrang: ' + row.page + '\nThời gian: ' + row.created,
    });
  } catch (e) { /* hết hạn mức email */ }
}
function submitReview_(b) {
  if (b.website || +b.elapsed < 2000) return { ok: true };
  var name = clean_(b.name, 60).trim(), content = clean_(b.content, 1000).replace(/<[^>]*>/g, '').trim();
  if (name.length < 2 || content.length < 10) fail_('Thiếu thông tin');
  var c = CacheService.getScriptCache(), n = +c.get('rv_h') || 0;
  if (n > 30) fail_('Vui lòng thử lại sau', 'RATE');
  c.put('rv_h', String(n + 1), 3600);
  var phone = String(b.phone || '').replace(/[\s.\-()]/g, '');
  var item = { id: 'r' + Date.now().toString(36), visible: false, highlight: false, sample: false, name: name, phone: PHONE_RE.test(phone) ? phone : '', product: clean_(b.product, 80), rating: Math.max(1, Math.min(5, +b.rating || 5)), content: content, date: Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'yyyy-MM-dd') };
  var sh = sheet_('reviews', ['id']);
  var head = ensureHeaders_(sh, Object.keys(item));
  sh.appendRow(head.map(function (h) { return cell_(item[h] === undefined ? '' : item[h]); }));
  return { ok: true };
}

function leadRows_() {
  var sh = leadSheet_(); if (sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, LEAD_HEAD.length).getValues().map(function (r, i) { var o = { _row: i + 2 }; LEAD_HEAD.forEach(function (h, k) { o[h] = r[k] instanceof Date ? r[k].toISOString() : r[k]; }); return o; });
}
function listLeads_(b) {
  var rows = leadRows_().reverse();
  if (b.status) rows = rows.filter(function (r) { return r.status === b.status; });
  return { ok: true, items: rows.slice(0, Math.min(+b.limit || 500, 2000)) };
}
function updateLead_(b, s) {
  var r = leadRows_().filter(function (x) { return x.id === b.id; })[0]; if (!r) fail_('Không tìm thấy');
  var st = ['new', 'calling', 'done', 'cancel'].indexOf(b.status) >= 0 ? b.status : r.status;
  leadSheet_().getRange(r._row, 11, 1, 3).setValues([[st, cell_(clean_(b.staffNote != null ? b.staffNote : r.staffNote, 500)), now_()]]);
  log_(s.u, 'lead', b.id + ':' + st);
  return { ok: true };
}
function deleteLead_(id, s) {
  var r = leadRows_().filter(function (x) { return x.id === id; })[0];
  if (r) leadSheet_().deleteRow(r._row);
  log_(s.u, 'delete_lead', id);
  return { ok: true };
}
/** Danh sách khách vừa đăng ký (ẩn danh) cho hiệu ứng "bằng chứng xã hội" trên trang chủ */
function recentLeads_() {
  var c = CacheService.getScriptCache(), hit = c.get('recent');
  if (hit) return JSON.parse(hit);
  var rows = leadRows_().slice(-8).reverse(), now = Date.now();
  var out = rows.map(function (r) {
    var parts = String(r.name).trim().split(/\s+/), nm = parts.length > 1 ? parts[0] + ' ' + parts.slice(1).map(function (w) { return w.charAt(0) + '*'; }).join(' ') : parts[0].charAt(0) + '**';
    var mins = Math.max(1, Math.round((now - new Date(r.created).getTime()) / 60000));
    return { name: nm, what: 'đăng ký tư vấn', mins: mins };
  }).filter(function (x) { return x.mins <= 7 * 1440; });
  c.put('recent', JSON.stringify(out), 300);
  return out;
}
/** Chạy hằng ngày: xóa dữ liệu cá nhân quá 90 ngày (trừ khách đã chốt hợp đồng 'done') */
function purgeOldLeads() {
  var limit = Date.now() - CFG.LEAD_RETENTION_DAYS * 86400000, sh = leadSheet_();
  leadRows_().reverse().forEach(function (r) { if (new Date(r.created).getTime() < limit && r.status !== 'done') sh.deleteRow(r._row); });
}
