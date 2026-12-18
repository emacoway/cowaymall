/**
 * TRANG QUẢN TRỊ COWAY MALL
 * Quản lý: khối trang chủ, banner, sản phẩm, danh mục, tin tức, khuyến mãi, đánh giá, FAQ, showroom,
 * chính sách, cài đặt (logo, màu, phông, SEO...), khách đăng ký, bản dịch tiếng Hàn, thư viện ảnh, người dùng.
 */
import { esc } from '../../assets/js/core/html.js';
import { icon } from '../../assets/js/core/icons.js';
import { CONFIG } from '../../assets/js/config.js';
import { call, session, DEMO } from './api.js';
import { COLLECTIONS, SECTION_FIELDS, SECTION_LABEL, SETTINGS_TABS } from './schema.js';
import { formHtml, bindForm, setFormContext, uploadFile, imgSrc } from './form.js';
import { $, $$, toast, dialog, download, fmt, fdate, ask } from './ui.js';

let DATA = null, ROLE = 'editor', USER = '';
const app = $('#app');
const clone = (o) => JSON.parse(JSON.stringify(o ?? null));
const byOrder = (a, b) => (+a.order || 0) - (+b.order || 0);
const thumb = (u) => (u ? `<img src="${esc(imgSrc(u))}" alt="" loading="lazy">` : `<span class="noimg">${icon('sparkle')}</span>`);
const siteLink = (col, it) => (col === 'products' ? `../san-pham/${it.slug || it.id}.html` : col === 'news' ? `../tin-tuc/${it.slug || it.id}.html` : '');

/* ================================================================ ĐĂNG NHẬP */
function loginView(msg = '') {
  app.innerHTML = `<div class="login"><form class="login__box" autocomplete="on">
    <div class="login__logo"><img src="../assets/img/brand/mark.svg" alt="" width="44" height="44"><div><b>Coway Mall</b><small>Trang quản trị</small></div></div>
    ${DEMO ? `<div class="demo-note"><b>Chế độ DEMO</b> — chưa kết nối Google Apps Script. Dữ liệu chỉ lưu trên trình duyệt này.<br>Đăng nhập: <code>admin</code> / <code>admin123</code></div>` : ''}
    <label class="fl" for="u">Tên đăng nhập</label><input class="in" id="u" name="username" autocomplete="username" required maxlength="40">
    <label class="fl" for="p">Mật khẩu</label><input class="in" id="p" name="password" type="password" autocomplete="current-password" required maxlength="200">
    <button class="btn" type="submit">Đăng nhập</button><p class="err" role="alert">${esc(msg)}</p>
    <p class="muted small">Phiên đăng nhập tự hết hạn sau 6 giờ. Tài khoản tạm khoá 15 phút nếu nhập sai 5 lần.</p></form></div>`;
  $('form', app).addEventListener('submit', async (e) => {
    e.preventDefault(); const b = $('button', app); b.disabled = true; b.textContent = 'Đang đăng nhập...';
    try {
      const r = await call('login', { username: $('#u').value.trim(), password: $('#p').value });
      session.set({ token: r.token, user: r.user, role: r.role, exp: r.expires || Date.now() + 6 * 3600e3 });
      boot();
    } catch (er) { loginView(er.message); }
  });
}

