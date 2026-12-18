/**
 * Ngữ cảnh render dùng chung (trình duyệt & build):
 *   root  : đường dẫn tương đối tới thư mục gốc website ("./", "../", "../../")
 *   lang  : "vi" | "ko"
 *   data  : toàn bộ dữ liệu website
 */
export const ctx = { root: './', lang: 'vi', data: null, page: '', id: '' };
export function setCtx(o) { Object.assign(ctx, o); }

const isAbs = (u) => /^(https?:)?\/\//i.test(u) || /^(data|blob|mailto|tel):/i.test(u);
/** Link nội bộ theo ngôn ngữ: href('san-pham.html') */
export function href(path = '') {
  if (!path) return ctx.root + (ctx.lang === 'ko' ? 'ko/' : '') + 'index.html';
  if (path.startsWith('#') || isAbs(path)) return path;
  return ctx.root + (ctx.lang === 'ko' ? 'ko/' : '') + path.replace(/^\.?\//, '');
}
/** Link tới tài nguyên (ảnh, css...) — luôn tính từ gốc, không theo ngôn ngữ */
export function asset(path = '') {
  if (!path) return '';
  if (isAbs(path)) return path;
  return ctx.root + path.replace(/^\.?\//, '');
}
/** Đổi ngôn ngữ: trả về URL tương ứng của trang hiện tại ở ngôn ngữ kia */
export function altLangHref(target, currentPath) {
  return ctx.root + (target === 'ko' ? 'ko/' : '') + currentPath;
}
export const productHref = (p) => href(`san-pham/${p.slug || p.id}.html`);
export const newsHref = (n) => href(`tin-tuc/${n.slug || n.id}.html`);
export const catHref = (c) => href(`danh-muc/${c.slug || c.id}.html`);

export const S = () => (ctx.data && ctx.data.settings) || {};
export const visible = (arr) => (arr || []).filter((x) => x && x.visible !== false && x.visible !== 'FALSE').sort((a, b) => (+a.order || 0) - (+b.order || 0));
export const products = () => visible(ctx.data?.products);
export const findProduct = (id) => (ctx.data?.products || []).find((p) => p.id === id || p.slug === id);
export const categories = () => visible(ctx.data?.categories);
