/** Header, footer, nút nổi, khung tài liệu HTML (head SEO) */
import { html, raw, safeUrl, esc } from '../core/html.js';
import { icon } from '../core/icons.js';
import { t } from '../core/i18n.js';
import { ctx, href, asset, productHref, catHref, S, categories, products } from '../core/ctx.js';
import { img, consultForm } from './components.js';

const tel = (s) => String(s || '').replace(/[^\d+]/g, '');

export function logo(light = false) {
  const st = S();
  const src = light ? (st.logoWhite || st.logo) : st.logo;
  if (src) return html`<a class="logo" href="${href('')}" aria-label="${st.siteName}">${img(src, st.siteName, { lazy: false, w: 180, h: 40 })}</a>`;
  return html`<a class="logo" href="${href('')}" aria-label="${st.siteName}">
    <img class="logo__mark" src="${asset('assets/img/brand/mark.svg')}" alt="" width="38" height="38">
    <span class="logo__txt"><span class="logo__name">${st.logoText || 'Coway'}</span><span class="logo__sub">${t(st.logoSub || '')}</span></span></a>`;
}

function langSwitch() {
  const path = ctx.path || 'index.html';
  return html`<nav class="lang" aria-label="Language">
    <a href="${ctx.root + path}" hreflang="vi" lang="vi" class="${ctx.lang === 'vi' ? 'is-on' : ''}" data-lang="vi">VI</a>
    <a href="${ctx.root + 'ko/' + path}" hreflang="ko" lang="ko" class="${ctx.lang === 'ko' ? 'is-on' : ''}" data-lang="ko">KO</a></nav>`;
}