/* ================================================================ KHUNG */
const NAV = [
  ['Tổng quan', [['dashboard', 'Bảng điều khiển', 'sparkle']]],
  ['Nội dung website', [['sections', 'Trang chủ (các khối)', 'menu'], ['banners', 'Banner trang chủ', 'play'], ['products', 'Sản phẩm', 'drop'], ['categories', 'Danh mục', 'filter'], ['news', 'Tin tức', 'edit'], ['promotions', 'Khuyến mãi', 'gift'], ['reviews', 'Đánh giá', 'star'], ['faqs', 'Câu hỏi thường gặp', 'chat'], ['showrooms', 'Showroom', 'map'], ['pages', 'Chính sách & trang', 'shield']]],
  ['Khách hàng', [['leads', 'Khách đăng ký tư vấn', 'headset']]],
  ['Hệ thống', [['settings', 'Cài đặt chung & giao diện', 'tools'], ['i18n', 'Bản dịch tiếng Hàn', 'globe'], ['media', 'Thư viện ảnh', 'zoom'], ['users', 'Người dùng & phân quyền', 'user'], ['data', 'Dữ liệu & sao lưu', 'refresh'], ['log', 'Nhật ký thao tác', 'clock']]],
];
function shell() {
  const pending = (DATA.reviews || []).filter((r) => r.visible === false).length;
  app.innerHTML = `<div class="adm">
    <aside class="side" id="side"><div class="side__logo"><img src="../assets/img/brand/mark.svg" alt="" width="34" height="34"><div><b>Coway Mall</b><small>Admin</small></div></div>
      <nav>${NAV.map(([g, items]) => `<div class="side__g"><p>${g}</p>${items.map(([k, l, ic]) => `<a href="#/${k}" data-nav="${k}">${icon(ic)}<span>${l}</span>${k === 'reviews' && pending ? `<em>${pending}</em>` : ''}${k === 'leads' ? '<em data-lead-badge hidden></em>' : ''}</a>`).join('')}</div>`).join('')}</nav></aside>
    <div class="main"><header class="top"><button class="ib menu-btn" type="button" data-side aria-label="Menu">${icon('menu')}</button><h1 id="ttl"></h1>
      <div class="top__r">${DEMO ? '<span class="pill pill--warn">DEMO</span>' : '<span class="pill pill--ok">Đã kết nối Sheet</span>'}<a class="btn-s btn-s--ghost" href="../index.html" target="_blank" rel="noopener">${icon('globe')} Xem website</a>
      <div class="user"><button type="button" class="btn-s btn-s--ghost" data-user>${icon('user')} ${esc(USER)}</button><div class="user__menu" hidden><button type="button" data-pw>Đổi mật khẩu</button><button type="button" data-logout>Đăng xuất</button></div></div></div></header>
      <div id="view" class="view"></div></div></div>`;
  $('[data-side]').onclick = () => $('#side').classList.toggle('is-open');
  $('[data-user]').onclick = () => { const m = $('.user__menu'); m.hidden = !m.hidden; };
  $('[data-logout]').onclick = async () => { try { await call('logout'); } catch { /* */ } session.clear(); location.hash = ''; loginView(); };
  $('[data-pw]').onclick = changePassword;
  $$('.side a').forEach((a) => a.addEventListener('click', () => $('#side').classList.remove('is-open')));
}
function setOptions() {
  setFormContext({ options: {
    products: (DATA.products || []).slice().sort(byOrder).map((p) => ({ v: p.id, l: `${p.shortName || p.name} – ${p.model || ''}` })),
    categories: (DATA.categories || []).slice().sort(byOrder).map((c) => ({ v: c.id, l: c.name })),
  } });
}
function route() {
  const k = (location.hash.replace(/^#\//, '') || 'dashboard').split('?')[0];
  $$('[data-nav]').forEach((a) => a.classList.toggle('is-on', a.dataset.nav === k));
  const v = $('#view'); v.innerHTML = ''; v.scrollTop = 0;
  const views = { dashboard, sections, settings, leads, i18n, media, users, data: dataView, log: logView };
  const title = NAV.flatMap((g) => g[1]).find((x) => x[0] === k)?.[1] || '';
  $('#ttl').textContent = title;
  if (COLLECTIONS[k]) return collectionView(k);
  (views[k] || dashboard)();
}

/* ================================================================ BẢNG ĐIỀU KHIỂN */
async function dashboard() {
  const v = $('#view');
  const P = DATA.products || [];
  const pending = (DATA.reviews || []).filter((r) => r.visible === false).length;
  v.innerHTML = `<div class="cards">
    <a class="card" href="#/products"><span>${icon('drop')}</span><b>${P.filter((p) => p.visible !== false).length}<small>/${P.length}</small></b><p>Sản phẩm đang hiển thị</p></a>
    <a class="card" href="#/leads"><span>${icon('headset')}</span><b data-new>…</b><p>Khách mới chờ gọi</p></a>
    <a class="card" href="#/reviews"><span>${icon('star')}</span><b>${pending}</b><p>Đánh giá chờ duyệt</p></a>
    <a class="card" href="#/news"><span>${icon('edit')}</span><b>${(DATA.news || []).length}</b><p>Bài viết</p></a></div>
    <div class="cols"><section class="panel"><div class="panel__hd"><h2>Khách đăng ký gần đây</h2><a href="#/leads" class="link">Xem tất cả →</a></div><div data-recent class="muted">Đang tải...</div></section>
    <section class="panel"><div class="panel__hd"><h2>Thao tác nhanh</h2></div><div class="quick">
      <a class="btn-s" href="#/products?new">+ Thêm sản phẩm</a><a class="btn-s" href="#/news?new">+ Viết bài</a><a class="btn-s" href="#/banners">Đổi banner</a><a class="btn-s" href="#/settings">Đổi logo, màu sắc</a><a class="btn-s" href="#/i18n">Dịch tiếng Hàn</a>
    </div><div class="status"><p><b>Kết nối:</b> ${DEMO ? 'DEMO (localStorage). Cấu hình API_URL trong assets/js/config.js để dùng Google Sheet.' : 'Google Apps Script ✓'}</p><p><b>Phiên bản dữ liệu:</b> ${esc(DATA._version || '')}</p>
    <p class="muted small">Nội dung thay đổi hiển thị ngay trên website (cache trình duyệt ${CONFIG.CACHE_MINUTES} phút). Để cập nhật bản SEO tĩnh, chạy lại <code>node tools/build.mjs</code> (xem hướng dẫn).</p></div></section></div>`;
  try {
    const r = await call('listLeads', { limit: 50 });
    const items = r.items || [];
    if (!$('[data-new]', v)) return;
    $('[data-new]', v).textContent = items.filter((x) => x.status === 'new').length;
    $('[data-recent]', v).innerHTML = items.length ? `<table class="tbl"><tbody>${items.slice(0, 8).map((l) => `<tr><td>${fdate(l.created)}</td><td><b>${esc(l.name)}</b></td><td><a href="tel:${esc(l.phone)}">${esc(l.phone)}</a></td><td>${esc(l.product || l.interest || '')}</td><td><span class="st st--${esc(l.status)}">${STATUS[l.status] || l.status}</span></td></tr>`).join('')}</tbody></table>` : '<p class="muted">Chưa có khách đăng ký.</p>';
  } catch (e) { const el = $('[data-recent]', v); if (el) el.textContent = e.message; }
}

/* ================================================================ DANH SÁCH DỮ LIỆU */
function collectionView(col) {
  const S = COLLECTIONS[col];
  const v = $('#view');
  const list = () => (DATA[col] || []).slice().sort(byOrder);
  const filterVals = S.filterKey ? [...new Set((DATA[col] || []).map((x) => String(x[S.filterKey] ?? '')))] : [];
  v.innerHTML = `<div class="bar"><input class="in" type="search" placeholder="Tìm kiếm..." data-q>${S.filterKey ? `<select class="in" data-f><option value="">Tất cả</option>${filterVals.map((f) => `<option value="${esc(f)}">${esc(col === 'reviews' ? (f === 'false' ? 'Chờ duyệt' : 'Đã duyệt') : (DATA.categories || []).find((c) => c.id === f)?.name || f)}</option>`).join('')}</select>` : ''}
    <button class="btn" type="button" data-add>${icon('plus')} Thêm mới</button></div>
    <div class="tbl-wrap"><table class="tbl tbl--list"><thead><tr><th style="width:64px"></th><th>Nội dung</th><th style="width:110px">Hiển thị</th><th style="width:90px">Thứ tự</th><th style="width:150px"></th></tr></thead><tbody data-rows></tbody></table></div>`;
  const paint = () => {
    const q = $('[data-q]', v).value.toLowerCase(), f = $('[data-f]', v)?.value ?? '';
    const rows = list().filter((it) => (!q || JSON.stringify([it[S.titleKey], it[S.subKey], it.id]).toLowerCase().includes(q)) && (!f || String(it[S.filterKey] ?? '') === f));
    $('[data-rows]', v).innerHTML = rows.map((it, i) => `<tr data-id="${esc(it.id)}" class="${it.visible === false ? 'is-off' : ''}">
      <td>${S.thumbKey ? `<div class="th">${thumb(it[S.thumbKey])}</div>` : ''}</td>
      <td><b class="ttl">${esc(String(it[S.titleKey] || '(chưa đặt tên)').replace(/\n/g, ' '))}</b><small>${esc(String(it[S.subKey] || '').slice(0, 120))}</small>${S.meta ? `<small class="meta">${esc(S.meta(it, fmt))}</small>` : ''}</td>
      <td><label class="switch"><input type="checkbox" data-vis${it.visible !== false ? ' checked' : ''}><span></span></label></td>
      <td class="ord"><button class="ib" data-up ${i === 0 ? 'disabled' : ''} title="Lên">↑</button><button class="ib" data-down title="Xuống">↓</button></td>
      <td class="act"><button class="ib" data-edit title="Sửa">${icon('edit')}</button><button class="ib" data-dup title="Nhân bản">⧉</button>${siteLink(col, it) ? `<a class="ib" href="${esc(siteLink(col, it))}" target="_blank" rel="noopener" title="Xem">${icon('globe')}</a>` : ''}<button class="ib ib--del" data-del title="Xoá">✕</button></td></tr>`).join('') || '<tr><td colspan="5" class="muted center">Không có dữ liệu</td></tr>';
  };
  paint();
  $('[data-q]', v).addEventListener('input', paint);
  $('[data-f]', v)?.addEventListener('change', paint);
  $('[data-add]', v).onclick = () => editItem(col, null, paint);
  if (location.hash.includes('?new')) editItem(col, null, paint);
  v.addEventListener('click', async (e) => {
    const tr = e.target.closest('tr[data-id]'); if (!tr) return;
    const id = tr.dataset.id, it = (DATA[col] || []).find((x) => x.id === id);
    try {
      if (e.target.closest('[data-edit]') || (e.target.closest('td') && !e.target.closest('button,a,label') && e.target.closest('td').cellIndex === 1)) editItem(col, it, paint);
      else if (e.target.closest('[data-dup]')) { const c = clone(it); c.id = it.id + '-copy'; c.slug = c.id; c.visible = false; c.order = (DATA[col] || []).length + 1; if (c.name) c.name += ' (bản sao)'; if (c.title) c.title += ' (bản sao)'; await saveItem(col, c); paint(); }
      else if (e.target.closest('[data-del]')) { if (!await ask(`Xoá "${it[S.titleKey]}"? Không thể hoàn tác.`)) return; await call('delete', { collection: col, id }); DATA[col] = DATA[col].filter((x) => x.id !== id); toast('Đã xoá'); paint(); }
      else if (e.target.closest('[data-up]') || e.target.closest('[data-down]')) {
        const l = list(), i = l.findIndex((x) => x.id === id), j = i + (e.target.closest('[data-up]') ? -1 : 1);
        if (j < 0 || j >= l.length) return; [l[i], l[j]] = [l[j], l[i]]; l.forEach((x, k) => (x.order = k + 1));
        paint(); await call('reorder', { collection: col, ids: l.map((x) => x.id) }); toast('Đã lưu thứ tự');
      }
    } catch (er) { toast(er.message, true); }
  });
  v.addEventListener('change', async (e) => {
    if (!e.target.matches('[data-vis]')) return;
    const id = e.target.closest('tr').dataset.id, it = DATA[col].find((x) => x.id === id);
    try { it.visible = e.target.checked; await call('save', { collection: col, item: { id, visible: it.visible } }); e.target.closest('tr').classList.toggle('is-off', !it.visible); toast(it.visible ? 'Đã hiển thị' : 'Đã ẩn'); } catch (er) { toast(er.message, true); e.target.checked = !e.target.checked; }
  });
}

async function saveItem(col, item, originalId) {
  const r = await call('save', { collection: col, item, originalId });
  const saved = { ...item, ...(r.item || {}) };
  const list = DATA[col] || (DATA[col] = []);
  const i = list.findIndex((x) => x.id === (originalId || saved.id));
  if (i >= 0) list[i] = saved; else list.push(saved);
  setOptions();
  toast('Đã lưu ✓');
  return saved;
}

/** Ngăn chỉnh sửa (drawer) với các tab */
function editItem(col, it, after = () => {}, tabsOverride) {
  const S = COLLECTIONS[col] || {};
  const tabs = tabsOverride || S.tabs;
  const isNew = !it;
  const state = clone(it) || { visible: true };
  const originalId = it ? it.id : '';
  let dirty = false;
  const dr = document.createElement('div');
  dr.className = 'drawer';
  dr.innerHTML = `<div class="drawer__dim"></div><div class="drawer__panel" role="dialog" aria-modal="true">
    <div class="drawer__hd"><div><small>${esc(S.label || 'Khối trang chủ')}</small><h2>${isNew ? 'Thêm mới' : esc(String(it[S.titleKey] || SECTION_LABEL[it.type] || it.id).replace(/\n/g, ' '))}</h2></div>
      <div class="row">${!isNew && siteLink(col, it) ? `<a class="btn-s btn-s--ghost" href="${esc(siteLink(col, it))}" target="_blank" rel="noopener">${icon('globe')} Xem</a>` : ''}<button class="btn-s btn-s--ghost" type="button" data-cancel>Đóng</button><button class="btn" type="button" data-save>Lưu</button></div></div>
    ${tabs.length > 1 ? `<div class="dtabs">${tabs.map((t, i) => `<button type="button" class="${i ? '' : 'is-on'}" data-tab="${i}">${esc(t.name)}</button>`).join('')}</div>` : ''}
    <div class="drawer__bd">${tabs.map((t, i) => `<div class="dpane" data-pane="${i}"${i ? ' hidden' : ''}>${formHtml(t.fields, state)}</div>`).join('')}</div></div>`;
  document.body.appendChild(dr);
  document.documentElement.style.overflow = 'hidden';
  const allFields = tabs.flatMap((t) => t.fields);
  bindForm($('.drawer__bd', dr), allFields, state, { onChange: () => (dirty = true), folder: col });
  const close = async () => { if (dirty && !(await ask('Có thay đổi chưa lưu. Đóng không lưu?', { ok: 'Đóng không lưu', danger: true }))) return; dr.remove(); document.documentElement.style.overflow = ''; if (location.hash.includes('?new')) history.replaceState(null, '', location.hash.split('?')[0]); };
  $('[data-cancel]', dr).onclick = close; $('.drawer__dim', dr).onclick = close;
  $$('[data-tab]', dr).forEach((b) => (b.onclick = () => { $$('[data-tab]', dr).forEach((x) => x.classList.toggle('is-on', x === b)); $$('[data-pane]', dr).forEach((p) => (p.hidden = p.dataset.pane !== b.dataset.tab)); }));
  $('[data-save]', dr).onclick = async () => {
    const miss = allFields.filter((f) => f.req && !state[f.k]);
    if (miss.length) return toast('Vui lòng nhập: ' + miss.map((f) => f.label).join(', '), true);
    const b = $('[data-save]', dr); b.disabled = true; b.textContent = 'Đang lưu...';
    try { await saveItem(col, state, originalId); dirty = false; dr.remove(); document.documentElement.style.overflow = ''; after(); }
    catch (er) { toast(er.message, true); } finally { b.disabled = false; b.textContent = 'Lưu'; }
  };
  dr.addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.key === 's') { e.preventDefault(); $('[data-save]', dr).click(); } if (e.key === 'Escape') close(); });
}

