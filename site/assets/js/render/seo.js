/** SEO & GEO: tiêu đề, mô tả, dữ liệu cấu trúc JSON-LD (Organization, Product, FAQ, Article, Breadcrumb...) */
import { stripTags, truncate } from '../core/html.js';
import { t, money } from '../core/i18n.js';
import { ctx, S, visible, products, categories, findProduct } from '../core/ctx.js';

export const absUrl = (path = '') => {
  const base = (S().siteUrl || '').replace(/\/$/, '');
  if (/^https?:/i.test(path)) return path;
  return base + '/' + String(path).replace(/^(\.\.\/|\.\/)+/, '');
};
const L = (p) => (ctx.lang === 'ko' ? 'ko/' : '') + p;

function org() {
  const st = S();
  return {
    '@type': 'Organization', '@id': absUrl('#org'), name: st.siteName, url: absUrl(''), logo: absUrl(st.logo || 'assets/img/brand/mark.svg'),
    telephone: st.hotline, email: st.email,
    address: st.address ? { '@type': 'PostalAddress', streetAddress: st.address, addressCountry: 'VN' } : undefined,
    sameAs: ['facebook', 'youtube', 'instagram', 'tiktok'].map((k) => st[k]).filter(Boolean),
    contactPoint: st.hotline ? [{ '@type': 'ContactPoint', telephone: st.hotline, contactType: 'customer service', areaServed: 'VN', availableLanguage: ['Vietnamese', 'Korean'] }] : undefined,
  };
}
const crumbLd = (items) => ({ '@type': 'BreadcrumbList', itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, item: absUrl(it.path) })) });
const faqLd = (list) => (list && list.length ? { '@type': 'FAQPage', mainEntity: list.map((f) => ({ '@type': 'Question', name: t(f.q), acceptedAnswer: { '@type': 'Answer', text: stripTags(t(f.a)) } })) } : null);
const graph = (...items) => ({ '@context': 'https://schema.org', '@graph': items.filter(Boolean) });