export function renderHeader() {
  const st = S();
  const cats = categories();
  const prods = products();
  const nav = [
    { name: 'Khuyến mãi', items: [['Ưu đãi tháng này', 'khuyen-mai.html'], ['Đánh giá khách hàng', 'danh-gia.html'], ['So sánh sản phẩm', 'so-sanh.html']] },
    { name: 'Tin tức', link: 'tin-tuc.html' },
    { name: 'Hỗ trợ', items: [['Liên hệ & Showroom', 'lien-he.html'], ['Heart Service', 'chinh-sach.html#heart-service'], ['Chính sách & Điều khoản', 'chinh-sach.html'], ['Câu hỏi thường gặp', 'index.html#faq']] },
  ];
  const notice = st.noticeVisible && st.noticeText;
  return html`
  ${notice ? html`<div class="topbar" data-topbar style="--notice-bg:${/^#[0-9a-f]{3,8}$/i.test(st.noticeBg || '') ? st.noticeBg : ''}"><div class="container topbar__in">
     <a href="${st.noticeLink ? href(st.noticeLink) : '#'}"><span class="topbar__tag">EVENT</span>${t(st.noticeText)}${icon('chevronRight')}</a>
     <button class="topbar__close" type="button" data-topbar-close aria-label="${t('Đóng')}">${icon('close')}</button></div></div>` : ''}
  <header class="header" data-header>
    <div class="container header__in">
      ${logo()}
      <nav class="gnb" aria-label="${t('Menu chính')}">
        <div class="gnb__item"><a class="gnb__link${ctx.page === 'product' || ctx.page === 'category' || ctx.page === 'products' ? ' is-active' : ''}" href="${href('san-pham.html')}">${t('Sản phẩm')}${icon('chevronDown')}</a>
          <div class="mega" data-mega><div class="container mega__in">
            <div class="mega__cats">${cats.map((c, i) => html`<a href="${catHref(c)}" data-mega-cat="${c.id}" class="${i === 0 ? 'is-on' : ''}"><span><small>${c.eng || ''}</small>${t(c.name)}</span>${icon('chevronRight')}</a>`)}
              <a href="${href('san-pham.html')}"><span><small>ALL</small>${t('Tất cả sản phẩm')}</span>${icon('chevronRight')}</a></div>
            <div>${cats.map((c, i) => html`<div class="mega__grid" data-mega-panel="${c.id}"${raw(i ? ' hidden' : '')}>${prods.filter((p) => p.category === c.id).slice(0, 10).map((p) => html`<a class="mega__prod" href="${productHref(p)}">${img(p.thumb, p.name, { w: 200, h: 200 })}<b>${t(p.shortName)}</b><span>${p.model}</span></a>`)}</div>`)}</div>
          </div></div></div>
        ${nav.map((n) => n.link
          ? html`<div class="gnb__item"><a class="gnb__link${ctx.path && ctx.path.startsWith(n.link.replace('.html', '')) ? ' is-active' : ''}" href="${href(n.link)}">${t(n.name)}</a></div>`
          : html`<div class="gnb__item gnb__item--dd"><button class="gnb__link" type="button" aria-haspopup="true">${t(n.name)}${icon('chevronDown')}</button><div class="dropdown">${n.items.map(([l, u]) => html`<a href="${href(u)}">${t(l)}</a>`)}</div></div>`)}
      </nav>
      <div class="hd-util">
        ${st.hotline ? html`<a class="hd-call" href="tel:${tel(st.hotline)}"><span class="hd-call__ic">${icon('phone')}</span><span><small>${t(st.hotlineLabel || 'Tư vấn chuyên gia')}</small><b>${st.hotline}</b></span></a>` : ''}
        <button class="icon-btn" type="button" data-search-open aria-label="${t('Tìm kiếm')}">${icon('search')}</button>
        ${langSwitch()}
        <a class="btn btn--sm hd-cta" href="#tu-van" data-consult="">${t('Đăng ký tư vấn')}</a>
        <button class="icon-btn hd-menu" type="button" data-drawer-open aria-label="${t('Mở menu')}">${icon('menu')}</button>
      </div>
    </div>
  </header>
  <div class="search-panel" data-search role="dialog" aria-modal="true" aria-label="${t('Tìm kiếm')}">
    <div class="search-panel__box"><div class="container">
      <form class="search-form" role="search" data-search-form action="${href('san-pham.html')}">
        <label class="sr-only" for="q">${t('Tìm kiếm')}</label>
        <input id="q" name="q" type="search" autocomplete="off" placeholder="${t('Nhập tên sản phẩm, model...')}" maxlength="60">
        <button class="icon-btn" type="submit" aria-label="${t('Tìm kiếm')}">${icon('search')}</button>
        <button class="icon-btn" type="button" data-search-close aria-label="${t('Đóng')}">${icon('close')}</button>
      </form>
      <div class="search-res" data-search-res></div>
      <div class="search-kw" data-search-kw>
        <div><h3>${t('Chuyên gia gợi ý')} TOP 5</h3><ol>${(st.searchRecommended || []).slice(0, 5).map((k) => html`<li><a href="${href('san-pham.html?q=' + encodeURIComponent(k))}" data-kw="${k}">${t(k)}</a></li>`)}</ol></div>
        <div><h3>${t('Tìm kiếm phổ biến')} TOP 5</h3><ol>${(st.searchPopular || []).slice(0, 5).map((k) => html`<li><a href="${href('san-pham.html?q=' + encodeURIComponent(k))}" data-kw="${k}">${t(k)}</a></li>`)}</ol></div>
      </div>
    </div></div>
  </div>
  <div class="drawer" data-drawer aria-hidden="true">
    <div class="drawer__dim" data-drawer-close></div>
    <div class="drawer__panel" role="dialog" aria-modal="true" aria-label="${t('Menu')}">
      <div class="drawer__hd">${logo()}<button class="icon-btn" type="button" data-drawer-close aria-label="${t('Đóng')}">${icon('close')}</button></div>
      <div class="drawer__bd">
        ${cats.map((c) => html`<div class="drawer__group"><button type="button" data-acc>${t(c.name)}${icon('chevronDown')}</button><div class="drawer__sub"><div>
          ${products().filter((p) => p.category === c.id).map((p) => html`<a href="${productHref(p)}">${img(p.thumb, '', { w: 80, h: 80 })}<span>${t(p.shortName)} <small class="text-muted">${p.model}</small></span></a>`)}
          <a href="${catHref(c)}"><b>${t('Xem tất cả')} ${icon('arrowRight')}</b></a></div></div></div>`)}
        ${nav.map((n) => n.link ? html`<a class="drawer__link" href="${href(n.link)}">${t(n.name)}</a>`
          : html`<div class="drawer__group"><button type="button" data-acc>${t(n.name)}${icon('chevronDown')}</button><div class="drawer__sub"><div>${n.items.map(([l, u]) => html`<a href="${href(u)}">${t(l)}</a>`)}</div></div></div>`)}
      </div>
      <div class="drawer__ft">${langSwitch()}
        ${st.hotline ? html`<a class="btn btn--ghost btn--block" href="tel:${tel(st.hotline)}">${icon('phone')}${st.hotline}</a>` : ''}
        <a class="btn btn--cta btn--block" href="#tu-van" data-consult="">${t('Đăng ký tư vấn miễn phí')}</a></div>
    </div>
  </div>`;
}

