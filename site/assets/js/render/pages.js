/** Các trang phụ: danh sách sản phẩm, danh mục, tin tức, bài viết, khuyến mãi, đánh giá, liên hệ, chính sách, so sánh, 404 */
import { html, raw, sanitize, safeUrl } from '../core/html.js';
import { icon } from '../core/icons.js';
import { t, money, date } from '../core/i18n.js';
import { ctx, href, asset, catHref, newsHref, productHref, S, visible, products, categories, findProduct } from '../core/ctx.js';
import { img, productCard, newsCard, promoCard, reviewCard, breadcrumb, consultForm, stars } from './components.js';

const pageHero = (title, sub, crumbs) => html`<div class="page-hero"><div class="container">${breadcrumb(crumbs)}<h1>${t(title)}</h1>${sub ? html`<p>${t(sub)}</p>` : ''}</div></div>`;

const TAG_LABELS = { 'nong-lanh': 'Nóng lạnh', 'lam-da': 'Làm đá', uv: 'UV', 'nho-gon': 'Nhỏ gọn', 'gia-tot': 'Giá tốt', 'may-dung': 'Máy đứng', 'de-ban': 'Để bàn', 'van-phong': 'Văn phòng', 'phong-ngu': 'Phòng ngủ', 'phong-lon': 'Không gian lớn', pm25: 'Lọc PM2.5', mui: 'Khử mùi' };

export function renderListing(cat = null) {
  const list = products().filter((p) => !cat || p.category === cat.id);
  const tags = [...new Set(list.flatMap((p) => p.tags || []))].filter((x) => TAG_LABELS[x]);
  return html`${cat
    ? html`<div class="page-hero"><div class="container">${breadcrumb([{ name: 'Sản phẩm', href: href('san-pham.html') }, { name: cat.name }])}<div class="cat-intro"><div><span class="eyebrow">${cat.eng || ''}</span><h1>${t(cat.name)} Coway</h1><p>${t(cat.desc)}</p></div>${cat.image ? img(cat.image, cat.name, { lazy: false, w: 800, h: 500 }) : ''}</div></div></div>`
    : pageHero('Tất cả sản phẩm Coway', 'Máy lọc nước và máy lọc không khí chính hãng — mua hoặc thuê theo tháng.', [{ name: 'Sản phẩm' }])}
  <section class="section section--tight" data-listing data-cat="${cat ? cat.id : ''}"><div class="container">
    <div class="list-bar">
      <div class="filter-chips"><a href="${href('san-pham.html')}" class="${cat ? '' : 'is-on'}">${t('Tất cả')} <small>${products().length}</small></a>${categories().map((c) => html`<a href="${catHref(c)}" class="${cat && cat.id === c.id ? 'is-on' : ''}">${t(c.name)} <small>${products().filter((p) => p.category === c.id).length}</small></a>`)}</div>
      <div class="list-tools"><label class="sr-only" for="lq">${t('Tìm kiếm')}</label><input class="input" id="lq" type="search" placeholder="${t('Tìm sản phẩm...')}" data-list-q maxlength="60">
        <label class="sr-only" for="ls">${t('Sắp xếp')}</label><select class="select" id="ls" data-list-sort><option value="">${t('Đề xuất')}</option><option value="rent-asc">${t('Giá thuê thấp → cao')}</option><option value="rent-desc">${t('Giá thuê cao → thấp')}</option><option value="price-asc">${t('Giá mua thấp → cao')}</option><option value="best">${t('Bán chạy')}</option></select></div>
    </div>
    ${tags.length ? html`<div class="tag-filter" data-list-tags>${tags.map((x) => html`<button type="button" data-tag="${x}" aria-pressed="false">#${t(TAG_LABELS[x])}</button>`)}</div>` : ''}
    <div class="p-grid" data-list-grid>${list.map((p, i) => productCard(p, { eager: i < 4 }))}</div>
    <p class="empty" data-list-empty hidden>${t('Không tìm thấy sản phẩm phù hợp.')}</p>
  </div></section>`;
}

