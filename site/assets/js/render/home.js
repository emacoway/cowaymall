/** Trang chủ — mỗi khối (section) bật/tắt, sắp xếp, đổi màu nền/ảnh nền trong Admin */
import { html, raw, safeUrl } from '../core/html.js';
import { icon } from '../core/icons.js';
import { t, money, num } from '../core/i18n.js';
import { ctx, href, asset, productHref, S, visible, products, categories, findProduct } from '../core/ctx.js';
import { img, secHead, secStyle, cssColor, isLight, productCard, reviewCard, newsCard, promoCard, consultForm, perDay } from './components.js';

const link = (u) => (!u ? '#' : u.startsWith('#') ? u : href(u));
const wrap = (s, inner, { cls = '', id = '' } = {}) => html`<section class="section ${cls}${isLight(s) ? ' is-light' : ''}" id="${id || s.id}" style="${secStyle(s)}" data-sec="${s.type}">${inner}</section>`;

const R = {
  hero(s) {
    const slides = visible(ctx.data.banners);
    if (!slides.length) return '';
    return html`<section class="hero" data-hero aria-roledescription="carousel" aria-label="${t('Banner nổi bật')}">
      <h1 class="sr-only">${t(S().seoTitle || S().siteName)}</h1>
      <div class="hero__track">${slides.map((b, i) => html`
        <div class="hero__slide${i === 0 ? ' is-active' : ''}${b.textColor === 'light' ? ' is-light' : ''}" style="--slide-bg:${cssColor(b.bgColor)}" role="group" aria-roledescription="slide" aria-label="${i + 1}/${slides.length}">
          <picture class="hero__media">${b.imageMobile ? html`<source media="(max-width: 640px)" srcset="${safeUrl(asset(b.imageMobile), { img: true })}">` : ''}${img(b.image, '', { lazy: i > 0, w: 1600, h: 640 })}</picture>
          <div class="container hero__content">
            ${b.eyebrow ? html`<span class="hero__eyebrow">${t(b.eyebrow)}</span>` : ''}
            <h2 class="hero__title">${t(b.title)}</h2>
            ${b.desc ? html`<p class="hero__desc">${t(b.desc)}</p>` : ''}
            ${b.btnText ? html`<a class="btn btn--lg ${b.textColor === 'light' ? 'btn--white' : ''}" href="${link(b.link)}"${raw(b.link === '#tu-van' ? ' data-consult=""' : '')}>${t(b.btnText)}${icon('arrowRight')}</a>` : ''}
          </div>
        </div>`)}
      </div>
      ${slides.length > 1 ? html`<div class="container hero__ctrl"><div class="hero__pager">
        <span><b data-hero-cur>01</b> / ${String(slides.length).padStart(2, '0')}</span><span class="hero__bar"><i data-hero-bar></i></span>
        <button class="hero__btn" type="button" data-hero-prev aria-label="${t('Trước')}">${icon('chevronLeft')}</button>
        <button class="hero__btn" type="button" data-hero-toggle aria-label="${t('Tạm dừng')}">${icon('pause')}</button>
        <button class="hero__btn" type="button" data-hero-next aria-label="${t('Sau')}">${icon('chevronRight')}</button></div></div>` : ''}
    </section>`;
  },

  categories(s) {
    const items = s.items || [];
    return wrap(s, html`<div class="container">${secHead(s)}<nav class="cat-nav" style="--n:${items.length}" aria-label="${t('Danh mục')}">${items.map((it, i) => html`
      <a href="${link(it.link)}" class="reveal" style="--d:${i * 0.06}s"${raw(it.link === '#tu-van' ? ' data-consult=""' : '')}><span class="cat-nav__ic">${icon(it.icon)}</span><b>${t(it.label)}</b><small>${t(it.sub)}</small></a>`)}</nav></div>`, { cls: 'section--tight' });
  },

  best(s) {
    const cats = categories();
    const ranked = (cid) => products().filter((p) => p.category === cid).sort((a, b) => (+a.bestRank || 99) - (+b.bestRank || 99)).slice(0, 5);
    return wrap(s, html`<div class="container">${secHead(s)}
      <div class="tabs-wrap" data-tabs><div class="tabs" role="tablist">${cats.map((c, i) => html`<button class="tabs__btn${i === 0 ? ' is-on' : ''}" type="button" role="tab" aria-selected="${i === 0}" data-tab="best-${c.id}">${t(c.name)}</button>`)}</div>
      ${cats.map((c, i) => html`<div class="tab-panel${i === 0 ? ' is-on' : ''}" role="tabpanel" data-panel="best-${c.id}"><div class="best-grid">${ranked(c.id).map((p, k) => productCard(p, { rank: k + 1 }))}</div>
        <div style="text-align:center;margin-top:36px"><a class="btn btn--ghost" href="${href('danh-muc/' + c.slug + '.html')}">${t('Xem tất cả')} ${t(c.name)}${icon('arrowRight')}</a></div></div>`)}
      </div></div>`);
  },

  special(s) {
    const p = findProduct(s.productId) || products().find((x) => x.featured);
    if (!p) return '';
    const main = (p.gallery || [])[0] || p.thumb;
    return wrap(s, html`<div class="container special">
      <div class="special__visual reveal reveal--left">${img(main, p.name)}</div>
      <div class="reveal reveal--right">
        ${s.eyebrow ? html`<span class="eyebrow">${t(s.eyebrow)}</span>` : ''}
        <h2 class="special__title">${t(s.title || p.shortName)}</h2>
        <p class="special__sub">${t(s.subtitle || p.summary)}</p>
        <ul class="special__pts">${(s.points || p.highlights || []).slice(0, 4).map((x) => html`<li>${icon('check')}${t(x)}</li>`)}</ul>
        <div class="special__price"><div><span>${t('Thuê theo tháng')}</span><b class="is-rent price">${money(p.rental)}</b></div><div><span>${t('Giá mua')}</span><b class="price">${money(p.price)}</b></div></div>
        <div class="special__btns"><a class="btn btn--lg ${isLight(s) ? 'btn--white' : ''}" href="${productHref(p)}">${t('Xem chi tiết')}${icon('arrowRight')}</a>
        <button class="btn btn--lg ${isLight(s) ? 'btn--line-white' : 'btn--ghost'}" type="button" data-consult="${p.id}">${t('Nhận tư vấn')}</button></div>
      </div></div>`);
  },

  finder(s) {
    const cats = categories();
    const c0 = cats[0]?.id;
    const opt = (list) => (list || []).map((o) => html`<option value="${o.tag}">${t(o.label)}</option>`);
    const st = S();
    return wrap(s, html`<div class="container">${secHead(s)}
      <div class="finder reveal" data-finder>
        <p class="finder__q">${t('Tôi đang tìm')}
          <span class="finder__sel"><select data-f="cat" aria-label="${t('Loại sản phẩm')}">${cats.map((c) => html`<option value="${c.id}">${t(c.name)}</option>`)}</select>${icon('chevronDown')}</span>
          ${t('có')} <span class="finder__sel"><select data-f="need" aria-label="${t('Nhu cầu')}">${opt(s.needs?.[c0])}</select>${icon('chevronDown')}</span>
          ${t('dành cho')} <span class="finder__sel"><select data-f="space" aria-label="${t('Không gian')}">${opt(s.spaces?.[c0])}</select>${icon('chevronDown')}</span></p>
        <div class="finder__res" data-finder-res></div>
        <template data-consultant><div class="consultant"><img src="${safeUrl(asset(st.consultantPhoto || 'assets/img/brand/consultant.svg'), { img: true })}" alt="" width="84" height="84" loading="lazy"><b>${t(st.consultantName)}</b><small>${t(st.consultantTitle)}</small><button class="btn btn--sm btn--cta" type="button" data-consult="">${t('Yêu cầu tư vấn')}</button></div></template>
      </div></div>`);
  },

  benefits(s) {
    return wrap(s, html`<div class="container">${secHead(s)}<div class="bnf">${(s.items || []).map((b, i) => html`
      <article class="bnf-card reveal" style="--d:${i * 0.1}s" data-tilt><div class="bnf-card__img">${img(b.image, '', { w: 600, h: 420 })}</div>
      <div class="bnf-card__bd"><span class="bnf-card__num">${b.num}</span><h3>${t(b.title)}</h3><p>${t(b.desc)}</p></div></article>`)}</div></div>`);
  },

  tech(s) {
    return wrap(s, html`<div class="container">${secHead(s)}<div class="tech-grid">${(s.items || []).map((x, i) => html`
      <article class="tech-card reveal" style="--d:${(i % 3) * 0.08}s"><div class="tech-card__img">${img(x.image, x.title, { w: 800, h: 600 })}</div>
      <div class="tech-card__bd"><span class="tech-card__ic">${icon(x.icon)}</span><h3>${t(x.title)}</h3><p>${t(x.desc)}</p></div></article>`)}</div></div>`);
  },

  stats(s) {
    return wrap(s, html`<div class="container">${secHead(s)}<div class="stats">${(s.items || []).map((x, i) => html`
      <div class="stat reveal" style="--d:${i * 0.08}s"><div class="stat__num"><span data-count="${+x.value || 0}">${+x.value > 1900 && +x.value < 2100 ? x.value : num(x.value)}</span>${x.suffix || ''}</div><p>${t(x.label)}</p></div>`)}</div></div>`);
  },

  reviews(s) {
    const list = visible(ctx.data.reviews).filter((r) => r.highlight !== false);
    const nav = html`<div class="carousel__nav"><button type="button" data-car-prev aria-label="${t('Trước')}">${icon('chevronLeft')}</button><button type="button" data-car-next aria-label="${t('Sau')}">${icon('chevronRight')}</button></div>`;
    return wrap(s, html`<div class="container">${secHead(s, { left: true, extra: String(nav) })}
      ${list.length ? html`<div class="carousel" data-carousel><div class="carousel__track" data-car-track>${list.map(reviewCard)}</div></div>` : html`<p class="empty">${t('Chưa có đánh giá. Hãy là người đầu tiên!')}</p>`}
      <div class="rv-actions"><a class="btn btn--ghost" href="${href('danh-gia.html')}">${t('Xem thêm đánh giá')}</a><a class="btn btn--dark" href="${href('danh-gia.html#viet-danh-gia')}">${icon('edit')}${t('Viết đánh giá')}</a></div></div>`);
  },

  promos(s) {
    const list = visible(ctx.data.promotions).slice(0, 3);
    if (!list.length) return '';
    return wrap(s, html`<div class="container">${secHead(s, { left: true, extra: String(html`<a class="link-more" href="${href('khuyen-mai.html')}">${t('Xem tất cả')}${icon('arrowRight')}</a>`) })}<div class="promo-grid">${list.map(promoCard)}</div></div>`);
  },

  news(s) {
    const list = visible(ctx.data.news).sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 3);
    if (!list.length) return '';
    return wrap(s, html`<div class="container">${secHead(s, { left: true, extra: String(html`<a class="link-more" href="${href('tin-tuc.html')}">${t('Xem tất cả')}${icon('arrowRight')}</a>`) })}<div class="news-grid">${list.map(newsCard)}</div></div>`);
  },

  faq(s) {
    const list = visible(ctx.data.faqs);
    if (!list.length) return '';
    return wrap(s, html`<div class="container container--narrow">${secHead(s)}${faqList(list)}</div>`);
  },

  consult(s) {
    const st = S();
    const tel = String(st.hotline || '').replace(/[^\d+]/g, '');
    return wrap(s, html`<div class="container consult">
      <div class="consult__info reveal reveal--left">${s.eyebrow ? html`<span class="eyebrow">${t(s.eyebrow)}</span>` : ''}<h2 class="sec-title">${t(s.title)}</h2><p class="sec-sub">${t(s.subtitle)}</p>
        ${st.hotline ? html`<a class="consult__call" href="tel:${tel}"><span class="hd-call__ic">${icon('phone')}</span><span><small>${t(st.hotlineLabel || 'Tư vấn chuyên gia')} · ${t(st.workingHours)}</small><b>${st.hotline}</b></span></a>` : ''}
        <div class="trust"><span>${icon('check')}${t('Tư vấn 1:1 miễn phí')}</span><span>${icon('check')}${t('Lắp đặt tận nơi')}</span><span>${icon('check')}${t('Cody chăm sóc định kỳ')}</span></div>
        <div class="recent" data-recent hidden></div></div>
      <div class="form-card reveal reveal--right"><h3>${t('Để lại thông tin')}</h3><p class="text-muted" style="margin-bottom:18px">${t('Chỉ mất 30 giây — chuyên viên sẽ liên hệ lại sớm nhất.')}</p>${consultForm({ id: 'home-consult' })}</div>
    </div>`, { id: 'tu-van' });
  },
};

export function faqList(list) {
  return html`<div class="acc">${list.map((f, i) => html`<details class="reveal" style="--d:${Math.min(i, 6) * 0.04}s"${raw(i === 0 ? ' open' : '')}><summary>${t(f.q)}${icon('plus')}</summary><div class="acc__a">${t(f.a)}</div></details>`)}</div>`;
}

export function renderHome() {
  return visible(ctx.data.sections).map((s) => (R[s.type] ? String(R[s.type](s)) : '')).join('\n');
}
export const SECTION_TYPES = Object.keys(R);
