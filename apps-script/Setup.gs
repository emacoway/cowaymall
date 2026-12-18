/**
 * CÀI ĐẶT LẦN ĐẦU
 *  1. Mở Google Sheet mới › Tiện ích mở rộng › Apps Script › dán toàn bộ các tệp .gs + appsscript.json
 *  2. Chạy hàm setup() (cấp quyền khi được hỏi)
 *  3. Xem "Nhật ký thực thi" để lấy mật khẩu admin tạm thời (đổi ngay sau khi đăng nhập)
 *  4. Project Settings › Script Properties › thêm GEMINI_API_KEY
 *  5. Deploy › New deployment › Web app (Execute as: Me · Who has access: Anyone) › copy URL /exec
 *  6. Dán URL vào site/assets/js/config.js (API_URL) rồi vào trang quản trị › Dữ liệu › "Nhập dữ liệu mẫu"
 */
function setup() {
  sheet_(CFG.SHEET.settings, ['key', 'value', 'updated']);
  CFG.COLLECTIONS.forEach(function (c) { sheet_(c, ['id', 'order', 'visible']); });
  leadSheet_(); i18nSheet_(); sheet_(CFG.SHEET.users, USER_HEAD); sheet_(CFG.SHEET.log, ['time', 'user', 'action', 'detail']);
  var f = folder_();
  // Trigger xoá dữ liệu cá nhân quá hạn
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'purgeOldLeads') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('purgeOldLeads').timeBased().everyDays(1).atHour(3).create();
  var msg = 'Đã tạo các tab dữ liệu và thư mục ảnh: ' + f.getUrl();
  if (!users_().length) {
    var pass = 'Cw' + randomToken_().slice(0, 10) + '9';
    var salt = randomToken_().slice(0, 24);
    sheet_(CFG.SHEET.users, USER_HEAD).appendRow(['admin', hash_(pass, salt), salt, 'admin', true, now_(), '']);
    msg += '\n\nTài khoản quản trị: admin\nMật khẩu tạm thời: ' + pass + '\n(Hãy đổi mật khẩu ngay sau khi đăng nhập)';
  }
  Logger.log(msg);
  try { SpreadsheetApp.getUi().alert(msg); } catch (e) { /* chạy từ trình soạn thảo */ }
  ['Leads', 'Users', 'Log'].forEach(function (n) { try { ss_().getSheetByName(n).protect().setWarningOnly(true); } catch (e) { /* */ } });
  return msg;
}

/** Cấp lại mật khẩu admin khi quên (chạy trong trình soạn thảo Apps Script) */
function resetAdminPassword() {
  var u = users_().filter(function (x) { return x.username === 'admin'; })[0];
  var pass = 'Cw' + randomToken_().slice(0, 10) + '9', salt = randomToken_().slice(0, 24);
  var sh = sheet_(CFG.SHEET.users, USER_HEAD);
  if (u) sh.getRange(u._row, 2, 1, 4).setValues([[hash_(pass, salt), salt, 'admin', true]]);
  else sh.appendRow(['admin', hash_(pass, salt), salt, 'admin', true, now_(), '']);
  CacheService.getScriptCache().remove('fail_admin');
  Logger.log('Mật khẩu admin mới: ' + pass);
  try { SpreadsheetApp.getUi().alert('Mật khẩu admin mới: ' + pass); } catch (e) { /* */ }
}

/** Menu trên Google Sheet */
function onOpen() {
  try {
    SpreadsheetApp.getUi().createMenu('Coway Admin')
      .addItem('① Cài đặt lần đầu', 'setup')
      .addItem('Dịch nội dung còn thiếu sang tiếng Hàn (Gemini)', 'menuTranslate_')
      .addItem('Làm mới cache website', 'menuClear_')
      .addSeparator()
      .addItem('Cấp lại mật khẩu admin', 'resetAdminPassword')
      .addToUi();
  } catch (e) { /* */ }
}
function menuTranslate_() { var r = translateAll_(false, { u: 'menu' }); SpreadsheetApp.getUi().alert('Đã dịch ' + r.translated + ' chuỗi. Còn lại: ' + r.remaining); }
function menuClear_() { bump_(); SpreadsheetApp.getUi().alert('Đã làm mới cache. Website sẽ cập nhật trong vài phút.'); }
/** Khi chỉnh trực tiếp trên Sheet, tự làm mới cache để website cập nhật */
function onEdit(e) { try { props_().setProperty('DATA_VERSION', String(Date.now())); clearCache_(); } catch (err) { /* */ } }
