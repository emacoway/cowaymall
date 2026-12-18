/**
 * Đăng nhập & phân quyền
 *  - Mật khẩu: SHA-256 + salt riêng, lặp nhiều vòng (không lưu mật khẩu gốc)
 *  - Phiên: token ngẫu nhiên lưu trong CacheService (hết hạn sau 6 giờ)
 *  - Chống dò mật khẩu: khóa tài khoản 15 phút sau 5 lần sai
 *  - Vai trò: admin (toàn quyền) | editor (nội dung, không quản lý người dùng / nhập dữ liệu)
 */
var USER_HEAD = ['username', 'hash', 'salt', 'role', 'active', 'created', 'lastLogin'];

function hash_(password, salt) {
  var h = salt + ':' + password;
  for (var i = 0; i < CFG.HASH_ROUNDS; i++) {
    h = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, h + salt, Utilities.Charset.UTF_8).map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('');
  }
  return h;
}
function randomToken_() { return (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''); }
function safeEq_(a, b) { if (a.length !== b.length) return false; var r = 0; for (var i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; }

function users_() {
  var sh = sheet_(CFG.SHEET.users, USER_HEAD);
  if (sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, USER_HEAD.length).getValues().map(function (r, i) { var o = { _row: i + 2 }; USER_HEAD.forEach(function (h, k) { o[h] = r[k]; }); return o; });
}

function login_(username, password) {
  username = clean_(username, 40).trim().toLowerCase();
  password = String(password || '');
  if (!username || !password || password.length > 200) fail_('Thiếu tên đăng nhập hoặc mật khẩu');
  var c = CacheService.getScriptCache(), fk = 'fail_' + username, fails = +c.get(fk) || 0;
  if (fails >= CFG.MAX_LOGIN_FAIL) fail_('Tài khoản tạm khóa 15 phút do nhập sai nhiều lần', 'LOCKED');
  var gk = 'fail_all', gf = +c.get(gk) || 0;
  if (gf > 60) fail_('Hệ thống tạm khóa đăng nhập, vui lòng thử lại sau', 'LOCKED');
  var u = users_().filter(function (x) { return String(x.username).toLowerCase() === username && (x.active === true || x.active === 'TRUE'); })[0];
  Utilities.sleep(300 + Math.floor(Math.random() * 300));
  if (!u || !safeEq_(hash_(password, u.salt), String(u.hash))) {
    c.put(fk, String(fails + 1), CFG.LOCK_SECONDS); c.put(gk, String(gf + 1), 900);
    log_(username, 'login_fail', '');
    fail_('Sai tên đăng nhập hoặc mật khẩu');
  }
  c.remove(fk);
  var token = randomToken_();
  c.put('sess_' + token, JSON.stringify({ u: u.username, role: u.role || 'editor' }), CFG.SESSION_SECONDS);
  sheet_(CFG.SHEET.users, USER_HEAD).getRange(u._row, 7).setValue(now_());
  log_(u.username, 'login', '');
  return { ok: true, token: token, user: u.username, role: u.role || 'editor', expires: Date.now() + CFG.SESSION_SECONDS * 1000 };
}
function auth_(token) {
  if (!token || !/^[a-f0-9]{64}$/.test(String(token))) fail_('Vui lòng đăng nhập', 'AUTH');
  var s = CacheService.getScriptCache().get('sess_' + token);
  if (!s) fail_('Phiên đăng nhập đã hết hạn', 'AUTH');
  return JSON.parse(s);
}
function logout_(token) { CacheService.getScriptCache().remove('sess_' + token); return { ok: true }; }

function validPassword_(p) {
  p = String(p || '');
  if (p.length < 10 || !/[a-z]/i.test(p) || !/\d/.test(p)) fail_('Mật khẩu tối thiểu 10 ký tự, gồm chữ và số');
  return p;
}
function changePassword_(username, oldP, newP) {
  var u = users_().filter(function (x) { return x.username === username; })[0];
  if (!u || !safeEq_(hash_(String(oldP || ''), u.salt), String(u.hash))) fail_('Mật khẩu hiện tại không đúng');
  validPassword_(newP);
  var salt = randomToken_().slice(0, 24);
  sheet_(CFG.SHEET.users, USER_HEAD).getRange(u._row, 2, 1, 2).setValues([[hash_(newP, salt), salt]]);
  log_(username, 'change_password', '');
  return { ok: true };
}
function listUsers_() {
  return { ok: true, users: users_().map(function (u) { return { username: u.username, role: u.role, active: u.active === true || u.active === 'TRUE', created: u.created, lastLogin: u.lastLogin }; }) };
}
function saveUser_(user, s) {
  if (!user) fail_('Thiếu dữ liệu');
  var name = clean_(user.username, 40).trim().toLowerCase();
  if (!/^[a-z0-9._-]{3,40}$/.test(name)) fail_('Tên đăng nhập 3–40 ký tự: chữ, số, . _ -');
  var role = user.role === 'admin' ? 'admin' : 'editor';
  var sh = sheet_(CFG.SHEET.users, USER_HEAD);
  var u = users_().filter(function (x) { return x.username === name; })[0];
  if (u) {
    if (name === s.u && (role !== 'admin' || user.active === false)) fail_('Không thể tự hạ quyền hoặc khóa chính mình');
    sh.getRange(u._row, 4, 1, 2).setValues([[role, user.active !== false]]);
    if (user.password) { validPassword_(user.password); var salt = randomToken_().slice(0, 24); sh.getRange(u._row, 2, 1, 2).setValues([[hash_(user.password, salt), salt]]); }
  } else {
    validPassword_(user.password);
    var salt2 = randomToken_().slice(0, 24);
    sh.appendRow([name, hash_(user.password, salt2), salt2, role, true, now_(), '']);
  }
  log_(s.u, 'save_user', name + ':' + role);
  return { ok: true };
}
