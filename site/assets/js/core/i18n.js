/**
 * Đa ngôn ngữ VI / KO
 *  - Chuỗi giao diện cố định: dịch sẵn trong ui-ko.js
 *  - Nội dung (sản phẩm, tin tức...): từ điển do Gemini dịch tự động, lưu ở Google Sheet (tab I18N)
 *    hoặc data/i18n-ko.json khi chạy demo.
 *  t('Chuỗi tiếng Việt', {n: 3}) -> tự trả về bản tiếng Hàn khi lang = 'ko'
 */
import { ctx } from './ctx.js';
import { UI_KO } from './ui-ko.js';

let DICT = {};
export const misses = new Set();
export function setDict(d) { DICT = d || {}; }
export function getDict() { return DICT; }
export function addDict(d) { Object.assign(DICT, d || {}); }

const fill = (s, vars) => (vars ? s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? '')) : s);

/** Dịch chuỗi (UI hoặc nội dung). Chuỗi rỗng/số/URL giữ nguyên. */
export function t(s, vars) {
  if (s == null || s === '') return '';
  s = String(s);
  if (ctx.lang !== 'ko') return fill(s, vars);
  const k = s.trim();
  if (!/[A-Za-zÀ-ỹ]/.test(k) || /^(https?:|assets\/|#)/.test(k)) return fill(s, vars);
  const v = UI_KO[k] ?? DICT[k];
  if (v == null) { if (/[À-ỹđĐ]/.test(k)) misses.add(k); return fill(s, vars); }
  return fill(v, vars);
}
/** Dịch mảng chuỗi */
export const ta = (arr) => (arr || []).map((x) => t(x));

const NF = { vi: new Intl.NumberFormat('vi-VN'), ko: new Intl.NumberFormat('ko-KR') };
export function money(n) {
  const v = Number(n) || 0;
  if (!v) return t('Liên hệ');
  return ctx.lang === 'ko' ? `${NF.ko.format(v)}동` : `${NF.vi.format(v)}₫`;
}
export const num = (n) => NF[ctx.lang === 'ko' ? 'ko' : 'vi'].format(Number(n) || 0);
export function date(d) {
  if (!d) return '';
  const x = new Date(d);
  if (isNaN(x)) return String(d);
  return ctx.lang === 'ko' ? `${x.getFullYear()}.${String(x.getMonth() + 1).padStart(2, '0')}.${String(x.getDate()).padStart(2, '0')}` : `${String(x.getDate()).padStart(2, '0')}/${String(x.getMonth() + 1).padStart(2, '0')}/${x.getFullYear()}`;
}
