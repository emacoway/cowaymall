/** Hành vi giao diện chung: header, tìm kiếm, menu mobile, modal, toast, hiệu ứng cuộn, bộ đếm */
import { t } from '../core/i18n.js';
import { ctx, products, productHref, asset, href, S, visible } from '../core/ctx.js';
import { esc, safeUrl, sanitize } from '../core/html.js';

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const on = (el, ev, fn, opt) => el && el.addEventListener(ev, fn, opt);
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- toast */
export function toast(msg, err = false) {
  const box = $('[data-toasts]'); if (!box) return;
  const d = document.createElement('div'); d.className = 'toast' + (err ? ' is-err' : ''); d.textContent = msg;
  box.appendChild(d); setTimeout(() => d.remove(), 3600);
}

/* ---------- modal */
let lastFocus = null;
export function openModal(name) {
  const m = $(`[data-modal="${name}"]`); if (!m) return null;
  lastFocus = document.activeElement;
  m.classList.add('is-open'); m.setAttribute('aria-hidden', 'false'); document.documentElement.style.overflow = 'hidden';
  setTimeout(() => (m.querySelector('input:not([type=hidden]):not([tabindex="-1"]), button, a') || m).focus(), 60);
  return m;
}
export function closeModal(m) {
  m = m || $('.modal.is-open'); if (!m) return;
  m.classList.remove('is-open'); m.setAttribute('aria-hidden', 'true'); document.documentElement.style.overflow = '';
  lastFocus && lastFocus.focus && lastFocus.focus();
}

/* ---------- theme from settings (màu, phông) */
export function applyTheme(st = {}) {
  const r = document.documentElement.style;
  const ok = (c) => /^#[0-9a-f]{3,8}$/i.test(c || '');
  const map = { primaryColor: '--c-primary', primaryDark: '--c-primary-dark', accentColor: '--c-accent', ctaColor: '--c-cta', textColor: '--c-text', bgColor: '--c-bg', softBg: '--c-soft' };
  Object.entries(map).forEach(([k, v]) => ok(st[k]) && r.setProperty(v, st[k]));
  if (ok(st.primaryColor)) r.setProperty('--c-primary-50', `color-mix(in srgb, ${st.primaryColor} 9%, #fff)`);
  if (+st.radius >= 0 && +st.radius <= 40) r.setProperty('--radius', st.radius + 'px');
  const fonts = { 'Be Vietnam Pro': 'Be+Vietnam+Pro', 'Inter': 'Inter', 'Roboto': 'Roboto', 'Noto Sans': 'Noto+Sans', 'Nunito Sans': 'Nunito+Sans', 'Montserrat': 'Montserrat' };
  if (st.fontFamily && fonts[st.fontFamily] && st.fontFamily !== 'Be Vietnam Pro') {
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = `https://fonts.googleapis.com/css2?family=${fonts[st.fontFamily]}:wght@400;500;600;700;800&display=swap`; document.head.appendChild(l);
    r.setProperty('--font', `"${st.fontFamily}", "Pretendard Variable", Pretendard, -apple-system, "Segoe UI", Roboto, Arial, sans-serif`);
  }
  if (/^G-[A-Z0-9]{4,}$/.test(st.gaId || '') && !window.__ga) {
    window.__ga = 1; window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date()); window.gtag('config', st.gaId, { anonymize_ip: true });
    const s = document.createElement('script'); s.async = true; s.src = `https://www.googletagmanager.com/gtag/js?id=${st.gaId}`; document.head.appendChild(s);
  }
}
export const track = (ev, p) => { try { window.gtag && window.gtag('event', ev, p); } catch { /* */ } };

