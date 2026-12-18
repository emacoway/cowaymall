/**
 * Kết nối dữ liệu (chỉ chạy trên trình duyệt)
 *  - Có API_URL  : đọc dữ liệu từ Google Apps Script (Sheet), cache trên trình duyệt
 *  - Không API   : đọc data/site-data.json (+ bản chỉnh sửa demo từ trang quản trị lưu ở localStorage)
 */
import { CONFIG } from '../config.js';

const LS = { get: (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* quota */ } } };
export const hasApi = () => /^https:\/\/script\.google(usercontent)?\.com\//.test(CONFIG.API_URL || '');

function withTimeout(p, ms = CONFIG.REQUEST_TIMEOUT) {
  const ac = new AbortController();
  const tm = setTimeout(() => ac.abort(), ms);
  return { signal: ac.signal, done: () => clearTimeout(tm) };
}

export async function apiGet(params) {
  const u = new URL(CONFIG.API_URL);
  Object.entries(params).forEach(([k, v]) => u.searchParams.set(k, v));
  const to = withTimeout();
  try {
    const r = await fetch(u, { signal: to.signal, credentials: 'omit', redirect: 'follow' });
    const j = await r.json();
    if (!j.ok) throw new Error(j.error || 'API error');
    return j;
  } finally { to.done(); }
}
/** POST dạng text/plain để tránh preflight CORS của Apps Script */
export async function apiPost(body) {
  if (!hasApi()) throw new Error('NO_API');
  const to = withTimeout(0, 30000);
  try {
    const r = await fetch(CONFIG.API_URL, { method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'text/plain;charset=utf-8' }, signal: to.signal, credentials: 'omit', redirect: 'follow' });
    const j = await r.json();
    if (!j.ok) throw Object.assign(new Error(j.error || 'API error'), { code: j.code });
    return j;
  } finally { to.done(); }
}

async function fetchJson(url) {
  const r = await fetch(url, { cache: 'no-cache' });
  if (!r.ok) throw new Error(r.status);
  return r.json();
}

/** Tải dữ liệu website + từ điển tiếng Hàn */
export async function loadData(root, lang) {
  const key = `cw_cache_${lang}`;
  if (hasApi()) {
    const cached = LS.get(key);
    const fresh = cached && Date.now() - cached.ts < CONFIG.CACHE_MINUTES * 60000;
    if (fresh) return { data: cached.data, dict: cached.dict, source: 'cache' };
    try {
      const j = await apiGet({ action: 'public', lang });
      LS.set(key, { ts: Date.now(), data: j.data, dict: j.i18n || {} });
      return { data: j.data, dict: j.i18n || {}, source: 'api' };
    } catch (e) {
      if (cached) return { data: cached.data, dict: cached.dict, source: 'stale' };
      console.warn('[coway] API lỗi, dùng dữ liệu tĩnh', e);
    }
  }
  const demo = LS.get('cw_demo_data');
  const data = demo || (await fetchJson(root + 'data/site-data.json'));
  let dict = {};
  if (lang === 'ko') {
    try { dict = await fetchJson(root + 'data/i18n-ko.json'); } catch { /* chưa có */ }
    Object.assign(dict, LS.get('cw_demo_i18n') || {});
  }
  return { data, dict, source: demo ? 'demo' : 'static' };
}

export function clearCache() { ['vi', 'ko'].forEach((l) => localStorage.removeItem(`cw_cache_${l}`)); }

/** Gửi danh sách chuỗi chưa có bản dịch → Apps Script dịch bằng Gemini và lưu lại */
export async function translateMissing(strings) {
  if (!hasApi() || !strings.length) return {};
  const j = await apiPost({ action: 'translate', strings: strings.slice(0, 120) });
  const key = 'cw_cache_ko';
  const c = LS.get(key);
  if (c) { Object.assign(c.dict, j.i18n || {}); LS.set(key, c); }
  return j.i18n || {};
}
export { LS };
