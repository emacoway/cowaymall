/** Thành phần giao diện dùng chung (render thuần, trả về chuỗi HTML an toàn) */
import { html, raw, safeUrl } from '../core/html.js';
import { icon, starIcon } from '../core/icons.js';
import { t, money, date } from '../core/i18n.js';
import { ctx, href, asset, productHref, newsHref, S, findProduct } from '../core/ctx.js';

export const img = (src, alt = '', { cls = '', lazy = true, w = 800, h = 800, sizes = '' } = {}) =>
  html`<img src="${safeUrl(asset(src), { img: true })}" alt="${alt}" width="${w}" height="${h}"${raw(lazy ? ' loading="lazy" decoding="async"' : ' fetchpriority="high"')}${raw(cls ? ` class="${cls}"` : '')}${raw(sizes ? ` sizes="${sizes}"` : '')}>`;

export const secStyle = (s = {}) => {
  const parts = [];
  if (s.bgColor) parts.push(`--sec-bg:${cssColor(s.bgColor)}`);
  if (s.bgImage) parts.push(`background-image:url('${safeUrl(asset(s.bgImage), { img: true }).replace(/['()\\]/g, (c) => encodeURIComponent(c))}')`);
  return parts.join(';');
};
export const cssColor = (c) => (/^#[0-9a-f]{3,8}$|^rgba?\([\d\s.,%]+\)$/i.test(String(c || '').trim()) ? String(c).trim() : 'transparent');
export const isLight = (s) => s && (s.textColor === 'light');

export function secHead(s, { left = false, extra = '' } = {}) {
  if (!s.title && !s.eyebrow) return '';
  return html`<div class="sec-head${left ? ' sec-head--left' : ''} reveal">
    <div>${s.eyebrow ? html`<span class="eyebrow">${t(s.eyebrow)}</span>` : ''}
    ${s.title ? html`<h2 class="sec-title">${t(s.title)}</h2>` : ''}
    ${s.subtitle ? html`<p class="sec-sub">${t(s.subtitle)}</p>` : ''}</div>${raw(extra)}
  </div>`;
}

const BADGE = { BEST: 'best', NEW: 'new', HOT: 'hot', PREMIUM: 'premium' };
export const badge = (b) => html`<span class="badge badge--${BADGE[String(b).toUpperCase()] || 'x'}">${t(b)}</span>`;
export const perDay = (m) => Math.round((Number(m) || 0) / 30 / 100) * 100;

export function productCard(p, { rank = 0, eager = false } = {}) {
  if (!p) return '';
  const out = p.stock === 'out';
  const alt = (p.gallery || [])[1];
  return html`<article class="pcard${out ? ' pcard--out' : ''} reveal" data-pid="${p.id}">
    <div class="pcard__media">
      <a class="pcard__img" href="${productHref(p)}" tabindex="-1" aria-hidden="true">
        ${img(p.thumb, p.name, { lazy: !eager })}
        ${alt ? img(alt, '', { cls: 'alt' }) : ''}
      </a>
      ${rank ? html`<span class="pcard__rank${rank === 1 ? ' is-1' : ''}">${rank}</span>` : ''}
      <div class="pcard__badges">${out ? html`<span class="badge badge--out">${t('Tạm hết hàng')}</span>` : ''}${(p.badges || []).slice(0, 2).map(badge)}</div>
      <button type="button" class="pcard__cmp" data-compare="${p.id}" aria-pressed="false">${icon('compare')}${t('So sánh')}</button>
    </div>
    <div class="pcard__bd">
      <p class="pcard__model">${p.model}</p>
      <h3 class="pcard__name"><a href="${productHref(p)}">${t(p.shortName || p.name)}</a></h3>
      <ul class="pcard__icons">${(p.icons || []).slice(0, 4).map((i) => html`<li>${icon(i.icon)}${t(i.label)}</li>`)}</ul>
      <div class="pcard__price">
        ${p.rental ? html`<div class="pcard__rent"><span>${t('Thuê')}</span><b class="price">${money(p.rental)}</b><small>/${t('tháng')}</small></div>` : ''}
        <div class="pcard__buy"><span>${t('Mua')}</span>${money(p.price)}</div>
        ${p.rental ? html`<p class="pcard__day">${t('≈ {v}/ngày', { v: money(perDay(p.rental)) })}</p>` : ''}
      </div>
    </div>
  </article>`;
}

export const stars = (n = 5) => html`<span class="stars" aria-label="${t('{n}/5 sao', { n })}">${[1, 2, 3, 4, 5].map((i) => starIcon(i <= n))}</span>`;
export const initials = (name = '') => String(name).trim().split(/\s+/).pop()?.[0]?.toUpperCase() || '?';
export const maskName = (name = '') => {
  const parts = String(name).trim().split(/\s+/);
  if (parts.length < 2) return parts[0] ? parts[0][0] + '**' : '';
  return parts[0] + ' ' + parts.slice(1).map((w) => w[0] + '*').join(' ');
};
export function reviewCard(r) {
  const p = findProduct(r.product);
  return html`<article class="rv-card">
    <div class="rv-card__top">${stars(+r.rating || 5)}${r.sample ? html`<span class="sample-tag">${t('Đánh giá mẫu')}</span>` : html`<span class="chip">${icon('check')}${t('Đã mua hàng')}</span>`}</div>
    <p class="rv-card__txt">${t(r.content)}</p>
    <div class="rv-card__ft"><span class="avatar">${initials(r.name)}</span><div><b>${r.sample ? t(r.name) : maskName(r.name)}</b><small>${p ? t(p.shortName || p.name) + ' · ' : ''}${date(r.date)}</small></div></div>
  </article>`;
}

export function newsCard(n) {
  return html`<a class="ncard reveal" href="${newsHref(n)}">
    <div class="ncard__img">${img(n.image, n.title, { w: 1200, h: 675 })}</div>
    <div class="ncard__bd"><div class="ncard__meta"><b>${t(n.category || 'Tin tức')}</b><span>${date(n.date)}</span></div>
    <h3>${t(n.title)}</h3><p>${t(n.summary)}</p></div>
  </a>`;
}

export function promoCard(p) {
  const link = p.link || '#tu-van';
  return html`<a class="promo-card reveal" href="${link.startsWith('#') ? link : href(link)}" data-promo="${p.id}">
    <div class="promo-card__img">${img(p.image, p.title, { w: 1200, h: 600 })}${p.badge ? html`<span class="badge">${t(p.badge)}</span>` : ''}</div>
    <div class="promo-card__bd"><h3>${t(p.title)}</h3><p>${t(p.summary)}</p>
    ${p.endDate ? html`<div class="countdown" data-countdown="${p.endDate}">${icon('clock')}<span>${t('Kết thúc')} ${date(p.endDate)}</span></div>` : ''}</div>
  </a>`;
}

export function breadcrumb(items) {
  return html`<nav class="crumb" aria-label="Breadcrumb"><a href="${href('')}">${t('Trang chủ')}</a>${items.map((it) => html`${icon('chevronRight')}${it.href ? html`<a href="${it.href}">${t(it.name)}</a>` : html`<span aria-current="page">${t(it.name)}</span>`}`)}</nav>`;
}

/** Form đăng ký tư vấn — dùng ở trang chủ, trang liên hệ, popup sản phẩm */
export function consultForm({ id = 'consult', product = '', compact = false } = {}) {
  const st = S();
  const interests = ['Máy lọc nước', 'Máy lọc không khí', 'Thuê máy', 'Heart Service', 'Khác'];
  return html`<form class="form" data-form="lead" id="${id}" novalidate>
    <input type="hidden" name="product" value="${product}">
    <input type="hidden" name="mode" value="">
    <div class="hp" aria-hidden="true"><label>Website<input type="text" name="website" tabindex="-1" autocomplete="off"></label></div>
    <div class="row-2">
      <div class="field"><label for="${id}-name">${t('Họ và tên')} <span class="req">*</span></label><input class="input" id="${id}-name" name="name" required maxlength="60" autocomplete="name" placeholder="${t('Nguyễn Văn A')}"></div>
      <div class="field"><label for="${id}-phone">${t('Số điện thoại')} <span class="req">*</span></label><input class="input" id="${id}-phone" name="phone" type="tel" inputmode="tel" required maxlength="15" autocomplete="tel" placeholder="09xx xxx xxx"></div>
    </div>
    ${compact ? '' : html`<div class="field"><span class="field__label">${t('Bạn quan tâm')}</span><div class="checks">${interests.map((x, i) => html`<label class="check-pill"><input type="checkbox" name="interest" value="${x}"${raw(i === 0 && !product ? ' checked' : '')}><span>${t(x)}</span></label>`)}</div></div>`}
    <div class="field"><label for="${id}-note">${t('Ghi chú')}</label><textarea class="textarea" id="${id}-note" name="note" maxlength="500" rows="3" placeholder="${t('Khu vực, thời gian thuận tiện để gọi lại...')}"></textarea></div>
    <label class="agree"><input type="checkbox" name="agree" required><span>${t('Tôi đồng ý cho phép thu thập và sử dụng thông tin cá nhân để được tư vấn (lưu trữ 90 ngày).')} <button type="button" data-open-page="bao-mat">${t('Xem chi tiết')}</button></span></label>
    <button class="btn btn--cta btn--lg btn--block" type="submit">${t('Đăng ký tư vấn miễn phí')}${icon('arrowRight')}</button>
    <p class="form-msg" role="status" aria-live="polite"></p>
    ${st.hotline ? html`<p class="text-muted" style="font-size:13.5px;text-align:center">${t('Hoặc gọi ngay')} <a href="tel:${String(st.hotline).replace(/[^\d+]/g, '')}"><b>${st.hotline}</b></a></p>` : ''}
  </form>`;
}

export function keyFactsList(p) {
  const pick = (labels) => { for (const l of labels) { const f = (p.specs || []).find((s) => s.label.toLowerCase().includes(l)); if (f) return f; } return null; };
  const facts = [
    { k: 'Model', v: p.model },
    { k: 'Giá mua', v: money(p.price) },
    p.rental ? { k: 'Giá thuê', v: `${money(p.rental)}/${t('tháng')}` } : null,
  ];
  const f1 = pick(['diện tích', 'dung tích bình', 'dung tích']); const f2 = pick(['công suất lọc', 'cadr', 'chế độ']); if (f1) facts.push({ k: f1.label, v: f1.value }); if (f2 && facts.length < 4) facts.push({ k: f2.label, v: f2.value });
  return facts.filter(Boolean);
}