/* ---------- header: sticky/ẩn khi cuộn, thanh thông báo */
export function mountHeader() {
  if (!window.__cwScroll) {
    window.__cwScroll = 1;
    let lastY = scrollY, ticking = false;
    const onScroll = () => {
      const y = scrollY, hd = $('[data-header]'), totop = $('[data-totop]');
      if (hd) { hd.classList.toggle('is-scrolled', y > 10); hd.classList.toggle('is-hidden', y > 400 && y > lastY && !document.querySelector('.gnb__item:hover')); }
      const tabs = $('[data-pd-tabs]'); if (tabs) tabs.classList.toggle('is-top', !!hd && hd.classList.contains('is-hidden'));
      totop && totop.classList.toggle('is-show', y > 700);
      lastY = y; ticking = false;
    };
    on(window, 'scroll', () => { if (!ticking) { requestAnimationFrame(onScroll); ticking = true; } }, { passive: true });
    onScroll();
    on(document, 'click', (e) => { if (e.target.closest('[data-totop]')) scrollTo({ top: 0, behavior: reduce() ? 'auto' : 'smooth' }); });
  }
  const tb = $('[data-topbar]');
  if (tb) { if (sessionStorage.getItem('cw_topbar') === '0') tb.hidden = true; on($('[data-topbar-close]'), 'click', () => { tb.hidden = true; sessionStorage.setItem('cw_topbar', '0'); }); }
  // mega menu: đổi danh mục khi rê chuột
  $$('[data-mega-cat]').forEach((a) => on(a, 'mouseenter', () => {
    $$('[data-mega-cat]').forEach((x) => x.classList.toggle('is-on', x === a));
    $$('[data-mega-panel]').forEach((p) => (p.hidden = p.dataset.megaPanel !== a.dataset.megaCat));
  }));
  // ghi nhớ ngôn ngữ
  $$('[data-lang]').forEach((a) => on(a, 'click', () => { try { localStorage.setItem('cw_lang', a.dataset.lang); } catch { /* */ } }));
}

/* ---------- tìm kiếm tức thì */
export function mountSearch() {
  const panel = $('[data-search]'); if (!panel) return;
  const input = $('#q', panel), res = $('[data-search-res]', panel), kw = $('[data-search-kw]', panel);
  const open = () => { panel.classList.add('is-open'); setTimeout(() => input.focus(), 50); document.documentElement.style.overflow = 'hidden'; };
  const close = () => { panel.classList.remove('is-open'); document.documentElement.style.overflow = ''; };
  $$('[data-search-open]').forEach((b) => on(b, 'click', open));
  on($('[data-search-close]', panel), 'click', close);
  on(panel, 'click', (e) => { if (e.target === panel) close(); });
  const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
  on(input, 'input', () => {
    const q = norm(input.value.trim());
    kw.hidden = !!q;
    if (!q) { res.innerHTML = ''; return; }
    const hits = products().filter((p) => norm([p.name, p.shortName, p.model, t(p.name), (p.tags || []).join(' '), (p.hashtags || []).join(' ')].join(' ')).includes(q)).slice(0, 6);
    res.innerHTML = hits.length ? hits.map((p) => `<a href="${esc(productHref(p))}"><img src="${esc(safeUrl(asset(p.thumb), { img: true }))}" alt="" width="56" height="56"><span><b>${esc(t(p.shortName))}</b><small>${esc(p.model)}</small></span></a>`).join('') : `<p class="text-muted">${esc(t('Không tìm thấy sản phẩm phù hợp.'))}</p>`;
  });
}

/* ---------- menu mobile */
export function mountDrawer() {
  const d = $('[data-drawer]'); if (!d) return;
  const open = () => { d.classList.add('is-open'); d.setAttribute('aria-hidden', 'false'); document.documentElement.style.overflow = 'hidden'; };
  const close = () => { d.classList.remove('is-open'); d.setAttribute('aria-hidden', 'true'); document.documentElement.style.overflow = ''; };
  $$('[data-drawer-open]').forEach((b) => on(b, 'click', open));
  $$('[data-drawer-close]', d).forEach((b) => on(b, 'click', close));
  $$('[data-acc]', d).forEach((b) => on(b, 'click', () => b.parentElement.classList.toggle('is-open')));
  $$('a', d).forEach((a) => on(a, 'click', close));
}