/* ================================================================ KHỐI TRANG CHỦ */
function sections() {
  const v = $('#view');
  const paint = () => {
    const list = (DATA.sections || []).slice().sort(byOrder);
    v.innerHTML = `<p class="muted">Bật/tắt, sắp xếp thứ tự và chỉnh nội dung, màu nền, ảnh nền của từng khối trên trang chủ.</p>
      <div class="secs">${list.map((s, i) => `<div class="sec ${s.visible === false ? 'is-off' : ''}" data-id="${esc(s.id)}">
        <span class="sec__n">${i + 1}</span><span class="sec__sw" style="background:${/^#[0-9a-f]{3,8}$/i.test(s.bgColor || '') ? s.bgColor : '#fff'}"></span>
        <div class="sec__t"><b>${esc(SECTION_LABEL[s.type] || s.type)}</b><small>${esc(s.title || s.eyebrow || '')}</small></div>
        <label class="switch"><input type="checkbox" data-vis${s.visible !== false ? ' checked' : ''}><span></span></label>
        <button class="ib" data-up ${i ? '' : 'disabled'}>↑</button><button class="ib" data-down ${i === list.length - 1 ? 'disabled' : ''}>↓</button><button class="btn-s" data-edit>${icon('edit')} Sửa</button></div>`).join('')}</div>`;
  };
  paint();
  v.onclick = async (e) => {
    const row = e.target.closest('[data-id]'); if (!row) return;
    const s = DATA.sections.find((x) => x.id === row.dataset.id);
    try {
      if (e.target.closest('[data-edit]')) editItem('sections', s, paint, [{ name: SECTION_LABEL[s.type], fields: SECTION_FIELDS[s.type] || [] }]);
      if (e.target.closest('[data-up],[data-down]')) {
        const l = DATA.sections.slice().sort(byOrder), i = l.indexOf(s), j = i + (e.target.closest('[data-up]') ? -1 : 1);
        [l[i], l[j]] = [l[j], l[i]]; l.forEach((x, k) => (x.order = k + 1)); paint();
        await call('reorder', { collection: 'sections', ids: l.map((x) => x.id) }); toast('Đã lưu thứ tự');
      }
    } catch (er) { toast(er.message, true); }
  };
  v.onchange = async (e) => {
    if (!e.target.matches('[data-vis]')) return;
    const s = DATA.sections.find((x) => x.id === e.target.closest('[data-id]').dataset.id);
    s.visible = e.target.checked;
    try { await call('save', { collection: 'sections', item: { id: s.id, visible: s.visible } }); paint(); toast('Đã lưu'); } catch (er) { toast(er.message, true); }
  };
}

