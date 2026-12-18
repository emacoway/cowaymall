/** Trình dựng form quản trị: hiển thị trường theo schema, liên kết 2 chiều với đối tượng dữ liệu */
import { esc, sanitize } from '../../assets/js/core/html.js';
import { icon } from '../../assets/js/core/icons.js';
import { ICONS } from './schema.js';
import { call, DEMO } from './api.js';
import { toast, pickImage, ask, askText } from './ui.js';

const getP = (o, path) => path.split('.').reduce((a, k) => (a == null ? a : a[k]), o);
const setP = (o, path, v) => { const ks = path.split('.'); let a = o; ks.slice(0, -1).forEach((k, i) => { if (a[k] == null) a[k] = /^\d+$/.test(ks[i + 1]) ? [] : {}; a = a[k]; }); a[ks[ks.length - 1]] = v; };
const imgSrc = (u) => (!u ? '' : /^(https?:|data:|blob:)/.test(u) ? u : '../' + u.replace(/^\.?\//, ''));
const fmtMoney = (n) => (Number(n) || 0).toLocaleString('vi-VN');

let CTX = { options: {} };   // danh sách lựa chọn động: products, categories
export function setFormContext(c) { CTX = { ...CTX, ...c }; }

function optionsOf(f) {
  const o = typeof f.options === 'string' ? CTX.options[f.options] || [] : f.options || [];
  return o.map((x) => (typeof x === 'string' ? { v: x, l: x } : x));
}

export function fieldHtml(f, v, path) {
  const id = 'f_' + path.replace(/\W/g, '_');
  const lab = f.label ? `<label class="fl" for="${id}">${esc(f.label)}${f.req ? ' <b class="req">*</b>' : ''}</label>` : '';
  const help = f.help ? `<small class="help">${esc(f.help)}</small>` : '';
  const ro = f.readonly ? ' readonly' : '';
  const wrap = (inner) => `<div class="fg fg--${f.w || 'full'}" data-field="${esc(path)}">${lab}${inner}${help}</div>`;
  switch (f.type) {
    case 'note': return `<div class="fg fg--full"><p class="note">${esc(f.label)}</p></div>`;
    case 'textarea': return wrap(`<textarea class="in" id="${id}" data-path="${esc(path)}" rows="3"${f.max ? ` maxlength="${f.max * 2}"` : ''}${ro}>${esc(v ?? '')}</textarea>${f.max ? `<small class="cnt" data-cnt="${f.max}">${String(v || '').length}/${f.max}</small>` : ''}`);
    case 'number': return wrap(`<input class="in" id="${id}" type="number" step="any" data-path="${esc(path)}" data-type="number" value="${esc(v ?? '')}"${ro}>`);
    case 'money': return wrap(`<div class="money"><input class="in" id="${id}" inputmode="numeric" data-path="${esc(path)}" data-type="money" value="${esc(v ? fmtMoney(v) : '')}"><span>₫</span></div>`);
    case 'date': return wrap(`<input class="in" id="${id}" type="date" data-path="${esc(path)}" value="${esc(v ?? '')}">`);
    case 'bool': return `<div class="fg fg--${f.w || 'full'}" data-field="${esc(path)}"><label class="switch"><input type="checkbox" data-path="${esc(path)}" data-type="bool"${v === false || v === 'FALSE' || (v == null && f.k !== 'visible') ? '' : ' checked'}><span></span>${esc(f.label)}</label></div>`;
    case 'color': return wrap(`<div class="color"><input type="color" data-path="${esc(path)}" data-sync="${id}" value="${/^#[0-9a-f]{6}$/i.test(v) ? v : '#ffffff'}"><input class="in" id="${id}" data-path="${esc(path)}" value="${esc(v ?? '')}" placeholder="#RRGGBB"></div>`);
    case 'select': return wrap(`<select class="in" id="${id}" data-path="${esc(path)}">${(f.k === 'slug' || f.options === 'products' || f.options === 'categories') ? '<option value="">— chọn —</option>' : ''}${optionsOf(f).map((o) => `<option value="${esc(o.v)}"${String(o.v) === String(v ?? '') ? ' selected' : ''}>${esc(o.l)}</option>`).join('')}</select>`);
    case 'icon': return wrap(`<div class="iconsel"><span class="iconsel__pv" data-icon-pv>${icon(v || 'sparkle')}</span><select class="in" id="${id}" data-path="${esc(path)}" data-type="icon">${ICONS.map((o) => `<option value="${o.v}"${o.v === v ? ' selected' : ''}>${o.l}</option>`).join('')}</select></div>`);
    case 'image': return wrap(`<div class="img-field" data-img="${esc(path)}">
        <div class="img-field__pv">${v ? `<img src="${esc(imgSrc(v))}" alt="">` : '<span>Chưa có ảnh</span>'}</div>
        <div class="img-field__ctl"><input class="in" id="${id}" data-path="${esc(path)}" value="${esc(v ?? '')}" placeholder="Dán link ảnh hoặc tải lên">
        <div class="row"><button type="button" class="btn-s" data-upload="${esc(path)}">⬆ Tải lên</button><button type="button" class="btn-s btn-s--ghost" data-lib="${esc(path)}">🖼 Thư viện</button>${v ? `<button type="button" class="btn-s btn-s--ghost" data-clear="${esc(path)}">✕</button>` : ''}</div></div></div>`);
    case 'images': {
      const arr = Array.isArray(v) ? v : [];
      return wrap(`<div class="gal">${arr.map((u, i) => `<div class="gal__it"><img src="${esc(imgSrc(u))}" alt=""><div class="gal__ctl"><button type="button" data-gal-move="${esc(path)}|${i}|-1" title="Lên">←</button><button type="button" data-gal-move="${esc(path)}|${i}|1" title="Xuống">→</button><button type="button" data-gal-del="${esc(path)}|${i}" title="Xoá">✕</button></div></div>`).join('')}
        <div class="gal__add"><button type="button" class="btn-s" data-gal-upload="${esc(path)}">⬆ Tải ảnh</button><button type="button" class="btn-s btn-s--ghost" data-gal-lib="${esc(path)}">🖼 Thư viện</button><button type="button" class="btn-s btn-s--ghost" data-gal-url="${esc(path)}">🔗 Dán link</button></div></div>`);
    }
    case 'tags': {
      const arr = Array.isArray(v) ? v : String(v || '').split(',').map((x) => x.trim()).filter(Boolean);
      return wrap(`<div class="tags" data-tags="${esc(path)}">${arr.map((t, i) => `<span class="tag">${esc(t)}<button type="button" data-tag-del="${esc(path)}|${i}">×</button></span>`).join('')}<input class="tags__in" id="${id}" placeholder="Nhập rồi Enter" data-tag-in="${esc(path)}"></div>`);
    }
    case 'lines': return wrap(`<textarea class="in" id="${id}" rows="5" data-path="${esc(path)}" data-type="lines">${esc((Array.isArray(v) ? v : []).join('\n'))}</textarea>`);
    case 'json': return wrap(`<textarea class="in mono" id="${id}" rows="8" data-path="${esc(path)}" data-type="json">${esc(JSON.stringify(v ?? {}, null, 2))}</textarea>`);
    case 'html': return wrap(`<div class="rte"><div class="rte__bar">${[['b', 'B'], ['i', 'I'], ['u', 'U'], ['h2', 'H2'], ['h3', 'H3'], ['ul', '• List'], ['ol', '1. List'], ['link', '🔗'], ['img', '🖼'], ['clear', '⌫']].map(([c, l]) => `<button type="button" data-rte="${c}">${l}</button>`).join('')}<button type="button" data-rte="src" class="rte__src">HTML</button></div>
        <div class="rte__ed rich" contenteditable="true" data-rte-ed="${esc(path)}">${sanitize(v || '')}</div><textarea class="in mono" data-path="${esc(path)}" data-type="html" rows="10" hidden>${esc(v || '')}</textarea></div>`);
    case 'list': {
      const arr = Array.isArray(v) ? v : [];
      return wrap(`<div class="lst">${arr.map((it, i) => `<div class="lst__it"><div class="lst__hd"><b>#${i + 1}</b> <span class="lst__ttl">${esc(it?.title || it?.name || it?.label || it?.q || '')}</span><span class="lst__ctl"><button type="button" data-l-move="${esc(path)}|${i}|-1" title="Lên">↑</button><button type="button" data-l-move="${esc(path)}|${i}|1" title="Xuống">↓</button><button type="button" data-l-dup="${esc(path)}|${i}" title="Nhân bản">⧉</button><button type="button" data-l-del="${esc(path)}|${i}" title="Xoá">✕</button></span></div>
        <div class="grid">${f.fields.map((sf) => fieldHtml(sf, it ? it[sf.k] : '', `${path}.${i}.${sf.k}`)).join('')}</div></div>`).join('')}
        <button type="button" class="btn-s btn-s--ghost lst__add" data-l-add="${esc(path)}">+ Thêm mục</button></div>`);
    }
    default: return wrap(`<input class="in" id="${id}" data-path="${esc(path)}" value="${esc(v ?? '')}"${f.placeholder ? ` placeholder="${esc(f.placeholder)}"` : ''}${f.max ? ` maxlength="${f.max * 2}"` : ''}${ro}>${f.max ? `<small class="cnt" data-cnt="${f.max}">${String(v || '').length}/${f.max}</small>` : ''}`);
  }
}

export function formHtml(fields, state) {
  return `<div class="grid">${fields.map((f) => fieldHtml(f, state[f.k], f.k)).join('')}</div>`;
}

/* ---------------- liên kết sự kiện */
function defOf(fields, path) {
  const ks = path.split('.').filter((k) => !/^\d+$/.test(k));
  let list = fields, f = null;
  for (const k of ks) { f = list.find((x) => x.k === k); if (!f) return null; list = f.fields || []; }
  return f;
}
function rerender(root, fields, state, path) {
  const el = root.querySelector(`[data-field="${CSS.escape(path)}"]`); if (!el) return;
  const f = defOf(fields, path); if (!f) return;
  const tmp = document.createElement('div'); tmp.innerHTML = fieldHtml(f, getP(state, path), path);
  el.replaceWith(tmp.firstElementChild);
}

/** Thu nhỏ & nén ảnh trước khi tải lên (tối đa 1920px) */
export async function compressImage(file, max = 1920, q = 0.85) {
  if (!/^image\/(jpeg|png|webp|gif)$/.test(file.type)) throw new Error('Chỉ nhận JPG, PNG, WEBP, GIF');
  if (file.type === 'image/gif') return { data: await new Promise((r) => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(file); }), mime: file.type };
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  const mime = file.type === 'image/png' ? 'image/png' : 'image/webp';
  return { data: c.toDataURL(mime, q), mime };
}
export async function uploadFile(folder = 'chung') {
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/jpeg,image/png,image/webp,image/gif';
  const file = await new Promise((r) => { inp.onchange = () => r(inp.files[0]); inp.click(); });
  if (!file) return null;
  if (file.size > 15 * 1024 * 1024) throw new Error('Ảnh quá lớn (tối đa 15MB trước khi nén)');
  toast('Đang tải ảnh...');
  const { data, mime } = await compressImage(file, DEMO ? 1200 : 1920, DEMO ? 0.8 : 0.85);
  const r = await call('upload', { name: file.name, mime, data, folder });
  toast('Đã tải ảnh lên' + (DEMO ? ' (lưu tạm trên trình duyệt)' : ' Google Drive'));
  return r.url;
}

export function bindForm(root, fields, state, { onChange = () => {}, folder = 'chung' } = {}) {
  const changed = () => onChange(state);
  root.addEventListener('input', (e) => {
    const el = e.target;
    if (el.matches('[data-rte-ed]')) { const p = el.dataset.rteEd, h = sanitize(el.innerHTML); setP(state, p, h); el.nextElementSibling && (root.querySelector(`textarea[data-path="${CSS.escape(p)}"]`).value = h); changed(); return; }
    if (!el.dataset.path) return;
    const p = el.dataset.path, t = el.dataset.type;
    let v = el.type === 'checkbox' ? el.checked : el.value;
    if (t === 'number') v = el.value === '' ? '' : Number(el.value);
    if (t === 'money') { const n = Number(String(el.value).replace(/\D/g, '')) || 0; v = n; }
    if (t === 'lines') v = el.value.split('\n').map((x) => x.trim()).filter(Boolean);
    if (t === 'json') { try { v = JSON.parse(el.value || '{}'); el.classList.remove('is-err'); } catch { el.classList.add('is-err'); return; } }
    if (t === 'html') { v = sanitize(el.value); const ed = root.querySelector(`[data-rte-ed="${CSS.escape(p)}"]`); if (ed) ed.innerHTML = v; }
    setP(state, p, v);
    if (el.type === 'color') { const s = root.querySelector('#' + el.dataset.sync); if (s) s.value = v; }
    else if (el.previousElementSibling && el.previousElementSibling.type === 'color' && /^#[0-9a-f]{6}$/i.test(v)) el.previousElementSibling.value = v;
    if (t === 'icon') { const pv = el.parentElement.querySelector('[data-icon-pv]'); if (pv) pv.innerHTML = String(icon(v)); }
    const cnt = el.parentElement.querySelector('[data-cnt]'); if (cnt) { cnt.textContent = `${el.value.length}/${cnt.dataset.cnt}`; cnt.classList.toggle('is-over', el.value.length > +cnt.dataset.cnt); }
    const ip = el.closest('[data-img]'); if (ip && el.matches('.in')) { const pv = ip.querySelector('.img-field__pv'); pv.innerHTML = v ? `<img src="${esc(imgSrc(v))}" alt="">` : '<span>Chưa có ảnh</span>'; }
    changed();
  });
  root.addEventListener('blur', (e) => { const el = e.target; if (el.dataset && el.dataset.type === 'money') el.value = el.value ? fmtMoney(String(el.value).replace(/\D/g, '')) : ''; }, true);
  root.addEventListener('keydown', (e) => {
    const el = e.target;
    if (el.dataset.tagIn && (e.key === 'Enter' || e.key === ',')) {
      e.preventDefault(); const v = el.value.trim(); if (!v) return;
      const p = el.dataset.tagIn; const arr = Array.isArray(getP(state, p)) ? getP(state, p) : []; arr.push(v); setP(state, p, arr); rerender(root, fields, state, p); root.querySelector(`[data-tag-in="${CSS.escape(p)}"]`).focus(); changed();
    }
  });
  root.addEventListener('click', async (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const d = b.dataset;
    try {
      if (d.tagDel) { const [p, i] = d.tagDel.split('|'); getP(state, p).splice(+i, 1); rerender(root, fields, state, p); changed(); }
      else if (d.lAdd) { const p = d.lAdd; const arr = getP(state, p) || []; arr.push({}); setP(state, p, arr); rerender(root, fields, state, p); changed(); }
      else if (d.lDel) { const [p, i] = d.lDel.split('|'); if (!(await ask('Xoá mục này?', { ok: 'Xoá', danger: true }))) return; getP(state, p).splice(+i, 1); rerender(root, fields, state, p); changed(); }
      else if (d.lDup) { const [p, i] = d.lDup.split('|'); const a = getP(state, p); a.splice(+i + 1, 0, JSON.parse(JSON.stringify(a[+i]))); rerender(root, fields, state, p); changed(); }
      else if (d.lMove || d.galMove) { const [p, i, dir] = (d.lMove || d.galMove).split('|'); const a = getP(state, p), j = +i + +dir; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; rerender(root, fields, state, p); changed(); }
      else if (d.galDel) { const [p, i] = d.galDel.split('|'); getP(state, p).splice(+i, 1); rerender(root, fields, state, p); changed(); }
      else if (d.upload || d.galUpload) { const p = d.upload || d.galUpload; const u = await uploadFile(folder); if (!u) return; if (d.upload) setP(state, p, u); else { const a = getP(state, p) || []; a.push(u); setP(state, p, a); } rerender(root, fields, state, p); changed(); }
      else if (d.lib || d.galLib) { const p = d.lib || d.galLib; const u = await pickImage(); if (!u) return; if (d.lib) setP(state, p, u); else { const a = getP(state, p) || []; a.push(u); setP(state, p, a); } rerender(root, fields, state, p); changed(); }
      else if (d.galUrl) { const u = await askText('Dán link ảnh', 'https://...'); if (!u || !/^(https:\/\/|assets\/)/.test(u.trim())) return; const a = getP(state, d.galUrl) || []; a.push(u.trim()); setP(state, d.galUrl, a); rerender(root, fields, state, d.galUrl); changed(); }
      else if (d.clear) { setP(state, d.clear, ''); rerender(root, fields, state, d.clear); changed(); }
      else if (d.rte) {
        const box = b.closest('.rte'), ed = box.querySelector('[data-rte-ed]'), src = box.querySelector('textarea');
        if (d.rte === 'src') { const show = src.hidden; src.hidden = !show; ed.hidden = show; if (show) src.value = getP(state, ed.dataset.rteEd) || ''; return; }
        ed.focus();
        const cmd = { b: ['bold'], i: ['italic'], u: ['underline'], h2: ['formatBlock', 'H2'], h3: ['formatBlock', 'H3'], ul: ['insertUnorderedList'], ol: ['insertOrderedList'], clear: ['removeFormat'] }[d.rte];
        if (cmd) document.execCommand(cmd[0], false, cmd[1]);
        if (d.rte === 'link') { const sel = window.getSelection(), rng = sel.rangeCount ? sel.getRangeAt(0).cloneRange() : null; const u = await askText('Liên kết', 'https://...'); ed.focus(); if (rng) { sel.removeAllRanges(); sel.addRange(rng); } if (u && /^(https?:|mailto:|tel:|#|[a-z0-9-]+\.html)/i.test(u)) document.execCommand('createLink', false, u); }
        if (d.rte === 'img') { const u = await pickImage(true); if (u) document.execCommand('insertImage', false, u); }
        ed.dispatchEvent(new Event('input', { bubbles: true }));
      }
    } catch (er) { toast(er.message, true); }
  });
}
export { getP, setP, imgSrc };