const SOCIAL = [['facebook', 'facebook'], ['youtube', 'youtube'], ['instagram', 'instagram'], ['tiktok', 'tiktok'], ['shopee', 'shop']];
export function renderFooter() {
  const st = S();
  const pages = [['Heart Service', 'heart-service'], ['Điều khoản thuê máy', 'dieu-khoan-thue'], ['Chính sách bảo mật', 'bao-mat', true], ['Điều khoản sử dụng', 'dieu-khoan-su-dung'], ['Từ chối thu thập email', 'tu-choi-email'], ['Bảo hành', 'bao-hanh'], ['Giao hàng & Lắp đặt', 'giao-hang']];
  return html`<footer class="footer">
    <div class="container">
      <div class="footer__top">
        <div>${logo(true)}<p class="footer__about">${t(st.siteTagline)}</p>
          <div class="social">${SOCIAL.filter(([k]) => st[k]).map(([k, ic]) => html`<a href="${safeUrl(st[k])}" target="_blank" rel="noopener noreferrer" aria-label="${k}">${icon(ic)}</a>`)}</div></div>
        <div><h4>${t('Sản phẩm')}</h4><nav class="footer__links">${categories().map((c) => html`<a href="${catHref(c)}">${t(c.name)}</a>`)}<a href="${href('so-sanh.html')}">${t('So sánh sản phẩm')}</a><a href="${href('khuyen-mai.html')}">${t('Khuyến mãi')}</a></nav></div>
        <div><h4>${t('Hỗ trợ')}</h4><nav class="footer__links"><a href="${href('lien-he.html')}">${t('Liên hệ & Showroom')}</a><a href="${href('danh-gia.html')}">${t('Đánh giá khách hàng')}</a><a href="${href('tin-tuc.html')}">${t('Tin tức')}</a><a href="${href('index.html#faq')}">${t('Câu hỏi thường gặp')}</a></nav></div>
        <div class="footer__call"><h4>${t('Tổng đài tư vấn')}</h4>${st.hotline ? html`<a href="tel:${tel(st.hotline)}"><b>${st.hotline}</b></a>` : ''}<p>${t(st.workingHours)}</p>${st.email ? html`<p><a href="mailto:${st.email}">${st.email}</a></p>` : ''}</div>
      </div>
      <nav class="footer__pol" aria-label="${t('Chính sách')}">${pages.map(([n, id, strong]) => html`<a href="${href('chinh-sach.html#' + id)}" class="${strong ? 'is-strong' : ''}">${t(n)}</a>`)}</nav>
      <div class="footer__biz">
        ${st.companyName ? html`<span>${t(st.companyName)}</span>` : ''}${st.representative ? html`<span>${t('Đại diện')}: ${st.representative}</span>` : ''}${st.taxCode ? html`<span>${t('MST')}: ${st.taxCode}</span>` : ''}
        ${st.address ? html`<br><span>${t('Địa chỉ')}: ${t(st.address)}</span>` : ''}${st.email ? html`<span>Email: ${st.email}</span>` : ''}
      </div>
      ${st.footerNote ? html`<p class="footer__note">${t(st.footerNote)}</p>` : ''}
      <p class="footer__copy">${t(st.copyright)}</p>
    </div>
  </footer>`;
}