export function productLd(p) {
  const st = S();
  const reviews = visible(ctx.data.reviews).filter((r) => r.product === p.id && !r.sample);
  const ld = {
    '@type': 'Product', '@id': absUrl(L(`san-pham/${p.slug}.html#product`)), name: t(p.name), sku: p.model, mpn: p.model,
    brand: { '@type': 'Brand', name: 'Coway' }, category: t(categories().find((c) => c.id === p.category)?.name || ''),
    image: (p.gallery || [p.thumb]).map((g) => absUrl(g)).concat(p.ogImage ? [absUrl(p.ogImage)] : []),
    description: stripTags(t(p.summary)) + ' ' + (p.highlights || []).map(t).join('. '),
    color: t(p.colorName || ''),
    additionalProperty: (p.specs || []).map((s) => ({ '@type': 'PropertyValue', name: t(s.label), value: t(s.value) })),
    offers: [{ '@type': 'Offer', price: +p.price || 0, priceCurrency: 'VND', availability: p.stock === 'out' ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock', url: absUrl(L(`san-pham/${p.slug}.html`)), seller: { '@id': absUrl('#org') }, itemCondition: 'https://schema.org/NewCondition' }],
  };
  if (p.rental) ld.offers.push({ '@type': 'Offer', name: t('Thuê theo tháng'), priceSpecification: { '@type': 'UnitPriceSpecification', price: +p.rental, priceCurrency: 'VND', unitCode: 'MON', referenceQuantity: { '@type': 'QuantitativeValue', value: 1, unitCode: 'MON' } }, priceCurrency: 'VND', price: +p.rental, url: absUrl(L(`san-pham/${p.slug}.html`)), availability: ld.offers[0].availability });
  if (reviews.length) {
    ld.aggregateRating = { '@type': 'AggregateRating', ratingValue: (reviews.reduce((a, r) => a + (+r.rating || 0), 0) / reviews.length).toFixed(1), reviewCount: reviews.length };
    ld.review = reviews.slice(0, 5).map((r) => ({ '@type': 'Review', reviewRating: { '@type': 'Rating', ratingValue: +r.rating || 5 }, author: { '@type': 'Person', name: String(r.name).split(' ')[0] }, reviewBody: t(r.content), datePublished: r.date }));
  }
  return ld;
}

/** Trả về {title, description, image, type, jsonld, noindex} cho từng trang */
export function pageMeta(page, id) {
  const st = S();
  const site = st.siteName || 'Coway Mall';
  const home = { name: t('Trang chủ'), path: L('index.html') };
  const web = { '@type': 'WebSite', '@id': absUrl('#web'), url: absUrl(''), name: site, inLanguage: ctx.lang, publisher: { '@id': absUrl('#org') }, potentialAction: { '@type': 'SearchAction', target: absUrl(L('san-pham.html')) + '?q={q}', 'query-input': 'required name=q' } };
  switch (page) {
    case 'home': {
      return { title: t(st.seoTitle || site), description: t(st.seoDescription), image: st.ogImage,
        jsonld: [graph(org(), web, faqLd(visible(ctx.data.faqs)), { '@type': 'ItemList', name: t('Sản phẩm bán chạy'), itemListElement: products().slice(0, 10).map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: absUrl(L(`san-pham/${p.slug}.html`)), name: t(p.name) })) },
          ...visible(ctx.data.showrooms).map((s) => ({ '@type': 'LocalBusiness', name: `${site} – ${t(s.name)}`, address: { '@type': 'PostalAddress', streetAddress: t(s.address), addressCountry: 'VN' }, telephone: s.phone, parentOrganization: { '@id': absUrl('#org') } })))] };
    }
    case 'product': {
      const p = findProduct(id);
      if (!p) return pageMeta('404');
      const cat = categories().find((c) => c.id === p.category);
      return { title: t(p.seoTitle) || `${t(p.name)}${p.rental ? ` – ${t('Thuê')} ${money(p.rental)}/${t('tháng')}` : ''} | ${site}`,
        description: truncate(t(p.seoDescription) || `${t(p.summary)} ${t('Giá mua')} ${(+p.price).toLocaleString('vi-VN')}₫${p.rental ? `, ${t('thuê')} ${(+p.rental).toLocaleString('vi-VN')}₫/${t('tháng')}` : ''}.`, 160),
        image: p.ogImage || p.thumb, type: 'product',
        jsonld: [graph(org(), productLd(p), crumbLd([home, { name: t('Sản phẩm'), path: L('san-pham.html') }, cat ? { name: t(cat.name), path: L(`danh-muc/${cat.slug}.html`) } : null, { name: t(p.shortName), path: L(`san-pham/${p.slug}.html`) }].filter(Boolean)), faqLd(p.faq))] };
    }
    case 'category': {
      const c = categories().find((x) => x.id === id);
      if (!c) return pageMeta('404');
      const list = products().filter((p) => p.category === c.id);
      return { title: `${t(c.name)} Coway ${t('chính hãng')} – ${t('Mua & thuê')} | ${site}`, description: truncate(`${t(c.desc)} ${list.map((p) => t(p.shortName)).join(', ')}.`, 160), image: c.image,
        jsonld: [graph(org(), crumbLd([home, { name: t('Sản phẩm'), path: L('san-pham.html') }, { name: t(c.name), path: L(`danh-muc/${c.slug}.html`) }]),
          { '@type': 'CollectionPage', name: t(c.name), url: absUrl(L(`danh-muc/${c.slug}.html`)), mainEntity: { '@type': 'ItemList', itemListElement: list.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: absUrl(L(`san-pham/${p.slug}.html`)), name: t(p.name) })) } })] };
    }
    case 'products':
      return { title: `${t('Tất cả sản phẩm')} – ${t('Máy lọc nước, máy lọc không khí Coway')} | ${site}`, description: t('Danh sách máy lọc nước, máy lọc không khí Coway chính hãng: giá mua, giá thuê theo tháng, thông số kỹ thuật.'), jsonld: [graph(org(), crumbLd([home, { name: t('Sản phẩm'), path: L('san-pham.html') }]))] };
    case 'article': {
      const n = (ctx.data.news || []).find((x) => x.id === id || x.slug === id);
      if (!n) return pageMeta('404');
      return { title: `${t(n.title)} | ${site}`, description: truncate(t(n.summary), 160), image: n.image, type: 'article',
        jsonld: [graph(org(), crumbLd([home, { name: t('Tin tức'), path: L('tin-tuc.html') }, { name: t(n.title), path: L(`tin-tuc/${n.slug}.html`) }]),
          { '@type': 'Article', headline: t(n.title), description: t(n.summary), image: absUrl(n.image), datePublished: n.date, dateModified: n.updated || n.date, author: { '@type': 'Organization', name: n.author || site }, publisher: { '@id': absUrl('#org') }, inLanguage: ctx.lang, mainEntityOfPage: absUrl(L(`tin-tuc/${n.slug}.html`)) })] };
    }
    case 'news': return { title: `${t('Kiến thức & Tin tức')} | ${site}`, description: t('Cẩm nang chọn máy lọc nước, máy lọc không khí, lịch thay lõi lọc và tin tức Coway.'), jsonld: [graph(org(), crumbLd([home, { name: t('Tin tức'), path: L('tin-tuc.html') }]))] };
    case 'promos': return { title: `${t('Ưu đãi & Sự kiện')} | ${site}`, description: t('Chương trình khuyến mãi khi mua và thuê máy lọc nước, máy lọc không khí Coway.'), jsonld: [graph(org())] };
    case 'reviews': return { title: `${t('Đánh giá khách hàng')} | ${site}`, description: t('Đánh giá thực tế của khách hàng về máy lọc nước và máy lọc không khí Coway.'), jsonld: [graph(org())] };
    case 'contact': return { title: `${t('Liên hệ & Showroom')} | ${site}`, description: truncate(`${t('Đăng ký tư vấn miễn phí')}. Hotline ${st.hotline}. ${visible(ctx.data.showrooms).map((s) => t(s.address)).join(' · ')}`, 160), jsonld: [graph(org())] };
    case 'policy': return { title: `${t('Chính sách & Điều khoản')} | ${site}`, description: t('Điều khoản thuê máy, chính sách bảo mật, bảo hành, giao hàng và Heart Service.'), jsonld: [graph(org(), faqLd(visible(ctx.data.faqs)))] };
    case 'compare': return { title: `${t('So sánh sản phẩm')} | ${site}`, description: t('So sánh thông số, giá mua và giá thuê các dòng máy Coway.'), noindex: false, jsonld: [] };
    default: return { title: `${t('Không tìm thấy trang')} | ${site}`, description: '', noindex: true, jsonld: [] };
  }
}
