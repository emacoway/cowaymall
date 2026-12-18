/**
 * Ảnh: tải trực tiếp lên thư mục Google Drive, chia sẻ "ai có link đều xem được",
 * trả về link ảnh nhúng được trên website.
 */
function folder_() {
  var id = props_().getProperty('DRIVE_FOLDER_ID');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) { /* tạo lại */ } }
  var f = DriveApp.createFolder(CFG.DRIVE_FOLDER_NAME);
  props_().setProperty('DRIVE_FOLDER_ID', f.getId());
  return f;
}
function subFolder_(name) {
  name = slug_(name || 'chung') || 'chung';
  var root = folder_(), it = root.getFoldersByName(name);
  return it.hasNext() ? it.next() : root.createFolder(name);
}
function imgUrl_(id) { return 'https://lh3.googleusercontent.com/d/' + id; }

function upload_(b, s) {
  var mime = String(b.mime || '').toLowerCase();
  if (CFG.UPLOAD_MIME.indexOf(mime) < 0) fail_('Chỉ nhận ảnh JPG, PNG, WEBP, GIF');
  var data = String(b.data || '').replace(/^data:[^,]+,/, '');
  if (!/^[A-Za-z0-9+/=]+$/.test(data)) fail_('Dữ liệu ảnh không hợp lệ');
  var bytes = Utilities.base64Decode(data);
  if (bytes.length > CFG.UPLOAD_MAX_BYTES) fail_('Ảnh vượt quá 8MB');
  // kiểm tra "magic bytes" để chắc chắn là ảnh thật
  var sig = bytes.slice(0, 12).map(function (x) { return (x & 255); });
  var ok = (sig[0] === 0xFF && sig[1] === 0xD8) || (sig[0] === 0x89 && sig[1] === 0x50) || (sig[0] === 0x47 && sig[1] === 0x49) || (sig[0] === 0x52 && sig[1] === 0x49 && sig[8] === 0x57 && sig[9] === 0x45);
  if (!ok) fail_('Tệp không phải ảnh hợp lệ');
  var ext = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' }[mime];
  var name = (slug_(String(b.name || 'anh').replace(/\.[a-z0-9]+$/i, '')) || 'anh') + '-' + Date.now() + '.' + ext;
  var file = subFolder_(b.folder).createFile(Utilities.newBlob(bytes, mime, name));
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  log_(s.u, 'upload', name);
  return { ok: true, id: file.getId(), url: imgUrl_(file.getId()), name: name };
}

function listImages_() {
  var out = [];
  var walk = function (f, path) {
    var files = f.getFiles();
    while (files.hasNext() && out.length < 400) {
      var x = files.next();
      if (/^image\//.test(x.getMimeType())) out.push({ id: x.getId(), name: x.getName(), folder: path, url: imgUrl_(x.getId()), size: x.getSize(), date: x.getDateCreated().toISOString() });
    }
    var subs = f.getFolders();
    while (subs.hasNext()) { var s = subs.next(); walk(s, s.getName()); }
  };
  walk(folder_(), '');
  out.sort(function (a, b) { return a.date < b.date ? 1 : -1; });
  return { ok: true, items: out };
}

function deleteImage_(id, s) {
  var f = DriveApp.getFileById(String(id));
  // chỉ cho phép xóa ảnh nằm trong thư mục của website
  var rootId = folder_().getId(), parents = f.getParents(), inside = false;
  while (parents.hasNext()) { var p = parents.next(); if (p.getId() === rootId) inside = true; else { var pp = p.getParents(); while (pp.hasNext()) if (pp.next().getId() === rootId) inside = true; } }
  if (!inside) fail_('Không có quyền xóa tệp này');
  f.setTrashed(true);
  log_(s.u, 'delete_image', f.getName());
  return { ok: true };
}
