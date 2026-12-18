/**
 * Kết nối trang quản trị với Google Apps Script.
 * Khi chưa cấu hình API_URL => CHẾ ĐỘ DEMO: dữ liệu lưu trong trình duyệt (localStorage),
 * website công khai trên cùng trình duyệt sẽ hiển thị ngay các thay đổi để bạn xem thử.
 */
import { hasApi, apiPost, LS, clearCache } from '../../assets/js/core/api.js';

export const DEMO = !hasApi();
const SKEY = 'cw_admin_session';
export const session = {
  get() { try { const s = JSON.parse(sessionStorage.getItem(SKEY)); return s && s.exp > Date.now() ? s : null; } catch { return null; } },
  set(s) { sessionStorage.setItem(SKEY, JSON.stringify(s)); },
  clear() { sessionStorage.removeItem(SKEY); },
};

export async function call(action, payload = {}) {
  if (!DEMO) {
    const s = session.get();
    try { return await apiPost({ action, token: s?.token, ...payload }); }
    catch (e) { if (e.code === 'AUTH') { session.clear(); location.reload(); } throw e; }
  }
  return demo(action, payload);
}

/* ---------------------------------------------------------------- DEMO */
const COLS = ['sections', 'banners', 'categories', 'products', 'news', 'promotions', 'reviews', 'faqs', 'showrooms', 'pages'];
async function load() {
  let d = LS.get('cw_demo_data');
  if (!d) { d = await (await fetch('../data/site-data.json', { cache: 'no-cache' })).json(); }
  // đánh giá khách gửi ở chế độ demo
  const pend = LS.get('cw_demo_reviews') || [];
  if (pend.length) { pend.forEach((r) => { if (!d.reviews.find((x) => x.id === r.id)) d.reviews.push({ ...r, visible: false, highlight: false, sample: false }); }); LS.set('cw_demo_reviews', []); persist(d); }
  return d;
}
function persist(d) { d._version = 'demo-' + Date.now(); LS.set('cw_demo_data', d); clearCache(); }
const slug = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
const err = (m) => { throw new Error(m); };

async function demo(action, p) {
  await new Promise((r) => setTimeout(r, 120));
  switch (action) {
    case 'login':
      if (p.username === 'admin' && p.password === 'admin123') return { ok: true, token: 'demo', user: 'admin', role: 'admin', expires: Date.now() + 6 * 3600e3 };
      return err('Sai tên đăng nhập hoặc mật khẩu (demo: admin / admin123)');
    case 'logout': return { ok: true };
    case 'getAll': return { ok: true, data: await load() };
    case 'save': {
      if (!COLS.includes(p.collection)) err('Bộ dữ liệu không hợp lệ');
      const d = await load(), it = { ...p.item };
      it.id = slug(it.id || it.slug || it.name || it.title || it.q) || 'item-' + Date.now();
      if (p.collection === 'products' || p.collection === 'news') it.slug = slug(it.slug || it.id);
      const list = d[p.collection], i = list.findIndex((x) => x.id === (p.originalId || it.id));
      if (i >= 0) list[i] = { ...list[i], ...it }; else { it.order = it.order ?? list.length + 1; list.push(it); }
      persist(d); return { ok: true, item: it };
    }
    case 'delete': { const d = await load(); d[p.collection] = d[p.collection].filter((x) => x.id !== p.id); persist(d); return { ok: true }; }
    case 'reorder': { const d = await load(); d[p.collection].forEach((x) => { const k = p.ids.indexOf(x.id); x.order = k < 0 ? 999 : k + 1; }); persist(d); return { ok: true }; }
    case 'saveSettings': { const d = await load(); Object.assign(d.settings, p.settings); persist(d); return { ok: true }; }
    case 'upload': return { ok: true, url: p.data, id: 'local-' + Date.now() };
    case 'listImages': {
      const d = await load(), set = new Set();
      JSON.stringify(d).replace(/"((?:assets\/img|https:\/\/lh3)[^"]+\.(?:svg|jpe?g|png|webp|gif)|https:\/\/lh3\.googleusercontent\.com\/d\/[\w-]+)"/g, (_, u) => set.add(u));
      return { ok: true, items: [...set].map((u, i) => ({ id: 'img' + i, url: u, name: u.split('/').pop(), folder: u.split('/').slice(-2, -1)[0] })) };
    }
    case 'deleteImage': return err('Chế độ demo không xoá ảnh');
    case 'listLeads': { let l = LS.get('cw_demo_leads') || []; if (p.status) l = l.filter((x) => x.status === p.status); return { ok: true, items: l }; }
    case 'updateLead': { const l = LS.get('cw_demo_leads') || []; const x = l.find((r) => r.id === p.id); if (x) { x.status = p.status; x.staffNote = p.staffNote; } LS.set('cw_demo_leads', l); return { ok: true }; }
    case 'deleteLead': { LS.set('cw_demo_leads', (LS.get('cw_demo_leads') || []).filter((r) => r.id !== p.id)); return { ok: true }; }
    case 'getI18n': {
      let base = {}; try { base = await (await fetch('../data/i18n-ko.json')).json(); } catch { /* */ }
      const m = { ...base, ...(LS.get('cw_demo_i18n') || {}) };
      return { ok: true, i18n: Object.entries(m).map(([vi, ko]) => ({ vi, ko, source: 'file' })) };
    }
    case 'saveI18n': { const m = LS.get('cw_demo_i18n') || {}; p.items.forEach((x) => (m[x.vi] = x.ko)); LS.set('cw_demo_i18n', m); clearCache(); return { ok: true }; }
    case 'translateAll': return err('Dịch tự động cần kết nối Google Apps Script + GEMINI_API_KEY (xem hướng dẫn).');
    case 'changePassword': return err('Chế độ demo không đổi mật khẩu.');
    case 'listUsers': return { ok: true, users: [{ username: 'admin', role: 'admin', active: true, lastLogin: '' }] };
    case 'saveUser': return err('Chế độ demo không quản lý người dùng.');
    case 'importAll': { if (!p.data || !p.data.products) err('Tệp dữ liệu không hợp lệ'); persist(p.data); if (p.i18n) LS.set('cw_demo_i18n', p.i18n); return { ok: true }; }
    case 'clearCache': clearCache(); return { ok: true };
    case 'log': return { ok: true, items: [] };
    case 'resetDemo': ['cw_demo_data', 'cw_demo_i18n', 'cw_demo_leads', 'cw_demo_reviews'].forEach((k) => localStorage.removeItem(k)); clearCache(); return { ok: true };
    default: return err('Không hỗ trợ: ' + action);
  }
}