/* ================================================================ CÀI ĐẶT */
function settings() {
  const v = $('#view');
  const state = clone(DATA.settings || {});
  v.innerHTML = `<div class="dtabs dtabs--page">${SETTINGS_TABS.map((t, i) => `<button type="button" class="${i ? '' : 'is-on'}" data-tab="${i}">${esc(t.name)}</button>`).join('')}</div>
    <div class="panel">${SETTINGS_TABS.map((t, i) => `<div data-pane="${i}"${i ? ' hidden' : ''}>${formHtml(t.fields, state)}</div>`).join('')}</div>
    <div class="savebar"><span class="muted" data-dirty></span><button class="btn" type="button" data-save>Lưu cài đặt</button></div>`;
  $$('[data-tab]', v).forEach((b) => (b.onclick = () => { $$('[data-tab]', v).forEach((x) => x.classList.toggle('is-on', x === b)); $$('[data-pane]', v).forEach((p) => (p.hidden = p.dataset.pane !== b.dataset.tab)); }));
  bindForm($('.panel', v), SETTINGS_TABS.flatMap((t) => t.fields), state, { onChange: () => ($('[data-dirty]', v).textContent = 'Có thay đổi chưa lưu'), folder: 'cai-dat' });
  $('[data-save]', v).onclick = async () => {
    try { await call('saveSettings', { settings: state }); DATA.settings = state; $('[data-dirty]', v).textContent = ''; toast('Đã lưu cài đặt ✓'); } catch (er) { toast(er.message, true); }
  };
}