export function renderFloating() {
  const st = S();
  const mb = [st.hotline && st.floatCall !== false, st.zalo && st.floatZalo !== false, true].filter(Boolean).length;
  return html`
  <div class="fab" data-fab>
    ${st.floatMessenger && st.messenger ? html`<a class="fab__msg" href="${safeUrl(st.messenger)}" target="_blank" rel="noopener noreferrer" data-tip="Messenger" aria-label="Messenger">${icon('chat')}</a>` : ''}
    ${st.floatZalo !== false && st.zalo ? html`<a class="fab__zalo" href="${safeUrl(st.zalo)}" target="_blank" rel="noopener noreferrer" data-tip="Zalo" aria-label="Zalo">Zalo</a>` : ''}
    ${st.floatConsult !== false ? html`<button class="fab__consult" type="button" data-consult="" data-tip="${t('Đăng ký tư vấn')}" aria-label="${t('Đăng ký tư vấn')}">${icon('headset')}</button>` : ''}
    ${st.floatCall !== false && st.hotline ? html`<a class="fab__call" href="tel:${tel(st.hotline)}" data-tip="${st.hotline}" aria-label="${t('Gọi')} ${st.hotline}">${icon('phone')}</a>` : ''}
    <button class="fab__top" type="button" data-totop aria-label="${t('Lên đầu trang')}">${icon('arrowUp')}</button>
  </div>
  <nav class="mbar" style="--mb-n:${mb}" aria-label="${t('Liên hệ nhanh')}">
    ${st.floatCall !== false && st.hotline ? html`<a class="mbar__call" href="tel:${tel(st.hotline)}">${icon('phone')}${t('Gọi ngay')}</a>` : ''}
    ${st.floatZalo !== false && st.zalo ? html`<a class="mbar__zalo" href="${safeUrl(st.zalo)}" target="_blank" rel="noopener noreferrer">${icon('chat')}Zalo</a>` : ''}
    <a class="mbar__consult" href="#tu-van" data-consult="">${icon('headset')}${t('Tư vấn')}</a>
  </nav>
  <div class="cmp-bar" data-cmp-bar><span class="cmp-bar__txt">${t('So sánh sản phẩm')}</span><div class="cmp-bar__items" data-cmp-items></div><a class="btn btn--sm btn--white" href="${href('so-sanh.html')}" data-cmp-go>${t('So sánh ngay')}</a></div>
  <div class="modal" data-modal="consult" aria-hidden="true"><div class="modal__dim" data-close></div><div class="modal__box" role="dialog" aria-modal="true" aria-labelledby="mc-title">
    <button class="modal__x" type="button" data-close aria-label="${t('Đóng')}">${icon('close')}</button>
    <h2 class="modal__title" id="mc-title">${t('Đăng ký tư vấn miễn phí')}</h2><p class="text-muted" data-consult-product style="margin:-8px 0 16px"></p>
    ${consultForm({ id: 'mconsult' })}</div></div>
  <div class="modal" data-modal="page" aria-hidden="true"><div class="modal__dim" data-close></div><div class="modal__box" role="dialog" aria-modal="true" aria-labelledby="mp-title">
    <button class="modal__x" type="button" data-close aria-label="${t('Đóng')}">${icon('close')}</button><h2 class="modal__title" id="mp-title"></h2><div class="rich" data-page-body></div></div></div>
  <div class="modal" data-modal="popup" aria-hidden="true"><div class="modal__dim" data-close></div><div class="modal__box" role="dialog" aria-modal="true" data-popup-box></div></div>
  <div class="lightbox" data-lightbox aria-hidden="true"><button class="lightbox__x" type="button" data-lb-close aria-label="${t('Đóng')}">${icon('close')}</button><button class="lightbox__prev" type="button" data-lb-prev aria-label="${t('Ảnh trước')}">${icon('chevronLeft')}</button><img alt=""><button class="lightbox__next" type="button" data-lb-next aria-label="${t('Ảnh sau')}">${icon('chevronRight')}</button><span class="lightbox__cnt" data-lb-cnt></span></div>
  <div class="toasts" data-toasts aria-live="polite"></div>`;
}

