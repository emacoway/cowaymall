/** Trang chi tiết sản phẩm: album ảnh, hộp thông tin & giá, chi tiết, công nghệ, thông số, lõi lọc, đánh giá, FAQ, chính sách */
import { html, raw, safeUrl } from '../core/html.js';
import { icon } from '../core/icons.js';
import { t, money } from '../core/i18n.js';
import { ctx, href, asset, catHref, S, visible, products, categories } from '../core/ctx.js';
import { img, badge, productCard, reviewCard, breadcrumb, perDay, keyFactsList } from './components.js';
import { faqList } from './home.js';

const ytId = (u) => (String(u || '').match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/) || [])[1];

export function renderProduct(p) {
  const st = S();
  const cat = categories().find((c) => c.id === p.category);
  const gallery = (p.gallery && p.gallery.length ? p.gallery : [p.thumb]).filter(Boolean);
  const reviews = visible(ctx.data.reviews).filter((r) => r.product === p.id);
  const related = products().filter((x) => x.category === p.category && x.id !== p.id && !(x.shortName === p.shortName)).slice(0, 4);
  const out = p.stock === 'out';
  const tel = String(st.hotline || '').replace(/[^\d+]/g, '');
  const vid = ytId(p.video);
  const isAir = /khong-khi|air/.test(p.category);

  return html`
  <div class="container">${breadcrumb([{ name: 'Sản phẩm', href: href('san-pham.html') }, cat ? { name: cat.name, href: catHref(cat) } : null, { name: p.shortName || p.name }].filter(Boolean))}</div>
  <section class="container pd" data-product="${p.id}">
    <div class="pd__gallery" data-gallery>
      <div class="pd__main" data-g-main>
        ${gallery.map((g, i) => html`<figure class="pd__slide${i === 0 ? ' is-on' : ''}">${img(g, `${p.name} - ${t('ảnh')} ${i + 1}`, { lazy: i > 0 })}</figure>`)}
        ${gallery.length > 1 ? html`<button class="pd__nav pd__nav--prev" type="button" data-g-prev aria-label="${t('Ảnh trước')}">${icon('chevronLeft')}</button><button class="pd__nav pd__nav--next" type="button" data-g-next aria-label="${t('Ảnh sau')}">${icon('chevronRight')}</button>` : ''}
        <span class="pd__count"><span data-g-cur>1</span> / ${gallery.length}</span>
        <button class="pd__zoom" type="button" data-g-zoom>${icon('zoom')}${t('Phóng to')}</button>
      </div>
      <div class="pd__thumbs" role="tablist" aria-label="${t('Album ảnh')}">${gallery.map((g, i) => html`<button type="button" class="${i === 0 ? 'is-on' : ''}" data-g-thumb="${i}" aria-label="${t('Ảnh')} ${i + 1}">${img(g, '', { w: 160, h: 160 })}</button>`)}</div>
    </div>

    <div class="pd__info" data-pd-info data-price="${+p.price || 0}" data-rent="${+p.rental || 0}" data-hs1="${+p.hs1 || 0}" data-hs2="${+p.hs2 || 0}">
      <div class="pd__badges">${(p.badges || []).map(badge)}<span class="pd__stock${out ? ' is-out' : ''}">${out ? t('Tạm hết hàng – nhận đặt trước') : t('Còn hàng')}</span></div>
      <p class="pd__model">${p.model}</p>
      <h1 class="pd__name">${t(p.name)}</h1>
      <p class="pd__summary">${t(p.summary)}</p>
      ${p.expertComment ? html`<div class="pd__expert"><img src="${safeUrl(asset(st.consultantPhoto || 'assets/img/brand/consultant.svg'), { img: true })}" alt="" width="52" height="52" loading="lazy"><div><b>${t('Nhận xét của chuyên gia')}</b><p>${t(p.expertComment)}</p>${(p.hashtags || []).length ? html`<div class="pd__tags">${p.hashtags.map((h) => html`<span>${t(h)}</span>`)}</div>` : ''}</div></div>` : ''}
      <ul class="pd__icons">${(p.icons || []).map((i) => html`<li><span>${icon(i.icon)}</span>${t(i.label)}</li>`)}</ul>

      ${(p.colors || []).length > 1 ? html`<div class="pd__opt"><h4>${t('Màu sắc')}<small>${t(p.colorName)}</small></h4><div class="swatches">${p.colors.map((c) => html`<a class="sw${c.slug === p.slug || c.slug === p.id ? ' is-on' : ''}" style="--sw:${/^#[0-9a-f]{3,8}$/i.test(c.hex) ? c.hex : '#ccc'}" href="${href('san-pham/' + c.slug + '.html')}"${raw(c.slug === p.slug ? ' aria-current="true"' : '')}><i></i>${t(c.name)}</a>`)}</div></div>` : ''}

      <div class="pd__opt"><h4>${t('Hình thức sở hữu')}</h4><div class="seg" style="--n:2">
        ${p.rental ? html`<button type="button" class="is-on" data-mode="rent">${t('Thuê theo tháng')}<small>${t('Đã gồm chăm sóc định kỳ')}</small></button>` : ''}
        <button type="button" class="${p.rental ? '' : 'is-on'}" data-mode="buy">${t('Mua đứt')}<small>${t('Sở hữu ngay')}</small></button></div></div>
      ${p.hs1 || p.hs2 ? html`<div class="pd__opt" data-show="buy"${raw(p.rental ? ' hidden' : '')}><h4>${t('Gói Heart Service')}<small>${t('Cody chăm sóc tận nhà')}</small></h4><div class="seg" style="--n:3">
        <button type="button" class="is-on" data-hs="0">${t('Không')}</button>
        ${p.hs1 ? html`<button type="button" data-hs="1">${t('1 năm')}<small>${money(p.hs1)}</small></button>` : ''}
        ${p.hs2 ? html`<button type="button" data-hs="2">${t('2 năm')}<small>${money(p.hs2)}</small></button>` : ''}</div></div>` : ''}

      <div class="pd__sum" aria-live="polite">
        <div data-show="rent"${raw(p.rental ? '' : ' hidden')}>
          <div class="pd__row pd__row--total"><span>${t('Phí thuê hằng tháng')}</span><b class="price">${money(p.rental)}</b></div>
          <p class="pd__note">${t('Chỉ khoảng')} <b>${money(perDay(p.rental))}/${t('ngày')}</b> · ${t(st.rentalNote || 'Đã gồm thay lõi và chăm sóc định kỳ')}</p></div>
        <div data-show="buy"${raw(p.rental ? ' hidden' : '')}>
          <div class="pd__row"><span>${t('Giá máy')}</span><b class="price">${money(p.price)}</b></div>
          <div class="pd__row"><span>${t('Heart Service')}</span><b class="price" data-sum-hs>0₫</b></div>
          <div class="pd__row pd__row--total"><span>${t('Tổng thanh toán')}</span><b class="price" data-sum-total>${money(p.price)}</b></div></div>
      </div>
      <div class="pd__cta">
        <button class="btn btn--cta btn--lg" type="button" data-consult="${p.id}" data-consult-mode="rent">${p.rental ? t('Đăng ký thuê') : t('Đặt mua')}</button>
        <button class="btn btn--dark btn--lg" type="button" data-consult="${p.id}" data-consult-mode="buy">${t('Tư vấn mua')}</button></div>
      <div class="pd__sub">
        ${st.hotline ? html`<a href="tel:${tel}">${icon('phone')}${t('Gọi')}</a>` : ''}
        ${st.zalo ? html`<a href="${safeUrl(st.zalo)}" target="_blank" rel="noopener noreferrer">${icon('chat')}Zalo</a>` : ''}
        <button type="button" data-share>${icon('share')}${t('Chia sẻ')}</button>
        <button type="button" data-compare="${p.id}" aria-pressed="false">${icon('compare')}${t('So sánh')}</button></div>
      <ul class="pd__assure"><li>${icon('truck')}${t('Giao & lắp đặt tận nơi')}</li><li>${icon('tools')}${t('Cody chăm sóc định kỳ')}</li><li>${icon('shield')}${t('Sản phẩm chính hãng Coway')}</li><li>${icon('headset')}${t('Tư vấn 1:1 miễn phí')}</li></ul>
    </div>
  </section>

  <nav class="pd-tabs" data-pd-tabs aria-label="${t('Mục lục sản phẩm')}"><div class="container pd-tabs__in">
    <a href="#chi-tiet" class="is-on">${t('Chi tiết sản phẩm')}</a>
    ${(p.techs || []).length ? html`<a href="#cong-nghe">${t('Công nghệ')}</a>` : ''}
    <a href="#thong-so">${t('Thông số kỹ thuật')}</a>
    ${(p.filters || []).length ? html`<a href="#loi-loc">${isAir ? t('Màng lọc') : t('Lõi lọc')}</a>` : ''}
    <a href="#danh-gia">${t('Đánh giá')} (${reviews.length})</a>
    <a href="#hoi-dap">${t('Hỏi đáp')}</a>
    <a href="#chinh-sach">${t('Chính sách')}</a></div></nav>

  <section class="pd-sec" id="chi-tiet"><div class="container">
    <h2 class="sr-only">${t('Chi tiết sản phẩm')}</h2>
    <dl class="keyfacts reveal" aria-label="${t('Thông tin nhanh')}">${keyFactsList(p).map((f) => html`<div><dt>${t(f.k)}</dt><dd>${t(f.v)}</dd></div>`)}</dl>
    <h3 class="pd-sec__title" style="margin-top:64px">${t('Điểm nổi bật')}</h3>
    <ul class="hl-list">${(p.highlights || []).map((h, i) => html`<li class="reveal" style="--d:${(i % 2) * 0.06}s">${icon('check')}${t(h)}</li>`)}</ul>
    ${(p.details || []).map((d, i) => html`<div class="dblock">
      <div class="dblock__img reveal ${i % 2 ? 'reveal--right' : 'reveal--left'}">${img(d.image, d.title)}</div>
      <div class="reveal"><span class="dblock__num">POINT ${String(i + 1).padStart(2, '0')}</span><h3>${t(d.title)}</h3><p>${t(d.desc)}</p></div></div>`)}
    ${vid ? html`<div class="pd-video reveal"><iframe src="https://www.youtube-nocookie.com/embed/${vid}" title="${p.name}" loading="lazy" allow="accelerometer; encrypted-media; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>` : ''}
  </div></section>

  ${(p.techs || []).length ? html`<section class="pd-sec pd-tech" id="cong-nghe"><div class="container">
    <span class="eyebrow">COWAY TECHNOLOGY</span><h2 class="pd-sec__title">${t('Công nghệ nổi bật')}</h2>
    <div class="pd-tech__grid">${p.techs.map((x, i) => html`<article class="pd-tech__card reveal" style="--d:${(i % 3) * 0.08}s">${img(x.image, x.title, { w: 800, h: 600 })}<div><h3>${t(x.title)}</h3><p>${t(x.desc)}</p></div></article>`)}</div>
  </div></section>` : ''}

  <section class="pd-sec" id="thong-so"><div class="container container--narrow">
    <h2 class="pd-sec__title">${t('Thông số kỹ thuật')}</h2>
    <table class="spec-table"><caption class="sr-only">${t('Thông số kỹ thuật')} ${p.name}</caption><tbody>
      ${(p.specs || []).map((s) => html`<tr><th scope="row">${t(s.label)}</th><td>${t(s.value)}</td></tr>`)}
      <tr><th scope="row">${t('Giá mua')}</th><td>${money(p.price)}</td></tr>
      ${p.rental ? html`<tr><th scope="row">${t('Giá thuê')}</th><td>${money(p.rental)}/${t('tháng')}</td></tr>` : ''}
      ${p.hs1 ? html`<tr><th scope="row">Heart Service</th><td>${t('1 năm')}: ${money(p.hs1)}${p.hs2 ? html` · ${t('2 năm')}: ${money(p.hs2)}` : ''}</td></tr>` : ''}
    </tbody></table>
    <p class="text-muted" style="margin-top:14px;font-size:13.5px">${t('* Thông số và giá tham khảo theo công bố của Coway Vina, có thể thay đổi.')}</p>
  </div></section>

  ${(p.filters || []).length ? html`<section class="pd-sec" id="loi-loc" style="background:var(--c-soft)"><div class="container">
    <h2 class="pd-sec__title">${isAir ? t('Hệ thống màng lọc & chu kỳ thay') : t('Hệ thống lõi lọc & chu kỳ thay')}</h2>
    <div class="filters">${p.filters.map((f, i) => html`<article class="fcard reveal" style="--d:${(i % 4) * 0.06}s"><span class="fcard__stage">${t('Cấp')} ${f.stage}</span><h3>${t(f.name)}</h3><p>${t(f.desc)}</p>
      <div class="fcard__meta"><span class="fcard__cycle">${icon('refresh')}${t(f.cycle)}</span><b>${+f.price ? money(f.price) : t('Liên hệ')}</b></div></article>`)}</div>
  </div></section>` : ''}

  <section class="pd-sec" id="danh-gia"><div class="container">
    <div class="sec-head sec-head--left"><h2 class="pd-sec__title" style="margin:0">${t('Đánh giá khách hàng')}</h2><a class="btn btn--dark btn--sm" href="${href('danh-gia.html?p=' + p.id + '#viet-danh-gia')}">${icon('edit')}${t('Viết đánh giá')}</a></div>
    ${reviews.length ? html`<div class="carousel" data-carousel><div class="carousel__track" data-car-track>${reviews.map(reviewCard)}</div></div>` : html`<p class="empty">${t('Chưa có đánh giá cho sản phẩm này.')}</p>`}
  </div></section>

  ${(p.faq || []).length ? html`<section class="pd-sec" id="hoi-dap"><div class="container container--narrow"><h2 class="pd-sec__title">${t('Câu hỏi thường gặp')}</h2>${faqList(p.faq.map((f) => ({ q: f.q, a: f.a })))}</div></section>` : html`<span id="hoi-dap"></span>`}

  <section class="pd-sec" id="chinh-sach"><div class="container"><h2 class="pd-sec__title">${t('Chính sách mua & thuê')}</h2>
    <div class="pol-grid">
      <a class="pol-card" href="${href('chinh-sach.html#giao-hang')}">${icon('truck')}<h3>${t('Giao hàng & Lắp đặt')}</h3><p>${t('Kỹ thuật viên giao và lắp đặt tận nơi.')}</p></a>
      <a class="pol-card" href="${href('chinh-sach.html#heart-service')}">${icon('tools')}<h3>Heart Service</h3><p>${t('Kiểm tra, vệ sinh, thay lõi định kỳ tại nhà.')}</p></a>
      <a class="pol-card" href="${href('chinh-sach.html#bao-hanh')}">${icon('shield')}<h3>${t('Bảo hành')}</h3><p>${t('Theo chính sách bảo hành chính hãng Coway Vina.')}</p></a>
      <a class="pol-card" href="${href('chinh-sach.html#dieu-khoan-thue')}">${icon('card')}<h3>${t('Thanh toán')}</h3><p>${t('Không thu tiền online. Thanh toán sau khi xác nhận với chuyên viên.')}</p></a>
    </div></div></section>

  ${related.length ? html`<section class="pd-sec" style="background:var(--c-soft)"><div class="container"><h2 class="pd-sec__title">${t('Sản phẩm liên quan')}</h2><div class="p-grid">${related.map((r) => productCard(r))}</div></div></section>` : ''}

  <div class="buybar" data-buybar><div class="container buybar__in">${img(p.thumb, '', { w: 112, h: 112 })}
    <div class="buybar__info"><div class="buybar__name">${t(p.shortName)} <span class="text-muted">${p.model}</span></div><div class="buybar__price">${p.rental ? html`${t('Thuê')} <b>${money(p.rental)}</b>/${t('tháng')} · ` : ''}${t('Mua')} ${money(p.price)}</div></div>
    <div class="buybar__btns"><button class="btn btn--cta" type="button" data-consult="${p.id}" data-consult-mode="rent">${p.rental ? t('Đăng ký thuê') : t('Đặt mua')}</button><button class="btn btn--dark" type="button" data-consult="${p.id}" data-consult-mode="buy">${t('Tư vấn mua')}</button></div></div></div>`;
}
