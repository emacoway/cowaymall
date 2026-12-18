/** Ánh xạ trang -> hàm render nội dung chính. Dùng chung cho build tĩnh (SEO) và trình duyệt. */
import { findProduct, categories } from '../core/ctx.js';
import { ctx } from '../core/ctx.js';
import { renderHome } from './home.js';
import { renderProduct } from './product.js';
import { renderListing, renderNewsList, renderArticle, renderPromotions, renderReviews, renderContact, renderPolicy, renderCompare, render404 } from './pages.js';

export function renderMain(page, id, extra = {}) {
  switch (page) {
    case 'home': return renderHome();
    case 'product': { const p = findProduct(id); return String(p && p.visible !== false ? renderProduct(p) : render404()); }
    case 'products': return String(renderListing(null));
    case 'category': { const c = categories().find((x) => x.id === id || x.slug === id); return String(c ? renderListing(c) : render404()); }
    case 'news': return String(renderNewsList());
    case 'article': { const n = (ctx.data.news || []).find((x) => (x.id === id || x.slug === id) && x.visible !== false); return String(n ? renderArticle(n) : render404()); }
    case 'promos': return String(renderPromotions());
    case 'reviews': return String(renderReviews());
    case 'contact': return String(renderContact());
    case 'policy': return String(renderPolicy());
    case 'compare': return String(renderCompare(extra.ids || []));
    default: return String(render404());
  }
}

/** Đường dẫn (tương đối với gốc ngôn ngữ) của mỗi trang */
export function pathFor(page, id) {
  return ({
    home: 'index.html', products: 'san-pham.html', news: 'tin-tuc.html', promos: 'khuyen-mai.html', reviews: 'danh-gia.html',
    contact: 'lien-he.html', policy: 'chinh-sach.html', compare: 'so-sanh.html', 404: '404.html',
    product: `san-pham/${id}.html`, category: `danh-muc/${id}.html`, article: `tin-tuc/${id}.html`,
  })[page] || 'index.html';
}