/* ---------- hiệu ứng xuất hiện khi cuộn + bộ đếm số */
export function mountReveal(root = document) {
  document.documentElement.classList.remove('no-js');
  const els = $$('.reveal:not(.is-in)', root);
  if (!('IntersectionObserver' in window) || reduce()) { els.forEach((e) => e.classList.add('is-in')); return; }
  const io = new IntersectionObserver((ents) => ents.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  els.forEach((e) => io.observe(e));
  const cnt = $$('[data-count]', root);
  const io2 = new IntersectionObserver((ents) => ents.forEach((en) => {
    if (!en.isIntersecting) return; io2.unobserve(en.target);
    const el = en.target, end = +el.dataset.count, year = end > 1900 && end < 2100, start = year ? end - 40 : 0, t0 = performance.now(), dur = 1600;
    const fmt = (v) => (year ? String(v) : v.toLocaleString(ctx.lang === 'ko' ? 'ko-KR' : 'vi-VN'));
    const step = (now) => { const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3); el.textContent = fmt(Math.round(start + (end - start) * e)); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }), { threshold: 0.4 });
  cnt.forEach((c) => io2.observe(c));
}

/* ---------- popup thông báo (1 lần/ngày), modal nội dung chính sách, chia sẻ */
export function mountMisc() {
  const st = S();
  if (window.__cwMisc) return; window.__cwMisc = 1;
  on(document, 'click', (e) => {
    const c = e.target.closest('[data-close]'); if (c) { closeModal(c.closest('.modal')); return; }
    const pg = e.target.closest('[data-open-page]');
    if (pg) {
      e.preventDefault();
      const p = (ctx.data.pages || []).find((x) => x.id === pg.dataset.openPage);
      if (p) { const m = $('[data-modal="page"]'); $('#mp-title', m).textContent = t(p.title); $('[data-page-body]', m).innerHTML = sanitize(t(p.content)); openModal('page'); }
    }
    const sh = e.target.closest('[data-share]');
    if (sh) {
      const data = { title: document.title, url: location.href };
      if (navigator.share) navigator.share(data).catch(() => {});
      else navigator.clipboard?.writeText(location.href).then(() => toast(t('Đã sao chép liên kết')));
    }
  });
  on(document, 'keydown', (e) => { if (e.key === 'Escape') { closeModal(); $('[data-search]')?.classList.remove('is-open'); document.documentElement.style.overflow = ''; } });
  if (st.popupVisible && ctx.page === 'home') {
    const k = 'cw_popup_' + new Date().toDateString();
    if (!localStorage.getItem(k)) {
      const box = $('[data-popup-box]');
      box.innerHTML = `<button class="modal__x" type="button" data-close aria-label="${esc(t('Đóng'))}">✕</button>${st.popupImage ? `<div class="popup-img"><img src="${esc(safeUrl(asset(st.popupImage), { img: true }))}" alt=""></div>` : ''}<h2 class="modal__title">${esc(t(st.popupTitle))}</h2><p class="rich">${esc(t(st.popupContent))}</p><div style="display:flex;gap:8px;margin-top:20px"><a class="btn btn--cta" style="flex:1" href="${esc(safeUrl(!st.popupLink || st.popupLink.startsWith('#') ? (st.popupLink || '#tu-van') : href(st.popupLink)))}" data-close>${esc(t('Xem ngay'))}</a><button class="btn btn--ghost" type="button" data-close data-popup-hide>${esc(t('Ẩn hôm nay'))}</button></div>`;
      setTimeout(() => openModal('popup'), 1200);
      on(box, 'click', (e) => { if (e.target.closest('[data-popup-hide]')) localStorage.setItem(k, '1'); });
    }
  }
}

/* ---------- đếm ngược khuyến mãi */
export function mountCountdown(root = document) {
  const els = $$('[data-countdown]', root); if (!els.length) return;
  const tick = () => els.forEach((el) => {
    const end = new Date(el.dataset.countdown + 'T23:59:59+07:00').getTime(), d = end - Date.now();
    if (d <= 0) { el.classList.add('is-ended'); el.innerHTML = `<span>${esc(t('Đã kết thúc'))}</span>`; return; }
    const D = Math.floor(d / 864e5), H = Math.floor(d / 36e5) % 24, M = Math.floor(d / 6e4) % 60, S2 = Math.floor(d / 1e3) % 60;
    el.innerHTML = `<span>${esc(t('Còn'))}</span><b>${D}</b>${esc(t('ngày'))}<b>${String(H).padStart(2, '0')}</b>:<b>${String(M).padStart(2, '0')}</b>:<b>${String(S2).padStart(2, '0')}</b>`;
  });
  tick(); setInterval(tick, 1000);
}

/* ---------- thẻ nghiêng 3D nhẹ */
export function mountTilt(root = document) {
  if (reduce() || matchMedia('(hover: none)').matches) return;
  $$('[data-tilt]', root).forEach((c) => {
    on(c, 'mousemove', (e) => { const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5; c.style.transform = `rotateY(${x * 8}deg) rotateX(${-y * 8}deg) translateY(-6px)`; });
    on(c, 'mouseleave', () => { c.style.transform = ''; });
  });
}
export { visible };
