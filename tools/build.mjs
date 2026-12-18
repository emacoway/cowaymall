#!/usr/bin/env node
/**
 * BUILD TĨNH CHUẨN SEO / GEO
 * ------------------------------------------------------------------
 * Sinh sẵn HTML cho mọi trang (VI + KO) từ dữ liệu, để Google & các AI search đọc được
 * nội dung đầy đủ mà không cần chạy JavaScript.
 *
 *   node tools/build.mjs                    # dùng site/data/site-data.json
 *   API_URL=https://script.google.com/macros/s/xxx/exec node tools/build.mjs
 *                                           # kéo dữ liệu mới nhất từ Google Sheet trước khi build
 *
 * Kết quả: site/*.html, site/san-pham/*, site/danh-muc/*, site/tin-tuc/*, site/ko/**,
 *          sitemap.xml, robots.txt, llms.txt, llms-full.txt, assets/css/app.css
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = path.join(ROOT, 'site');
const JS = (p) => pathToFileURL(path.join(SITE, 'assets/js', p)).href;

const { setCtx, ctx, visible } = await import(JS('core/ctx.js'));
const { setDict, misses, t } = await import(JS('core/i18n.js'));
const { renderHead, renderDocument } = await import(JS('render/layout.js'));
const { renderMain, pathFor } = await import(JS('render/router.js'));
const { pageMeta, absUrl } = await import(JS('render/seo.js'));
const { stripTags } = await import(JS('core/html.js'));

/* ---------------------------------------------------------------- dữ liệu */
async function getData() {
  const api = process.env.API_URL;
  if (api) {
    console.log('↓ Lấy dữ liệu từ', api);
    const get = async (lang) => (await (await fetch(`${api}?action=public&lang=${lang}&nocache=1`)).json());
    const vi = await get('vi'), ko = await get('ko');
    if (!vi.ok) throw new Error('API lỗi: ' + vi.error);
    fs.writeFileSync(path.join(SITE, 'data/site-data.json'), JSON.stringify(vi.data, null, 1));
    fs.writeFileSync(path.join(SITE, 'data/i18n-ko.json'), JSON.stringify(ko.i18n || {}, null, 1));
    return { data: vi.data, ko: ko.i18n || {} };
  }
  const data = JSON.parse(fs.readFileSync(path.join(SITE, 'data/site-data.json'), 'utf8'));
  let ko = {};
  try { ko = JSON.parse(fs.readFileSync(path.join(SITE, 'data/i18n-ko.json'), 'utf8')); } catch { /* chưa có */ }
  return { data, ko };
}

/* ---------------------------------------------------------------- CSS bundle */
function buildCss() {
  const dir = path.join(SITE, 'assets/css/modules');
  const css = fs.readdirSync(dir).filter((f) => f.endsWith('.css')).sort().map((f) => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n');
  const min = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s*\n\s*/g, '\n').replace(/\n+/g, '\n').replace(/\s*([{};,])\s*/g, '$1').replace(/;}/g, '}');
  fs.writeFileSync(path.join(SITE, 'assets/css/app.css'), min);
  return (min.length / 1024).toFixed(1);
}

/* ---------------------------------------------------------------- ghi trang */
const written = [];
function write(rel, html) {
  const f = path.join(SITE, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, html);
  written.push(rel);
}
const depthRoot = (rel) => '../'.repeat(rel.split('/').length - 1) || './';

function buildPage(lang, page, id, { noindex = false, file } = {}) {
  const relInLang = file || pathFor(page, id);
  const rel = (lang === 'ko' ? 'ko/' : '') + relInLang;
  setCtx({ root: depthRoot(rel), lang, page, id, path: relInLang });
  const main = renderMain(page, id);
  const m = pageMeta(page, id);
  const alt = { vi: absUrl(relInLang), ko: absUrl('ko/' + relInLang), 'x-default': absUrl(relInLang) };
  const head = String(renderHead({ title: m.title, description: stripTags(m.description || '').slice(0, 300), canonical: absUrl(rel), alternates: noindex || page === '404' ? {} : alt, image: m.image, type: m.type, jsonld: m.jsonld, noindex: noindex || m.noindex, version: ctx.data._version }));
  write(rel, renderDocument({ head, page, id: file ? '' : id, main }));
  return { rel, relInLang, page, id, noindex: noindex || m.noindex };
}

/* ---------------------------------------------------------------- sitemap, robots, llms */
function sitemap(pages, data) {
  const today = new Date().toISOString().slice(0, 10);
  const urls = pages.filter((p) => !p.noindex && !p.rel.startsWith('ko/')).map((p) => {
    const prod = p.page === 'product' ? data.products.find((x) => x.id === p.id) : null;
    const imgs = prod ? (prod.gallery || []).map((g) => `<image:image><image:loc>${absUrl(g)}</image:loc></image:image>`).join('') : '';
    const pri = p.page === 'home' ? '1.0' : p.page === 'product' || p.page === 'category' ? '0.9' : '0.7';
    return ['', 'ko/'].map((pre) => `<url><loc>${absUrl(pre + p.relInLang)}</loc><lastmod>${today}</lastmod><priority>${pri}</priority>` +
      `<xhtml:link rel="alternate" hreflang="vi" href="${absUrl(p.relInLang)}"/><xhtml:link rel="alternate" hreflang="ko" href="${absUrl('ko/' + p.relInLang)}"/><xhtml:link rel="alternate" hreflang="x-default" href="${absUrl(p.relInLang)}"/>${imgs}</url>`).join('\n');
  });
  fs.writeFileSync(path.join(SITE, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls.join('\n')}\n</urlset>\n`);
  fs.writeFileSync(path.join(SITE, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /product.html\nDisallow: /bai-viet.html\n\n# AI crawlers được phép đọc nội dung công khai (GEO)\nUser-agent: GPTBot\nAllow: /\nUser-agent: ClaudeBot\nAllow: /\nUser-agent: PerplexityBot\nAllow: /\nUser-agent: Google-Extended\nAllow: /\n\nSitemap: ${absUrl('sitemap.xml')}\n`);
}