/* ================================================================ KHÁCH ĐĂNG KÝ */
const STATUS = { new: 'Mới', calling: 'Đang tư vấn', done: 'Đã chốt', cancel: 'Huỷ' };
async function leads() {
  const v = $('#view');
  v.innerHTML = `<div class="bar"><div class="seg">${[['', 'Tất cả'], ...Object.entries(STATUS)].map(([k, l], i) => `<button type="button" class="${i ? '' : 'is-on'}" data-st="${k}">${l}</button>`).join('')}</div><input class="in" type="search" placeholder="Tìm tên, SĐT..." data-q><button class="btn-s" data-csv>⬇ Xuất Excel (CSV)</button></div>
    <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Thời gian</th><th>Khách hàng</th><th>Quan tâm</th><th>Ghi chú khách</th><th>Trạng thái</th><th>Ghi chú nội bộ</th><th></th></tr></thead><tbody data-rows><tr><td colspan="7" class="muted">Đang tải...</td></tr></tbody></table></div>
    <p class="muted small">Dữ liệu cá nhân tự động xoá sau 90 ngày (trừ khách "Đã chốt"), đúng cam kết trên form đăng ký.</p>`;
  let items = [], st = '';
  const prodName = (id) => (DATA.products || []).find((p) => p.id === id)?.shortName || id;
  const paint = () => {
    if (!$('[data-q]', v)) return;
    const q = $('[data-q]', v).value.toLowerCase();
    const rows = items.filter((l) => (!st || l.status === st) && (!q || `${l.name} ${l.phone}`.toLowerCase().includes(q)));
    $('[data-rows]', v).innerHTML = rows.map((l) => `<tr data-id="${esc(l.id)}"><td class="nowrap">${fdate(l.created)}</td><td><b>${esc(l.name)}</b><br><a href="tel:${esc(l.phone)}">${esc(l.phone)}</a></td>
      <td>${esc(prodName(l.product) || '')} ${l.mode ? `<span class="pill">${esc(l.mode)}</span>` : ''}<br><small>${esc(l.interest || '')}</small></td><td><small>${esc(l.note || '')}</small></td>
      <td><select class="in in--sm" data-status>${Object.entries(STATUS).map(([k, lb]) => `<option value="${k}"${l.status === k ? ' selected' : ''}>${lb}</option>`).join('')}</select></td>
      <td><input class="in in--sm" data-note value="${esc(l.staffNote || '')}" placeholder="Ghi chú..."></td><td>${ROLE === 'admin' ? '<button class="ib ib--del" data-del>✕</button>' : ''}</td></tr>`).join('') || '<tr><td colspan="7" class="muted center">Chưa có dữ liệu</td></tr>';
  };
  try { items = (await call('listLeads', { limit: 2000 })).items || []; paint(); } catch (er) { toast(er.message, true); }
  $$('[data-st]', v).forEach((b) => (b.onclick = () => { st = b.dataset.st; $$('[data-st]', v).forEach((x) => x.classList.toggle('is-on', x === b)); paint(); }));
  $('[data-q]', v).oninput = paint;
  v.addEventListener('change', async (e) => {
    const tr = e.target.closest('tr[data-id]'); if (!tr) return;
    const l = items.find((x) => x.id === tr.dataset.id);
    if (e.target.matches('[data-status]')) l.status = e.target.value;
    if (e.target.matches('[data-note]')) l.staffNote = e.target.value;
    try { await call('updateLead', { id: l.id, status: l.status, staffNote: l.staffNote }); toast('Đã cập nhật'); } catch (er) { toast(er.message, true); }
  });
  v.addEventListener('click', async (e) => {
    if (e.target.closest('[data-csv]')) {
      const head = ['created', 'name', 'phone', 'interest', 'product', 'mode', 'note', 'status', 'staffNote', 'page', 'lang'];
      const q = (s) => `"${String(s ?? '').replace(/"/g, '""').replace(/^[=+\-@]/, "'$&")}"`;
      download(`khach-dang-ky-${new Date().toISOString().slice(0, 10)}.csv`, '\ufeff' + [head.join(','), ...items.map((l) => head.map((h) => q(l[h])).join(','))].join('\n'), 'text/csv');
    }
    const del = e.target.closest('[data-del]');
    if (del) { const id = del.closest('tr').dataset.id; if (!await ask('Xoá khách hàng này?')) return; try { await call('deleteLead', { id }); items = items.filter((x) => x.id !== id); paint(); } catch (er) { toast(er.message, true); } }
  });
}