/* ------------------------------------------------------------------ head / document */
export const CSP = "default-src 'self'; script-src 'self' https://www.googletagmanager.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://cdn.jsdelivr.net; font-src 'self' data: https://fonts.gstatic.com https://cdn.jsdelivr.net; img-src 'self' data: blob: https:; connect-src 'self' https://script.google.com https://script.googleusercontent.com https://*.google-analytics.com https://*.analytics.google.com; frame-src https://www.youtube-nocookie.com https://www.youtube.com https://www.google.com; object-src 'none'; base-uri 'self'; form-action 'self'";

export function renderHead({ title, description, canonical, alternates = {}, image, type = 'website', jsonld = [], noindex = false, version = '' }) {
  const st = S();
  const abs = (u) => (/^https?:/i.test(u) ? u : (st.siteUrl || '').replace(/\/$/, '') + '/' + String(u || '').replace(/^(\.\.\/)+|^\.\//, ''));
  const theme = st.primaryColor || '#0066cc';
  return html`<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="${CSP}">
<meta name="referrer" content="strict-origin-when-cross-origin">
<title>${title}</title>
<meta name="description" content="${description}">
${st.seoKeywords ? html`<meta name="keywords" content="${st.seoKeywords}">` : ''}
<meta name="robots" content="${noindex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large'}">
<link rel="canonical" href="${canonical}">
${Object.entries(alternates).map(([l, u]) => html`<link rel="alternate" hreflang="${l}" href="${u}">\n`)}
<meta property="og:type" content="${type}">
<meta property="og:site_name" content="${st.siteName}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${abs(image || st.ogImage)}">
<meta property="og:locale" content="${ctx.lang === 'ko' ? 'ko_KR' : 'vi_VN'}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="${theme}">
<meta name="data-version" content="${version}">
<link rel="icon" href="${asset(st.favicon || 'assets/img/brand/favicon.svg')}">
<link rel="manifest" href="${asset('manifest.webmanifest')}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700;800&display=swap">
${ctx.lang === 'ko' ? html`<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css">` : ''}
<link rel="stylesheet" href="${asset('assets/css/app.css')}">
<link rel="modulepreload" href="${asset('assets/js/main.js')}">
${jsonld.filter(Boolean).map((j) => raw(`<script type="application/ld+json">${JSON.stringify(j).replace(/</g, '\\u003c')}</script>\n`))}`;
}

export function renderDocument({ head, page, id = '', main, bodyClass = '' }) {
  return `<!DOCTYPE html>
<html lang="${ctx.lang}" data-root="${esc(ctx.root)}" data-path="${esc(ctx.path || '')}" class="no-js">
<head>
${head}
</head>
<body data-page="${esc(page)}" data-id="${esc(id)}"${bodyClass ? ` class="${esc(bodyClass)}"` : ''}>
<a class="skip-link" href="#app">${esc(t('Bỏ qua tới nội dung'))}</a>
<div id="site-header">${renderHeader()}</div>
<main id="app" tabindex="-1">${main}</main>
<div id="site-footer">${renderFooter()}</div>
<div id="site-float">${renderFloating()}</div>
<script type="module" src="${esc(asset('assets/js/main.js'))}"></script>
</body>
</html>
`;
}