function llms(data) {
  setCtx({ lang: 'vi', root: './' });
  const st = data.settings;
  const prods = visible(data.products);
  const cats = visible(data.categories);
  const line = (p) => `- [${p.name}](${absUrl('san-pham/' + p.slug + '.html')}): ${stripTags(p.summary)} Giá mua ${(+p.price).toLocaleString('vi-VN')}₫${p.rental ? `; thuê ${(+p.rental).toLocaleString('vi-VN')}₫/tháng` : ''}.`;
  let s = `# ${st.siteName}\n\n> ${st.seoDescription}\n\nHotline: ${st.hotline} · Email: ${st.email} · Giờ làm việc: ${st.workingHours}\n\n`;
  cats.forEach((c) => { s += `## ${c.name}\n\n${c.desc}\n\n${prods.filter((p) => p.category === c.id).map(line).join('\n')}\n\n`; });
  s += `## Trang hữu ích\n\n- [So sánh sản phẩm](${absUrl('so-sanh.html')})\n- [Khuyến mãi](${absUrl('khuyen-mai.html')})\n- [Chính sách & Heart Service](${absUrl('chinh-sach.html')})\n- [Liên hệ & Showroom](${absUrl('lien-he.html')})\n- [Tin tức](${absUrl('tin-tuc.html')})\n\n## Optional\n\n- [Toàn văn thông số](${absUrl('llms-full.txt')})\n`;
  fs.writeFileSync(path.join(SITE, 'llms.txt'), s);
  let f = `# ${st.siteName} — Thông tin chi tiết sản phẩm\n\n${st.seoDescription}\n\n`;
  prods.forEach((p) => {
    f += `## ${p.name}\n\nURL: ${absUrl('san-pham/' + p.slug + '.html')}\nModel: ${p.model}\nGiá mua: ${(+p.price).toLocaleString('vi-VN')}₫\n${p.rental ? `Giá thuê: ${(+p.rental).toLocaleString('vi-VN')}₫/tháng\n` : ''}${p.hs1 ? `Heart Service: 1 năm ${(+p.hs1).toLocaleString('vi-VN')}₫, 2 năm ${(+p.hs2).toLocaleString('vi-VN')}₫\n` : ''}\n${stripTags(p.summary)}\n\nĐiểm nổi bật:\n${(p.highlights || []).map((h) => `- ${h}`).join('\n')}\n\nThông số:\n${(p.specs || []).map((x) => `- ${x.label}: ${x.value}`).join('\n')}\n\n${(p.filters || []).length ? `Lõi/màng lọc:\n${p.filters.map((x) => `- ${x.name}: thay ${x.cycle}${+x.price ? `, ${(+x.price).toLocaleString('vi-VN')}₫` : ''}`).join('\n')}\n\n` : ''}`;
  });
  f += `## Câu hỏi thường gặp\n\n${visible(data.faqs).map((q) => `### ${q.q}\n${stripTags(q.a)}\n`).join('\n')}`;
  fs.writeFileSync(path.join(SITE, 'llms-full.txt'), f);
}

function manifest(st) {
  fs.writeFileSync(path.join(SITE, 'manifest.webmanifest'), JSON.stringify({ name: st.siteName, short_name: 'Coway Mall', start_url: './index.html', display: 'standalone', background_color: '#ffffff', theme_color: st.primaryColor || '#0066cc', lang: 'vi', icons: [{ src: 'assets/img/brand/favicon.svg', sizes: 'any', type: 'image/svg+xml' }] }, null, 1));
}

/* ---------------------------------------------------------------- main */
const { data, ko } = await getData();
setCtx({ data });
console.log('CSS bundle:', buildCss(), 'KB');
for (const d of ['san-pham', 'danh-muc', 'tin-tuc', 'ko']) fs.rmSync(path.join(SITE, d), { recursive: true, force: true });

const pages = [];
const missingKo = new Set();
for (const lang of ['vi', 'ko']) {
  setDict(lang === 'ko' ? ko : {});
  misses.clear();
  for (const pg of ['home', 'products', 'news', 'promos', 'reviews', 'contact', 'policy', 'compare', '404']) pages.push(buildPage(lang, pg, ''));
  for (const c of visible(data.categories)) pages.push(buildPage(lang, 'category', c.slug || c.id));
  for (const p of visible(data.products)) pages.push(buildPage(lang, 'product', p.slug || p.id));
  for (const n of visible(data.news)) pages.push(buildPage(lang, 'article', n.slug || n.id));
  pages.push(buildPage(lang, 'product', '', { noindex: true, file: 'product.html' }));
  pages.push(buildPage(lang, 'article', '', { noindex: true, file: 'bai-viet.html' }));
  if (lang === 'ko') misses.forEach((m) => missingKo.add(m));
}
sitemap(pages, data);
llms(data);
manifest(data.settings);
fs.writeFileSync(path.join(SITE, 'data/i18n-missing.json'), JSON.stringify([...missingKo], null, 1));
console.log(`✔ ${written.length} trang HTML · sitemap.xml · robots.txt · llms.txt`);
console.log(`ℹ Chuỗi tiếng Hàn chưa có bản dịch: ${missingKo.size} (sẽ được Gemini dịch tự động khi có API, xem data/i18n-missing.json)`);
