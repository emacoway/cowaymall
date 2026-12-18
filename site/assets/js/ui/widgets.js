/** Widget tương tác: slider banner, tab, carousel, bộ tìm sản phẩm, danh sách khách vừa đăng ký */
import { $, $$, on } from './common.js';
import { t, money } from '../core/i18n.js';
import { ctx, products, productHref, asset } from '../core/ctx.js';
import { esc, safeUrl } from '../core/html.js';
import { hasApi, apiGet } from '../core/api.js';

const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function mountHero(root = document) {
  const el = $('[data-hero]', root); if (!el) return;
  const slides = $$('.hero__slide', el); if (slides.length < 2) return;
  const cur = $('[data-hero-cur]', el), bar = $('[data-hero-bar]', el), tog = $('[data-hero-toggle]', el);
  const DUR = 6000; let i = 0, timer = null, paused = reduce();
  el.style.setProperty('--dur', DUR + 'ms');
  const runBar = () => { if (!bar) return; bar.classList.remove('run'); void bar.offsetWidth; if (!paused) bar.classList.add('run'); };
  const go = (n) => {
    slides[i].classList.remove('is-active'); slides[i].setAttribute('aria-hidden', 'true');
    i = (n + slides.length) % slides.length;
    slides[i].classList.add('is-active'); slides[i].removeAttribute('aria-hidden');
    if (cur) cur.textContent = String(i + 1).padStart(2, '0');
    runBar(); schedule();
  };
  const schedule = () => { clearTimeout(timer); if (!paused) timer = setTimeout(() => go(i + 1), DUR); };
  on($('[data-hero-next]', el), 'click', () => go(i + 1));
  on($('[data-hero-prev]', el), 'click', () => go(i - 1));
  on(tog, 'click', () => { paused = !paused; tog.innerHTML = paused ? '<svg class="icon" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>' : '<svg class="icon" viewBox="0 0 24 24"><path d="M9 6v12M15 6v12"/></svg>'; tog.setAttribute('aria-label', paused ? t('Phát') : t('Tạm dừng')); runBar(); schedule(); });
  let x0 = null;
  on(el, 'touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  on(el, 'touchend', (e) => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 50) go(i + (dx < 0 ? 1 : -1)); x0 = null; });
  on(document, 'visibilitychange', () => { if (document.hidden) clearTimeout(timer); else schedule(); });
  slides.forEach((s, k) => k && s.setAttribute('aria-hidden', 'true'));
  runBar(); schedule();
}

export function mountTabs(root = document) {
  $$('[data-tabs]', root).forEach((w) => {
    const btns = $$('[data-tab]', w);
    btns.forEach((b) => on(b, 'click', () => {
      btns.forEach((x) => { x.classList.toggle('is-on', x === b); x.setAttribute('aria-selected', x === b); });
      $$('[data-panel]', w).forEach((p) => p.classList.toggle('is-on', p.dataset.panel === b.dataset.tab));
      $$('[data-panel].is-on .reveal', w).forEach((r) => r.classList.add('is-in'));
    }));
  });
}

export function mountCarousels(root = document) {
  $$('[data-car-track]', root).forEach((track) => {
    const sec = track.closest('section') || root;
    const step = () => (track.firstElementChild?.getBoundingClientRect().width || 300) + 20;
    $$('[data-car-next]', sec).forEach((b) => on(b, 'click', () => track.scrollBy({ left: step(), behavior: 'smooth' })));
    $$('[data-car-prev]', sec).forEach((b) => on(b, 'click', () => track.scrollBy({ left: -step(), behavior: 'smooth' })));
  });
}

/** Bộ tìm sản phẩm theo câu: "Tôi đang tìm [..] có [..] dành cho [..]" */
export function mountFinder(root = document) {
  const box = $('[data-finder]', root); if (!box) return;
  const sec = (ctx.data.sections || []).find((s) => s.type === 'finder') || {};
  const sCat = $('[data-f="cat"]', box), sNeed = $('[data-f="need"]', box), sSpace = $('[data-f="space"]', box), out = $('[data-finder-res]', box);
  const tpl = $('[data-consultant]', box);
  const fillOpts = (sel, list) => { sel.innerHTML = (list || []).map((o) => `<option value="${esc(o.tag)}">${esc(t(o.label))}</option>`).join(''); };
  const run = () => {
    const tags = [sNeed.value, sSpace.value].filter(Boolean);
    const list = products().filter((p) => p.category === sCat.value).map((p) => ({ p, s: tags.filter((x) => (p.tags || []).includes(x)).length * 10 - (+p.bestRank || 9) }))
      .sort((a, b) => b.s - a.s).slice(0, 3);
    out.innerHTML = list.map(({ p, s }, k) => `<a class="mini-card" style="animation-delay:${k * 0.08}s" href="${esc(productHref(p))}">${s >= 10 ? `<span class="match">${esc(s >= 20 ? t('Phù hợp nhất') : t('Phù hợp'))}</span>` : ''}<img src="${esc(safeUrl(asset(p.thumb), { img: true }))}" alt="" width="300" height="300" loading="lazy"><b>${esc(t(p.shortName))}</b><small>${esc(p.model)}</small><span class="price">${p.rental ? `${esc(money(p.rental))}/${esc(t('tháng'))}` : esc(money(p.price))}</span></a>`).join('') + (tpl ? tpl.innerHTML : '');
  };
  on(sCat, 'change', () => { fillOpts(sNeed, sec.needs?.[sCat.value]); fillOpts(sSpace, sec.spaces?.[sCat.value]); run(); });
  on(sNeed, 'change', run); on(sSpace, 'change', run);
  run();
}

/** Khách vừa đăng ký (ẩn danh, lấy từ dữ liệu thật trên Sheet) */
export async function mountRecent(root = document) {
  const el = $('[data-recent]', root);
  if (!el || !hasApi() || ctx.data.settings?.showRecentLeads === false) return;
  try {
    const j = await apiGet({ action: 'recent' });
    const list = (j.items || []).slice(0, 8);
    if (list.length < 2) return;
    el.innerHTML = `<ul style="--recent-n:${list.length};--recent-dur:${list.length * 3}s">${list.concat(list[0]).map((x) => `<li>${esc(x.name)} – ${esc(t(x.what || 'đăng ký tư vấn'))} · ${esc(x.mins < 60 ? t('{n} phút trước', { n: x.mins }) : x.mins < 1440 ? t('{n} giờ trước', { n: Math.round(x.mins / 60) }) : t('{n} ngày trước', { n: Math.round(x.mins / 1440) }))}</li>`).join('')}</ul>`;
    el.hidden = false;
  } catch { /* bỏ qua */ }
}