export function renderNewsList() {
  const list = visible(ctx.data.news).sort((a, b) => String(b.date).localeCompare(String(a.date)));
  const cats = [...new Set(list.map((n) => n.category).filter(Boolean))];
  return html`${pageHero('Kiến thức & Tin tức', 'Cẩm nang nước sạch, không khí trong lành và tin tức từ Coway.', [{ name: 'Tin tức' }])}
  <section class="section section--tight"><div class="container">
    <div class="filter-chips" style="margin-bottom:28px" data-news-filter><button type="button" class="is-on" data-ncat="">${t('Tất cả')}</button>${cats.map((c) => html`<button type="button" data-ncat="${c}">${t(c)}</button>`)}</div>
    <div class="news-list" data-news-grid>${list.map((n) => html`<div data-ncat-item="${n.category || ''}">${newsCard(n)}</div>`)}</div>
  </div></section>`;
}

export function renderArticle(n) {
  const more = visible(ctx.data.news).filter((x) => x.id !== n.id).slice(0, 3);
  const body = sanitize(t(n.content)).replace(/(<img\b[^>]*\ssrc=")(?!https?:|data:|\/)([^"]+)"/g, (m, a, u) => `${a}${asset(u)}"`);
  const heads = [...body.matchAll(/<h2>(.*?)<\/h2>/g)].map((m, i) => ({ id: 'muc-' + (i + 1), text: m[1].replace(/<[^>]+>/g, '') }));
  let k = 0;
  const bodyWithIds = body.replace(/<h2>/g, () => `<h2 id="muc-${++k}">`);
  return html`<article class="article"><div class="container container--narrow">
    ${breadcrumb([{ name: 'Tin tức', href: href('tin-tuc.html') }, { name: n.title }])}
    <header class="article__hd"><div class="ncard__meta"><b>${t(n.category || 'Tin tức')}</b><time datetime="${n.date}">${date(n.date)}</time><span>${n.author || ''}</span></div><h1>${t(n.title)}</h1><p>${t(n.summary)}</p></header>
    <div class="article__cover">${img(n.image, n.title, { lazy: false, w: 1200, h: 675 })}</div>
    ${heads.length > 1 ? html`<nav class="toc" aria-label="${t('Mục lục')}"><b>${t('Mục lục')}</b>${heads.map((h) => html`<a href="#${h.id}">${raw(h.text)}</a>`)}</nav>` : ''}
    <div class="rich article__body">${raw(bodyWithIds)}</div>
    <div class="article__share"><button class="btn btn--ghost btn--sm" type="button" data-share>${icon('share')}${t('Chia sẻ')}</button><a class="btn btn--sm" href="#tu-van" data-consult="">${t('Nhận tư vấn miễn phí')}</a></div>
  </div></article>
  ${more.length ? html`<section class="section section--tight" style="background:var(--c-soft)"><div class="container"><h2 class="sec-title" style="margin-bottom:28px">${t('Bài viết khác')}</h2><div class="news-grid">${more.map(newsCard)}</div></div></section>` : ''}`;
}

export function renderPromotions() {
  const list = visible(ctx.data.promotions);
  return html`${pageHero('Ưu đãi & Sự kiện', 'Chương trình dành riêng cho khách hàng đăng ký qua Coway Mall.', [{ name: 'Khuyến mãi' }])}
  <section class="section section--tight"><div class="container">${list.length ? html`<div class="promo-grid">${list.map(promoCard)}</div>` : html`<p class="empty">${t('Hiện chưa có chương trình khuyến mãi.')}</p>`}</div></section>
  ${list.map((p) => html`<template data-promo-detail="${p.id}"><h2 class="modal__title">${t(p.title)}</h2>${p.image ? img(p.image, p.title, { w: 1200, h: 600 }) : ''}<div class="rich" style="margin-top:16px">${raw(sanitize(t(p.content || p.summary)))}</div><p class="text-muted">${p.startDate ? date(p.startDate) : ''} – ${p.endDate ? date(p.endDate) : ''}</p><a class="btn btn--cta btn--block" href="#tu-van" data-consult="">${t('Nhận ưu đãi ngay')}</a></template>`)}`;
}

export function renderReviews() {
  const list = visible(ctx.data.reviews);
  const avg = list.length ? list.reduce((a, r) => a + (+r.rating || 0), 0) / list.length : 0;
  return html`${pageHero('Đánh giá khách hàng', 'Chia sẻ trải nghiệm thực tế của bạn với sản phẩm Coway.', [{ name: 'Đánh giá' }])}
  <section class="section section--tight"><div class="container rv-board">
    <div>
      <div class="rv-summary"><span class="rv-summary__score">${avg ? avg.toFixed(1) : '–'}</span><div>${stars(Math.round(avg) || 5)}<p class="text-muted">${t('{n} đánh giá', { n: list.length })}</p></div></div>
      <div class="filter-chips" style="margin-bottom:20px" data-rv-filter><button type="button" class="is-on" data-rv="">${t('Tất cả')}</button>${categories().map((c) => html`<button type="button" data-rv="${c.id}">${t(c.name)}</button>`)}</div>
      <div class="rv-list" data-rv-list>${list.length ? list.map((r) => html`<div data-rv-cat="${findProduct(r.product)?.category || ''}">${reviewCard(r)}</div>`) : html`<p class="empty">${t('Chưa có đánh giá. Hãy là người đầu tiên!')}</p>`}</div>
    </div>
    <aside class="rv-side" id="viet-danh-gia"><div class="form-card"><h3>${t('Viết đánh giá')}</h3><p class="text-muted" style="margin-bottom:16px">${t('Đánh giá sẽ hiển thị sau khi được kiểm duyệt.')}</p>
      <form class="form" data-form="review" novalidate>
        <div class="hp" aria-hidden="true"><label>Website<input type="text" name="website" tabindex="-1" autocomplete="off"></label></div>
        <div class="field"><label for="rv-name">${t('Họ và tên')} <span class="req">*</span></label><input class="input" id="rv-name" name="name" required maxlength="60"></div>
        <div class="field"><label for="rv-phone">${t('Số điện thoại (không hiển thị)')}</label><input class="input" id="rv-phone" name="phone" type="tel" maxlength="15"></div>
        <div class="field"><label for="rv-prod">${t('Sản phẩm')}</label><select class="select" id="rv-prod" name="product">${products().map((p) => html`<option value="${p.id}">${t(p.shortName)} – ${p.model}</option>`)}</select></div>
        <div class="field"><span class="field__label">${t('Mức độ hài lòng')}</span><div class="rating-input">${[5, 4, 3, 2, 1].map((n) => html`<input type="radio" id="rt${n}" name="rating" value="${n}"${raw(n === 5 ? ' checked' : '')}><label for="rt${n}" aria-label="${n}">${icon('star')}</label>`)}</div></div>
        <div class="field"><label for="rv-ct">${t('Nội dung')} <span class="req">*</span></label><textarea class="textarea" id="rv-ct" name="content" required minlength="10" maxlength="1000" rows="5"></textarea></div>
        <label class="agree"><input type="checkbox" name="agree" required><span>${t('Tôi đồng ý cho phép hiển thị đánh giá (tên được ẩn một phần).')}</span></label>
        <button class="btn btn--dark btn--block" type="submit">${t('Gửi đánh giá')}</button><p class="form-msg" role="status" aria-live="polite"></p>
      </form></div></aside>
  </div></section>`;
}

const mapOk = (u) => /^https:\/\/(www\.)?google\.com\/maps\/embed\?/i.test(String(u || ''));
export function renderContact() {
  const st = S();
  return html`${pageHero('Liên hệ & Showroom', 'Để lại thông tin hoặc ghé showroom để trải nghiệm sản phẩm trực tiếp.', [{ name: 'Liên hệ' }])}
  <section class="section section--tight" id="tu-van"><div class="container contact">
    <div class="form-card"><h2 style="font-size:24px;margin-bottom:6px">${t('Đăng ký tư vấn miễn phí')}</h2><p class="text-muted" style="margin-bottom:18px">${t('Chuyên viên sẽ gọi lại trong giờ làm việc.')}</p>${consultForm({ id: 'contact-consult' })}</div>
    <div class="shop-list">
      <div class="shop" style="background:var(--c-dark);color:#fff"><h3>${t('Tổng đài tư vấn')}</h3><p style="color:#fff;font-size:28px;font-weight:800">${st.hotline}</p><p style="color:rgba(255,255,255,.7)">${t(st.workingHours)}</p>${st.email ? html`<p style="color:rgba(255,255,255,.7)">${icon('mail')}${st.email}</p>` : ''}</div>
      ${visible(ctx.data.showrooms).map((s) => html`<div class="shop reveal"><h3>${t(s.name)}</h3><p>${icon('map')}${t(s.address)}</p>${s.phone ? html`<p>${icon('phone')}${s.phone}</p>` : ''}${s.hours ? html`<p>${icon('clock')}${t(s.hours)}</p>` : ''}
        ${mapOk(s.mapEmbed) ? html`<iframe src="${s.mapEmbed}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" title="${s.name}"></iframe>` : html`<p><a class="link-more" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(s.address)}" target="_blank" rel="noopener noreferrer">${t('Xem bản đồ')}${icon('arrowRight')}</a></p>`}</div>`)}
    </div>
  </div></section>`;
}

export function renderPolicy() {
  const list = visible(ctx.data.pages);
  return html`${pageHero('Chính sách & Điều khoản', '', [{ name: 'Chính sách' }])}
  <div class="container policy" style="padding-top:48px"><nav class="policy__nav" data-policy-nav>${list.map((p, i) => html`<a href="#${p.id}" class="${i === 0 ? 'is-on' : ''}">${t(p.title)}</a>`)}</nav>
  <div>${list.map((p) => html`<section class="policy__sec" id="${p.id}"><h2>${t(p.title)}</h2><div class="rich">${raw(sanitize(t(p.content)))}</div></section>`)}</div></div>`;
}

export function renderCompare(ids = []) {
  const sel = ids.map(findProduct).filter(Boolean);
  const all = products();
  const labels = [...new Set(sel.flatMap((p) => (p.specs || []).map((s) => s.label)))];
  const val = (p, l) => (p.specs || []).find((s) => s.label === l)?.value || '–';
  const rows = [
    ['Giá thuê', (p) => (p.rental ? `${money(p.rental)}/${t('tháng')}` : '–')],
    ['Giá mua', (p) => money(p.price)],
    ...labels.map((l) => [l, (p) => t(val(p, l))]),
  ];
  return html`${pageHero('So sánh sản phẩm', 'Chọn tối đa 3 sản phẩm để so sánh thông số chi tiết.', [{ name: 'So sánh' }])}
  <section class="section section--tight"><div class="container">
    <div class="list-bar"><div class="list-tools">${[0, 1, 2].map((i) => html`<select class="select" data-cmp-sel="${i}" aria-label="${t('Sản phẩm')} ${i + 1}"><option value="">${t('+ Chọn sản phẩm')}</option>${all.map((p) => html`<option value="${p.id}"${raw(sel[i] && sel[i].id === p.id ? ' selected' : '')}>${t(p.shortName)} – ${p.model}</option>`)}</select>`)}</div></div>
    ${sel.length ? html`<div class="cmp-table-wrap"><table class="cmp-table"><thead><tr><td></td>${sel.map((p) => html`<td class="cmp-head"><a href="${productHref(p)}">${img(p.thumb, p.name, { w: 280, h: 280 })}<b>${t(p.shortName)}</b><span class="text-muted">${p.model}</span></a><br><button type="button" data-cmp-remove="${p.id}">${t('Bỏ chọn')}</button></td>`)}</tr></thead>
      <tbody>${rows.map(([l, f]) => { const vs = sel.map((p) => String(f(p))); const diff = new Set(vs).size > 1; return html`<tr class="${diff ? 'cmp-diff' : ''}"><th scope="row">${t(l)}</th>${vs.map((v) => html`<td>${v}</td>`)}</tr>`; })}
      <tr><th scope="row"></th>${sel.map((p) => html`<td><button class="btn btn--sm btn--cta" type="button" data-consult="${p.id}">${t('Tư vấn')}</button></td>`)}</tr></tbody></table></div>
      <p class="text-muted" style="margin-top:12px;font-size:13.5px">${t('Dòng tô vàng là thông số khác nhau giữa các sản phẩm.')}</p>`
    : html`<p class="empty">${t('Hãy chọn sản phẩm để bắt đầu so sánh.')}</p>`}
  </div></section>`;
}

export function render404() {
  return html`<section class="nf"><div class="container"><b>404</b><h1 style="margin:16px 0 10px">${t('Không tìm thấy trang')}</h1><p class="text-muted">${t('Trang bạn tìm có thể đã được đổi địa chỉ hoặc không còn tồn tại.')}</p><p style="margin-top:28px"><a class="btn" href="${href('')}">${t('Về trang chủ')}</a></p></div></section>`;
}