/* ================================================================ BẢN DỊCH TIẾNG HÀN */
const NO_TR = /^(id|slug|model|link|url|href|image|imageMobile|img|icon|thumb|gallery|ogImage|bg\w*|color|hex|textColor|video|map\w*|date|startDate|endDate|order|visible|price|rental|hs1|hs2|rating|bestRank|featured|stock|category|product|productId|tag|tags|type|value|suffix|num|sample|highlight|phone|email|zalo|messenger|facebook|youtube|instagram|tiktok|shopee|logo\w*|favicon|siteUrl|gaId|_\w*|primary\w*|accent\w*|cta\w*|softBg|radius|fontFamily|hotline|taxCode|consultantPhoto|popupImage|notifyEmail|float\w*|show\w*|noticeVisible|popupVisible|noticeBg|noticeLink|popupLink|author|updated)$/;
function siteStrings(d) {
  const set = new Set();
  const walk = (v, k) => { if (k && NO_TR.test(k)) return; if (typeof v === 'string') { const s = v.trim(); if (s && /[À-ỹđĐ]/.test(s)) set.add(s); } else if (Array.isArray(v)) v.forEach((x) => walk(x)); else if (v && typeof v === 'object') Object.entries(v).forEach(([kk, vv]) => walk(vv, kk)); };
  const pub = { ...d }; ['sections', 'banners', 'categories', 'products', 'news', 'promotions', 'reviews', 'faqs', 'showrooms', 'pages'].forEach((c) => (pub[c] = (d[c] || []).filter((x) => x.visible !== false)));
  walk(pub); return [...set];
}
async function i18n() {
  const v = $('#view');
  v.innerHTML = `<div class="panel"><p>Bản tiếng Hàn được dịch tự động bằng <b>Gemini API</b> và lưu trong tab <code>I18N</code> của Google Sheet. Bạn có thể sửa tay bất kỳ câu nào — bản sửa tay được giữ nguyên.</p>
    <div class="row" style="margin-top:12px"><button class="btn" data-auto>${icon('sparkle')} Dịch tự động phần còn thiếu</button><button class="btn-s btn-s--ghost" data-force>Dịch lại toàn bộ</button><span class="muted" data-prog></span></div></div>
    <div class="bar"><input class="in" type="search" placeholder="Tìm..." data-q><label class="switch"><input type="checkbox" data-miss><span></span>Chỉ hiện câu chưa dịch</label><button class="btn-s" data-save-all disabled>Lưu các thay đổi</button></div>
    <div class="tbl-wrap"><table class="tbl tbl--i18n"><thead><tr><th>Tiếng Việt</th><th>Tiếng Hàn</th></tr></thead><tbody data-rows><tr><td colspan="2" class="muted">Đang tải...</td></tr></tbody></table></div>`;
  let map = {}; const changed = {};
  const load = async () => { const r = await call('getI18n'); map = {}; (r.i18n || []).forEach((x) => (map[x.vi] = x.ko)); };
  const paint = () => {
    if (!$('[data-q]', v)) return;
    const q = $('[data-q]', v).value.toLowerCase(), miss = $('[data-miss]', v).checked;
    const all = siteStrings(DATA);
    const rows = all.filter((s) => (!miss || !map[s]) && (!q || s.toLowerCase().includes(q) || String(map[s] || '').toLowerCase().includes(q)));
    $('[data-prog]', v).textContent = `Đã dịch ${all.filter((s) => map[s]).length}/${all.length} câu`;
    $('[data-rows]', v).innerHTML = rows.slice(0, 400).map((s) => `<tr><td><small>${esc(s.slice(0, 400))}</small></td><td><textarea class="in in--sm${map[s] ? '' : ' is-miss'}" rows="${Math.min(6, Math.ceil(s.length / 60))}" data-vi="${esc(s)}">${esc(changed[s] ?? map[s] ?? '')}</textarea></td></tr>`).join('') + (rows.length > 400 ? `<tr><td colspan="2" class="muted">… còn ${rows.length - 400} câu, hãy dùng ô tìm kiếm</td></tr>` : '');
  };
  try { await load(); paint(); } catch (er) { toast(er.message, true); }
  $('[data-q]', v).oninput = paint; $('[data-miss]', v).onchange = paint;
  v.addEventListener('input', (e) => { if (e.target.dataset.vi != null) { changed[e.target.dataset.vi] = e.target.value; $('[data-save-all]', v).disabled = false; } });
  $('[data-save-all]', v).onclick = async () => {
    try { await call('saveI18n', { items: Object.entries(changed).map(([vi, ko]) => ({ vi, ko, source: 'manual' })) }); Object.assign(map, changed); Object.keys(changed).forEach((k) => delete changed[k]); $('[data-save-all]', v).disabled = true; toast('Đã lưu bản dịch'); paint(); } catch (er) { toast(er.message, true); }
  };
  const run = async (force) => {
    const p = $('[data-prog]', v);
    try {
      let rem = 1, total = 0, first = true;
      while (rem > 0) { p.textContent = `Đang dịch bằng Gemini... (${total} câu)`; const r = await call('translateAll', { force: force && first }); first = false; total += r.translated; rem = r.remaining; if (!r.translated) break; }
      await load(); paint(); toast(`Đã dịch ${total} câu ✓`);
    } catch (er) { toast(er.message, true); p.textContent = ''; }
  };
  $('[data-auto]', v).onclick = () => run(false);
  $('[data-force]', v).onclick = async () => (await ask('Dịch lại toàn bộ sẽ ghi đè cả bản sửa tay. Tiếp tục?')) && run(true);
}

