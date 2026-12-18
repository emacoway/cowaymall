/** Hành vi riêng từng trang: lọc danh sách, so sánh, lọc tin tức/đánh giá, mục lục chính sách, chi tiết khuyến mãi */
import { $, $$, on, openModal, toast } from './common.js';
import { t } from '../core/i18n.js';
import { ctx, products, findProduct, asset, href } from '../core/ctx.js';
import { esc, safeUrl } from '../core/html.js';
import { productCard } from '../render/components.js';
import { renderCompare } from '../render/pages.js';
import { CONFIG } from '../config.js';
import { LS } from '../core/api.js';

const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');

export function mountListing(root = document, after = () => {}) {
  const box = $('[data-listing]', root); if (!box) return;
  const grid = $('[data-list-grid]', box), q = $('[data-list-q]', box), sort = $('[data-list-sort]', box), empty = $('[data-list-empty]', box);
  const cat = box.dataset.cat; const tags = new Set();
  const params = new URLSearchParams(location.search);
  if (params.get('q')) q.value = params.get('q').slice(0, 60);
  const run = () => {
    const s = norm(q.value.trim());
    let list = products().filter((p) => (!cat || p.category === cat) && (!s || norm([p.name, p.shortName, p.model, t(p.name), (p.hashtags || []).join(' ')].join(' ')).includes(s)) && [...tags].every((x) => (p.tags || []).includes(x)));
    const k = sort.value;
    if (k === 'rent-asc') list.sort((a, b) => (+a.rental || 9e9) - (+b.rental || 9e9));
    if (k === 'rent-desc') list.sort((a, b) => (+b.rental || 0) - (+a.rental || 0));
    if (k === 'price-asc') list.sort((a, b) => (+a.price || 9e12) - (+b.price || 9e12));
    if (k === 'best') list.sort((a, b) => (+a.bestRank || 99) - (+b.bestRank || 99));
    grid.innerHTML = list.map((p) => String(productCard(p))).join('');
    empty.hidden = list.length > 0;
    $$('.reveal', grid).forEach((r) => r.classList.add('is-in'));
    after(grid);
  };
  on(q, 'input', run); on(sort, 'change', run);
  $$('[data-tag]', box).forEach((b) => on(b, 'click', () => { const k = b.dataset.tag; tags.has(k) ? tags.delete(k) : tags.add(k); b.classList.toggle('is-on'); b.setAttribute('aria-pressed', tags.has(k)); run(); }));
  if (q.value) run();
}

/* ---------- so sánh */
const getCmp = () => (LS.get('cw_compare') || []).filter((id) => findProduct(id));
const setCmp = (l) => LS.set('cw_compare', l.slice(0, CONFIG.COMPARE_MAX));
export function mountCompare(root = document) {
  const bar = $('[data-cmp-bar]'), items = $('[data-cmp-items]');
  const paint = () => {
    const l = getCmp();
    $$('[data-compare]').forEach((b) => { const onx = l.includes(b.dataset.compare); b.classList.toggle('is-on', onx); b.setAttribute('aria-pressed', onx); });
    if (bar && ctx.page !== 'compare') {
      bar.classList.toggle('is-show', l.length > 0);
      items.innerHTML = l.map((id) => { const p = findProduct(id); return `<div class="cmp-bar__item"><img src="${esc(safeUrl(asset(p.thumb), { img: true }))}" alt="${esc(p.shortName)}"><button type="button" data-cmp-del="${esc(id)}" aria-label="${esc(t('Bỏ chọn'))}">×</button></div>`; }).join('');
      $('[data-cmp-go]', bar).href = href('so-sanh.html?ids=' + l.join(','));
    }
  };
  if (!document.body.dataset.cmpBound) {
    document.body.dataset.cmpBound = '1';
    on(document, 'click', (e) => {
      const b = e.target.closest('[data-compare]');
      if (b) { e.preventDefault(); e.stopPropagation(); let l = getCmp(); const id = b.dataset.compare; if (l.includes(id)) l = l.filter((x) => x !== id); else { if (l.length >= CONFIG.COMPARE_MAX) { toast(t('Chỉ so sánh tối đa {n} sản phẩm', { n: CONFIG.COMPARE_MAX }), true); return; } l.push(id); } setCmp(l); paint(); return; }
      const d = e.target.closest('[data-cmp-del]'); if (d) { setCmp(getCmp().filter((x) => x !== d.dataset.cmpDel)); paint(); }
    });
  }
  paint();
  if (ctx.page === 'compare') {
    const app = $('#app');
    const ids = (new URLSearchParams(location.search).get('ids') || '').split(',').filter((id) => findProduct(id));
    const render = (l) => { setCmp(l); app.innerHTML = String(renderCompare(l)); bind(); };
    const bind = () => {
      $$('[data-cmp-sel]', app).forEach((s) => on(s, 'change', () => render($$('[data-cmp-sel]', app).map((x) => x.value).filter(Boolean).filter((v, i, a) => a.indexOf(v) === i))));
      $$('[data-cmp-remove]', app).forEach((b) => on(b, 'click', () => render(getCmp().filter((x) => x !== b.dataset.cmpRemove))));
    };
    render(ids.length ? ids : getCmp());
  }
}

export function mountFilters(root = document) {
  // tin tức theo chuyên mục
  const nf = $('[data-news-filter]', root);
  if (nf) $$('button', nf).forEach((b) => on(b, 'click', () => { $$('button', nf).forEach((x) => x.classList.toggle('is-on', x === b)); $$('[data-ncat-item]', root).forEach((it) => (it.hidden = !!b.dataset.ncat && it.dataset.ncatItem !== b.dataset.ncat)); }));
  // đánh giá theo danh mục
  const rf = $('[data-rv-filter]', root);
  if (rf) $$('button', rf).forEach((b) => on(b, 'click', () => { $$('button', rf).forEach((x) => x.classList.toggle('is-on', x === b)); $$('[data-rv-cat]', root).forEach((it) => (it.hidden = !!b.dataset.rv && it.dataset.rvCat !== b.dataset.rv)); }));
  const pre = new URLSearchParams(location.search).get('p');
  if (pre && $('#rv-prod')) $('#rv-prod').value = pre;
  // mục lục chính sách
  const pn = $('[data-policy-nav]', root);
  if (pn) {
    const links = $$('a', pn);
    const io = new IntersectionObserver((ents) => ents.forEach((en) => en.isIntersecting && links.forEach((a) => a.classList.toggle('is-on', a.getAttribute('href') === '#' + en.target.id))), { rootMargin: '-30% 0px -60% 0px' });
    $$('.policy__sec', root).forEach((s) => io.observe(s));
  }
  // chi tiết khuyến mãi (trang khuyến mãi)
  if (ctx.page === 'promos') $$('[data-promo]', root).forEach((a) => on(a, 'click', (e) => {
    const tpl = $(`[data-promo-detail="${CSS.escape(a.dataset.promo)}"]`); if (!tpl) return;
    e.preventDefault(); const m = $('[data-modal="page"]'); $('#mp-title', m).textContent = ''; $('[data-page-body]', m).innerHTML = tpl.innerHTML; openModal('page');
  }));
}
