/** Tiện ích giao diện quản trị: thông báo, hộp thoại, thư viện ảnh */
import { esc } from '../../assets/js/core/html.js';
import { call } from './api.js';

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];

export function toast(msg, err = false) {
  const box = $('#toasts'); const d = document.createElement('div');
  d.className = 'toast' + (err ? ' is-err' : ''); d.textContent = msg; box.appendChild(d);
  setTimeout(() => d.remove(), err ? 6000 : 3000);
}

export function dialog({ title = '', body = '', wide = false, actions = '' }) {
  const m = document.createElement('div');
  m.className = 'dlg' + (wide ? ' dlg--wide' : '');
  m.innerHTML = `<div class="dlg__dim" data-x></div><div class="dlg__box" role="dialog" aria-modal="true"><div class="dlg__hd"><h3>${esc(title)}</h3><button type="button" class="ib" data-x aria-label="Đóng">✕</button></div><div class="dlg__bd"></div>${actions ? `<div class="dlg__ft">${actions}</div>` : ''}</div>`;
  const bd = $('.dlg__bd', m);
  if (typeof body === 'string') bd.innerHTML = body; else bd.appendChild(body);
  document.body.appendChild(m);
  const close = () => { m.remove(); document.removeEventListener('keydown', onKey); };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', onKey);
  m.addEventListener('click', (e) => { if (e.target.closest('[data-x]')) close(); });
  return { el: m, body: bd, close };
}

const imgSrc = (u) => (/^(https?:|data:|blob:)/.test(u) ? u : '../' + u);
/** Mở thư viện ảnh (ảnh trên Drive / ảnh đang dùng), trả về URL được chọn */
export function pickImage() {
  return new Promise(async (resolve) => {
    const d = dialog({ title: 'Thư viện ảnh', body: '<p class="muted">Đang tải...</p>', wide: true });
    let done = false;
    const finish = (v) => { if (done) return; done = true; d.close(); resolve(v); };
    d.el.addEventListener('click', (e) => { if (e.target.closest('[data-x]')) finish(null); });
    try {
      const r = await call('listImages');
      const items = r.items || [];
      d.body.innerHTML = `<input class="in" placeholder="Lọc theo tên..." data-q style="margin-bottom:12px"><div class="lib">${items.map((it) => `<button type="button" class="lib__it" data-u="${esc(it.url)}" title="${esc(it.name)}"><img src="${esc(imgSrc(it.url))}" alt="" loading="lazy"><span>${esc(it.name)}</span></button>`).join('') || '<p class="muted">Chưa có ảnh. Hãy dùng nút "Tải lên".</p>'}</div>`;
      d.body.addEventListener('click', (e) => { const b = e.target.closest('[data-u]'); if (b) finish(b.dataset.u); });
      $('[data-q]', d.body).addEventListener('input', (e) => { const q = e.target.value.toLowerCase(); $$('.lib__it', d.body).forEach((b) => (b.hidden = !b.title.toLowerCase().includes(q))); });
    } catch (er) { d.body.innerHTML = `<p class="err">${esc(er.message)}</p>`; }
  });
}

/** Hộp xác nhận trong trang (thay cho window.confirm) */
export function ask(msg, { ok = 'Đồng ý', danger = false } = {}) {
  return new Promise((resolve) => {
    const d = dialog({ title: 'Xác nhận', body: `<p>${esc(msg)}</p>`, actions: `<button type="button" class="btn-s btn-s--ghost" data-no>Huỷ</button><button type="button" class="btn${danger ? ' btn--danger' : ''}" data-yes>${esc(ok)}</button>` });
    let done = false; const fin = (v) => { if (done) return; done = true; d.close(); resolve(v); };
    d.el.addEventListener('click', (e) => { if (e.target.closest('[data-yes]')) fin(true); else if (e.target.closest('[data-no],[data-x]')) fin(false); });
    setTimeout(() => $('[data-yes]', d.el)?.focus(), 30);
  });
}
/** Hộp nhập liệu trong trang (thay cho window.prompt) */
export function askText(msg, placeholder = '') {
  return new Promise((resolve) => {
    const d = dialog({ title: msg, body: `<input class="in" data-v placeholder="${esc(placeholder)}">`, actions: `<button type="button" class="btn-s btn-s--ghost" data-no>Huỷ</button><button type="button" class="btn" data-yes>OK</button>` });
    let done = false; const fin = (v) => { if (done) return; done = true; d.close(); resolve(v); };
    const inp = $('[data-v]', d.el); setTimeout(() => inp.focus(), 30);
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') fin(inp.value.trim()); });
    d.el.addEventListener('click', (e) => { if (e.target.closest('[data-yes]')) fin(inp.value.trim()); else if (e.target.closest('[data-no],[data-x]')) fin(null); });
  });
}
export function download(name, text, type = 'application/json') {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
export const fmt = (n) => (Number(n) ? Number(n).toLocaleString('vi-VN') + '₫' : '—');
export const fdate = (d) => { if (!d) return ''; const x = new Date(d); return isNaN(x) ? d : x.toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' }); };