/* ================================================================ THƯ VIỆN ẢNH */
async function media() {
  const v = $('#view');
  v.innerHTML = `<div class="bar"><button class="btn" data-up>⬆ Tải ảnh lên ${DEMO ? '(demo: lưu trên trình duyệt)' : 'Google Drive'}</button><input class="in" type="search" placeholder="Lọc tên..." data-q></div><div class="lib lib--page" data-grid><p class="muted">Đang tải...</p></div>`;
  let items = [];
  const paint = () => { if (!$('[data-q]', v)) return; const q = $('[data-q]', v).value.toLowerCase(); $('[data-grid]', v).innerHTML = items.filter((it) => !q || it.name.toLowerCase().includes(q)).map((it) => `<div class="lib__it" data-id="${esc(it.id)}"><img src="${esc(imgSrc(it.url))}" alt="" loading="lazy"><span>${esc(it.name)}</span><div class="row"><button class="btn-s btn-s--ghost" data-copy="${esc(it.url)}">Copy link</button>${DEMO ? '' : '<button class="ib ib--del" data-del>✕</button>'}</div></div>`).join('') || '<p class="muted">Chưa có ảnh.</p>'; };
  const load = async () => { items = (await call('listImages')).items || []; paint(); };
  try { await load(); } catch (er) { toast(er.message, true); }
  $('[data-q]', v).oninput = paint;
  $('[data-up]', v).onclick = async () => { try { const u = await uploadFile('thu-vien'); if (u) { navigator.clipboard?.writeText(u); toast('Đã tải lên & copy link'); await load(); } } catch (er) { toast(er.message, true); } };
  v.addEventListener('click', async (e) => {
    const c = e.target.closest('[data-copy]'); if (c) { navigator.clipboard?.writeText(c.dataset.copy); toast('Đã copy link ảnh'); }
    const d = e.target.closest('[data-del]'); if (d) { if (!await ask('Chuyển ảnh vào thùng rác Drive? Hãy chắc chắn ảnh không còn được dùng.')) return; try { await call('deleteImage', { id: d.closest('[data-id]').dataset.id }); await load(); } catch (er) { toast(er.message, true); } }
  });
}

/* ================================================================ NGƯỜI DÙNG */
async function users() {
  const v = $('#view');
  if (ROLE !== 'admin') { v.innerHTML = '<p class="muted">Chỉ quản trị viên (admin) được quản lý người dùng.</p>'; return; }
  v.innerHTML = `<div class="panel"><h2>Thêm / cập nhật người dùng</h2><form class="grid" data-form>
    <div class="fg fg--third"><label class="fl">Tên đăng nhập</label><input class="in" name="username" required pattern="[a-z0-9._-]{3,40}"></div>
    <div class="fg fg--third"><label class="fl">Mật khẩu (≥10 ký tự, có chữ & số)</label><input class="in" name="password" type="password" autocomplete="new-password"></div>
    <div class="fg fg--third"><label class="fl">Vai trò</label><select class="in" name="role"><option value="editor">Biên tập viên (nội dung)</option><option value="admin">Quản trị viên (toàn quyền)</option></select></div>
    <div class="fg"><button class="btn" type="submit">Lưu người dùng</button> <small class="muted">Để trống mật khẩu khi chỉ đổi vai trò người dùng có sẵn.</small></div></form></div>
    <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Tên đăng nhập</th><th>Vai trò</th><th>Hoạt động</th><th>Đăng nhập gần nhất</th></tr></thead><tbody data-rows></tbody></table></div>`;
  const load = async () => { const r = await call('listUsers'); $('[data-rows]', v).innerHTML = r.users.map((u) => `<tr data-u="${esc(u.username)}" data-role="${esc(u.role)}"><td><b>${esc(u.username)}</b></td><td>${u.role === 'admin' ? 'Quản trị viên' : 'Biên tập viên'}</td><td><label class="switch"><input type="checkbox" data-act${u.active ? ' checked' : ''}><span></span></label></td><td>${fdate(u.lastLogin)}</td></tr>`).join(''); };
  try { await load(); } catch (er) { toast(er.message, true); }
  $('[data-form]', v).onsubmit = async (e) => { e.preventDefault(); const fd = Object.fromEntries(new FormData(e.target)); try { await call('saveUser', { user: fd }); toast('Đã lưu người dùng'); e.target.reset(); await load(); } catch (er) { toast(er.message, true); } };
  v.addEventListener('change', async (e) => { if (!e.target.matches('[data-act]')) return; const tr = e.target.closest('tr'); try { await call('saveUser', { user: { username: tr.dataset.u, role: tr.dataset.role, active: e.target.checked } }); toast('Đã cập nhật'); } catch (er) { toast(er.message, true); e.target.checked = !e.target.checked; } });
}
function changePassword() {
  const d = dialog({ title: 'Đổi mật khẩu', body: `<form class="grid" data-pwf><div class="fg"><label class="fl">Mật khẩu hiện tại</label><input class="in" type="password" name="oldPassword" required autocomplete="current-password"></div><div class="fg"><label class="fl">Mật khẩu mới (≥10 ký tự, có chữ & số)</label><input class="in" type="password" name="newPassword" required minlength="10" autocomplete="new-password"></div><div class="fg"><button class="btn" type="submit">Đổi mật khẩu</button></div></form>` });
  $('[data-pwf]', d.el).onsubmit = async (e) => { e.preventDefault(); try { await call('changePassword', Object.fromEntries(new FormData(e.target))); toast('Đã đổi mật khẩu'); d.close(); } catch (er) { toast(er.message, true); } };
}

