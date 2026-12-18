/** Trang sản phẩm: album ảnh + phóng to + lightbox, tính giá thuê/mua, tab dính, thanh mua dính */
import { $, $$, on, track } from './common.js';
import { money } from '../core/i18n.js';

export function mountGallery(root = document) {
  const g = $('[data-gallery]', root); if (!g) return;
  const main = $('[data-g-main]', g), slides = $$('.pd__slide', g), thumbs = $$('[data-g-thumb]', g), cur = $('[data-g-cur]', g);
  let i = 0;
  const go = (n) => { i = (n + slides.length) % slides.length; slides.forEach((s, k) => s.classList.toggle('is-on', k === i)); thumbs.forEach((b, k) => b.classList.toggle('is-on', k === i)); if (cur) cur.textContent = i + 1; main.classList.remove('is-zoom'); };
  thumbs.forEach((b) => { on(b, 'click', () => go(+b.dataset.gThumb)); on(b, 'mouseenter', () => go(+b.dataset.gThumb)); });
  on($('[data-g-next]', g), 'click', (e) => { e.stopPropagation(); go(i + 1); });
  on($('[data-g-prev]', g), 'click', (e) => { e.stopPropagation(); go(i - 1); });
  // zoom theo con trỏ (desktop)
  if (matchMedia('(hover: hover)').matches) {
    on(main, 'mousemove', (e) => { const r = main.getBoundingClientRect(); main.style.setProperty('--zx', ((e.clientX - r.left) / r.width) * 100 + '%'); main.style.setProperty('--zy', ((e.clientY - r.top) / r.height) * 100 + '%'); });
    on(main, 'mouseenter', () => main.classList.add('is-zoom'));
    on(main, 'mouseleave', () => main.classList.remove('is-zoom'));
  }
  let x0 = null;
  on(main, 'touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  on(main, 'touchend', (e) => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) go(i + (dx < 0 ? 1 : -1)); x0 = null; });
  // lightbox
  const lb = $('[data-lightbox]'); if (!lb) return;
  const lbImg = $('img', lb), cnt = $('[data-lb-cnt]', lb);
  const srcs = slides.map((s) => $('img', s).src);
  let li = 0;
  const show = (n) => { li = (n + srcs.length) % srcs.length; lbImg.src = srcs[li]; cnt.textContent = `${li + 1} / ${srcs.length}`; };
  const open = () => { show(i); lb.classList.add('is-open'); lb.setAttribute('aria-hidden', 'false'); document.documentElement.style.overflow = 'hidden'; $('[data-lb-close]', lb).focus(); };
  const close = () => { lb.classList.remove('is-open'); lb.setAttribute('aria-hidden', 'true'); document.documentElement.style.overflow = ''; };
  on(main, 'click', open); on($('[data-g-zoom]', g), 'click', (e) => { e.stopPropagation(); open(); });
  on($('[data-lb-close]', lb), 'click', close); on($('[data-lb-next]', lb), 'click', () => show(li + 1)); on($('[data-lb-prev]', lb), 'click', () => show(li - 1));
  on(lb, 'click', (e) => { if (e.target === lb) close(); });
  on(document, 'keydown', (e) => { if (!lb.classList.contains('is-open')) return; if (e.key === 'Escape') close(); if (e.key === 'ArrowRight') show(li + 1); if (e.key === 'ArrowLeft') show(li - 1); });
}

export function mountPricing(root = document) {
  const box = $('[data-pd-info]', root); if (!box) return;
  const price = +box.dataset.price, hs = { 0: 0, 1: +box.dataset.hs1, 2: +box.dataset.hs2 };
  let mode = $('[data-mode].is-on', box)?.dataset.mode || 'buy', pkg = 0;
  const upd = () => {
    $$('[data-show]', box).forEach((el) => (el.hidden = el.dataset.show !== mode));
    const sHs = $('[data-sum-hs]', box), sT = $('[data-sum-total]', box);
    if (sHs) sHs.textContent = hs[pkg] ? money(hs[pkg]) : '0';
    if (sT) sT.textContent = money(price + (hs[pkg] || 0));
    $$('[data-consult-mode]', document).forEach((b) => (b.dataset.pkg = pkg));
  };
  $$('[data-mode]', box).forEach((b) => on(b, 'click', () => { mode = b.dataset.mode; $$('[data-mode]', box).forEach((x) => x.classList.toggle('is-on', x === b)); upd(); track('select_mode', { mode }); }));
  $$('[data-hs]', box).forEach((b) => on(b, 'click', () => { pkg = +b.dataset.hs; $$('[data-hs]', box).forEach((x) => x.classList.toggle('is-on', x === b)); upd(); }));
  upd();
}

export function mountProductNav(root = document) {
  const nav = $('[data-pd-tabs]', root); if (!nav) return;
  const links = $$('a', nav), secs = links.map((a) => document.querySelector(a.getAttribute('href'))).filter(Boolean);
  const io = new IntersectionObserver((ents) => ents.forEach((en) => {
    if (en.isIntersecting) { links.forEach((a) => a.classList.toggle('is-on', a.getAttribute('href') === '#' + en.target.id)); const on1 = links.find((a) => a.classList.contains('is-on')); on1 && on1.scrollIntoView({ block: 'nearest', inline: 'center' }); }
  }), { rootMargin: '-40% 0px -55% 0px' });
  secs.forEach((s) => io.observe(s));
  const bb = $('[data-buybar]', root), info = $('.pd__cta', root);
  if (bb && info) {
    document.body.classList.add('has-buybar-page');
    const io2 = new IntersectionObserver(([en]) => { const show = !en.isIntersecting && en.boundingClientRect.top < 0; bb.classList.toggle('is-show', show); document.body.classList.toggle('has-buybar', show); });
    io2.observe(info);
  }
}
