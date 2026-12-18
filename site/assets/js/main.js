/**
 * Điểm khởi động website.
 * Trang HTML đã được build sẵn (SEO). Khi dữ liệu trên Google Sheet mới hơn bản build,
 * nội dung được render lại ngay trên trình duyệt => thay đổi trong Admin hiển thị tức thì.
 */
import { setCtx, ctx } from './core/ctx.js';
import { setDict, addDict, misses } from './core/i18n.js';
import { loadData, translateMissing, hasApi } from './core/api.js';
import { renderHeader, renderFooter, renderFloating } from './render/layout.js';
import { renderMain } from './render/router.js';
import { pageMeta } from './render/seo.js';
import { truncate } from './core/html.js';
import { $, applyTheme, mountHeader, mountSearch, mountDrawer, mountReveal, mountMisc, mountCountdown, mountTilt } from './ui/common.js';
import { mountHero, mountTabs, mountCarousels, mountFinder, mountRecent } from './ui/widgets.js';
import { mountGallery, mountPricing, mountProductNav } from './ui/product.js';
import { mountForms } from './ui/forms.js';
import { mountListing, mountCompare, mountFilters } from './ui/pages.js';

const H = document.documentElement;
const root = H.dataset.root || './';
const lang = H.lang === 'ko' ? 'ko' : 'vi';
const page = document.body.dataset.page || 'home';
let id = document.body.dataset.id || '';
const qs = new URLSearchParams(location.search);
const dynamic = !id && (page === 'product' || page === 'article' || page === 'category') && qs.get('p');
if (dynamic) id = qs.get('p').slice(0, 100);

function renderAll() {
  $('#site-header').innerHTML = renderHeader();
  $('#app').innerHTML = renderMain(page, id);
  $('#site-footer').innerHTML = renderFooter();
  $('#site-float').innerHTML = renderFloating();
  const m = pageMeta(page, id);
  document.title = m.title;
  const d = document.querySelector('meta[name="description"]'); if (d && m.description) d.content = truncate(m.description, 160);
}

function mountDom() {
  mountHeader(); mountSearch(); mountDrawer(); mountReveal(); mountMisc();
  mountForms(); mountCompare(); mountCountdown(); mountTilt();
  mountHero(); mountTabs(); mountCarousels(); mountFinder(); mountRecent();
  mountGallery(); mountPricing(); mountProductNav();
  mountListing(document, (g) => mountReveal(g)); mountFilters();
}

async function boot() {
  try {
    const { data, dict, source } = await loadData(root, lang);
    setCtx({ root, lang, data, page, id, path: H.dataset.path || 'index.html' });
    setDict(dict);
    applyTheme(data.settings || {});
    const built = document.querySelector('meta[name="data-version"]')?.content || '';
    if (dynamic || String(data._version) !== built || !$('#app').children.length) { renderAll(); H.dataset.rendered = source; }
    mountDom();
    if (location.hash && dynamic) document.querySelector(location.hash)?.scrollIntoView();
    // Tiếng Hàn: dịch tự động các chuỗi còn thiếu bằng Gemini (qua Apps Script)
    if (lang === 'ko' && hasApi() && misses.size) {
      const got = await translateMissing([...misses]).catch(() => ({}));
      if (Object.keys(got).length) { addDict(got); misses.clear(); renderAll(); mountDom(); }
    }
  } catch (e) {
    console.error('[coway] boot error', e);
    H.classList.remove('no-js');
    document.querySelectorAll('.reveal').forEach((r) => r.classList.add('is-in'));
  }
}
boot();
export { ctx };