/* ================================================================ DỮ LIỆU & SAO LƯU */
function dataView() {
  const v = $('#view');
  v.innerHTML = `<div class="cols">
    <section class="panel"><h2>Sao lưu</h2><p class="muted">Tải toàn bộ nội dung website (và bản dịch tiếng Hàn) về máy dưới dạng JSON. Có thể dùng để khôi phục hoặc build trang SEO tĩnh.</p><div class="row"><button class="btn" data-export>⬇ Tải bản sao lưu</button></div></section>
    <section class="panel"><h2>Khôi phục / Nhập dữ liệu</h2><p class="muted">Ghi đè toàn bộ nội dung bằng tệp JSON. ${ROLE !== 'admin' ? '<b>Chỉ admin.</b>' : ''}</p><div class="row"><button class="btn-s" data-import ${ROLE !== 'admin' ? 'disabled' : ''}>⬆ Nhập từ tệp JSON</button><button class="btn-s btn-s--ghost" data-seed ${ROLE !== 'admin' ? 'disabled' : ''}>Nhập dữ liệu mẫu (15 sản phẩm)</button></div></section>
    <section class="panel"><h2>Cache</h2><p class="muted">Website tự cập nhật sau khi lưu. Nếu chưa thấy thay đổi, làm mới cache.</p><button class="btn-s" data-cache>Làm mới cache</button>${DEMO ? ' <button class="btn-s btn-s--ghost" data-reset>Khôi phục dữ liệu demo ban đầu</button>' : ''}</section>
    <section class="panel"><h2>Cập nhật bản SEO tĩnh</h2><p class="muted">Để Google & AI đọc nội dung mới nhất, build lại trang tĩnh:</p><pre class="code">API_URL=${esc(CONFIG.API_URL || 'https://script.google.com/macros/s/.../exec')} \\\nnode tools/build.mjs</pre><p class="muted small">Hoặc dùng GitHub Actions/Netlify build theo lịch (xem README).</p></section></div>`;
  v.onclick = async (e) => {
    try {
      if (e.target.closest('[data-export]')) { const r = await call('getI18n'); const i = {}; (r.i18n || []).forEach((x) => x.ko && (i[x.vi] = x.ko)); download(`coway-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify({ data: DATA, i18n: i }, null, 1)); }
      if (e.target.closest('[data-import]')) {
        const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'application/json,.json';
        inp.onchange = async () => { try { const j = JSON.parse(await inp.files[0].text()); const data = j.data || j; if (!data.products) throw new Error('Tệp không đúng định dạng'); if (!await ask('Ghi đè toàn bộ dữ liệu hiện tại?')) return; await call('importAll', { data, i18n: j.i18n }); toast('Đã nhập dữ liệu'); boot(); } catch (er) { toast(er.message, true); } };
        inp.click();
      }
      if (e.target.closest('[data-seed]')) { if (!await ask('Nhập dữ liệu mẫu sẽ GHI ĐÈ dữ liệu hiện tại. Tiếp tục?')) return; const data = await (await fetch('../data/site-data.json', { cache: 'no-cache' })).json(); let i18 = {}; try { i18 = await (await fetch('../data/i18n-ko.json')).json(); } catch { /* */ } toast('Đang nhập...'); await call('importAll', { data, i18n: i18 }); toast('Đã nhập dữ liệu mẫu ✓'); boot(); }
      if (e.target.closest('[data-cache]')) { await call('clearCache'); toast('Đã làm mới cache'); }
      if (e.target.closest('[data-reset]')) { if (!await ask('Xoá mọi thay đổi demo?')) return; await call('resetDemo'); toast('Đã khôi phục'); boot(); }
    } catch (er) { toast(er.message, true); }
  };
}
async function logView() {
  const v = $('#view');
  if (ROLE !== 'admin') { v.innerHTML = '<p class="muted">Chỉ admin.</p>'; return; }
  try { const r = await call('log'); v.innerHTML = `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Thời gian</th><th>Người dùng</th><th>Thao tác</th><th>Chi tiết</th></tr></thead><tbody>${(r.items || []).map((x) => `<tr><td class="nowrap">${fdate(x.time)}</td><td>${esc(x.user)}</td><td>${esc(x.action)}</td><td><small>${esc(x.detail)}</small></td></tr>`).join('') || '<tr><td colspan="4" class="muted">Chưa có nhật ký</td></tr>'}</tbody></table></div>`; } catch (er) { toast(er.message, true); }
}

/* ================================================================ KHỞI ĐỘNG */
async function boot() {
  const s = session.get();
  if (!s) return loginView();
  USER = s.user; ROLE = s.role;
  app.innerHTML = '<div class="loading">Đang tải dữ liệu...</div>';
  try { DATA = (await call('getAll')).data; }
  catch (er) { session.clear(); return loginView(er.message); }
  CollectionsDefaults();
  setOptions(); shell(); route();
}
function CollectionsDefaults() { Object.keys(COLLECTIONS).concat('sections').forEach((c) => (DATA[c] = DATA[c] || [])); DATA.settings = DATA.settings || {}; }
window.addEventListener('hashchange', () => DATA && route());
window.addEventListener('beforeunload', (e) => { if (document.querySelector('.drawer')) { e.preventDefault(); e.returnValue = ''; } });
boot();
