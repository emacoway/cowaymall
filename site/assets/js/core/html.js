/**
 * An toàn HTML: mọi giá trị chèn vào template đều được escape tự động.
 * Dùng: html`<p>${userText}</p>`   |   raw(trustedHtml)   |   sanitize(richText)
 * Module thuần (không dùng DOM) để chạy được cả trên trình duyệt lẫn Node (build SEO).
 */
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '`': '&#96;' };
export const esc = (v) => (v == null ? '' : String(v)).replace(/[&<>"'`]/g, (c) => ESC[c]);

class Safe { constructor(s) { this.s = s; } toString() { return this.s; } }
export const raw = (s) => new Safe(s == null ? '' : String(s));
const val = (v) => {
  if (v == null || v === false) return '';
  if (v instanceof Safe) return v.s;
  if (Array.isArray(v)) return v.map(val).join('');
  return esc(v);
};
export function html(strings, ...vals) {
  let out = strings[0];
  for (let i = 0; i < vals.length; i++) out += val(vals[i]) + strings[i + 1];
  return new Safe(out);
}
export const str = (s) => (s instanceof Safe ? s.s : String(s ?? ''));

/** URL an toàn cho href/src (chặn javascript:, data: không phải ảnh...) */
export function safeUrl(u, { img = false } = {}) {
  const s = String(u ?? '').trim();
  if (!s) return '';
  if (/^(https?:|mailto:|tel:|#|\.{0,2}\/|[a-z0-9_-]+(\/|\.html|$|\?|#))/i.test(s) && !/^javascript:/i.test(s)) return s;
  if (img && /^data:image\/(png|jpe?g|webp|gif);base64,/i.test(s)) return s;
  if (img && /^blob:/i.test(s)) return s;
  return '';
}

/** Bộ lọc HTML theo danh sách trắng — dùng cho nội dung soạn thảo (tin tức, chính sách) */
const ALLOWED = new Set(['p', 'br', 'b', 'strong', 'i', 'em', 'u', 's', 'ul', 'ol', 'li', 'h2', 'h3', 'h4', 'blockquote', 'a', 'img', 'figure', 'figcaption', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'hr', 'span', 'small', 'sup', 'sub']);
const DROP_WITH_CONTENT = /<(script|style|iframe|object|embed|noscript|template|svg|math|form|textarea|select)[\s\S]*?<\/\1\s*>/gi;
const VOID = new Set(['br', 'img', 'hr']);
export function sanitize(input) {
  let s = String(input ?? '').replace(/<!--[\s\S]*?-->/g, '').replace(DROP_WITH_CONTENT, '');
  let out = '';
  const re = /<\/?([a-zA-Z][a-zA-Z0-9]*)\b([^>]*)>/g;
  let last = 0, m;
  while ((m = re.exec(s))) {
    out += s.slice(last, m.index).replace(/</g, '&lt;').replace(/>/g, '&gt;');
    last = re.lastIndex;
    const tag = m[1].toLowerCase();
    if (!ALLOWED.has(tag)) continue;
    const closing = m[0][1] === '/';
    if (closing) { if (!VOID.has(tag)) out += `</${tag}>`; continue; }
    const attrs = [];
    const ar = /([a-zA-Z-]+)\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+))/g;
    let a;
    while ((a = ar.exec(m[2]))) {
      const name = a[1].toLowerCase();
      const v = a[3] ?? a[4] ?? a[5] ?? '';
      if (name === 'href' && tag === 'a') { const u = safeUrl(v); if (u) attrs.push(`href="${esc(u)}"`); }
      else if (name === 'src' && tag === 'img') { const u = safeUrl(v, { img: true }); if (u) attrs.push(`src="${esc(u)}"`, 'loading="lazy"'); }
      else if (['alt', 'title', 'colspan', 'rowspan', 'id'].includes(name)) attrs.push(`${name}="${esc(v)}"`);
      else if (name === 'target' && v === '_blank') attrs.push('target="_blank"', 'rel="noopener noreferrer"');
    }
    out += `<${tag}${attrs.length ? ' ' + attrs.join(' ') : ''}>`;
  }
  out += s.slice(last).replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return out;
}

/** Bỏ thẻ HTML lấy chữ thuần (cho meta description, JSON-LD) */
export const stripTags = (s) => String(s ?? '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
export const truncate = (s, n = 160) => { s = stripTags(s); return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : s; };
