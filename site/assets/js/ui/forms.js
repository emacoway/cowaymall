/** Form đăng ký tư vấn & form đánh giá: kiểm tra dữ liệu, chống spam, gửi về Google Sheet */
import { $, $$, on, toast, openModal, closeModal, track } from './common.js';
import { t } from '../core/i18n.js';
import { ctx, findProduct } from '../core/ctx.js';
import { hasApi, apiPost, LS } from '../core/api.js';

const PHONE = /^(0|\+?84)(3|5|7|8|9)\d{8}$/;
const clean = (s, n) => String(s || '').replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const born = new WeakMap();

function setMsg(f, msg, ok) { const m = $('.form-msg', f); if (m) { m.textContent = msg; m.className = 'form-msg ' + (ok ? 'is-ok' : 'is-err'); } }

async function submitLead(f) {
  const fd = new FormData(f);
  const name = clean(fd.get('name'), 60), phone = String(fd.get('phone') || '').replace(/[\s.\-()]/g, '');
  $$('.input', f).forEach((i) => i.classList.remove('is-err'));
  if (name.length < 2) { $('[name=name]', f).classList.add('is-err'); return setMsg(f, t('Vui lòng nhập họ tên.')); }
  if (!PHONE.test(phone)) { $('[name=phone]', f).classList.add('is-err'); return setMsg(f, t('Số điện thoại chưa đúng định dạng.')); }
  if (!fd.get('agree')) return setMsg(f, t('Vui lòng đồng ý điều khoản thu thập thông tin.'));
  const last = +(sessionStorage.getItem('cw_lead_ts') || 0);
  if (Date.now() - last < 30000) return setMsg(f, t('Bạn vừa gửi yêu cầu, vui lòng đợi giây lát.'));
  const payload = {
    action: 'lead', name, phone, note: clean(fd.get('note'), 500), interest: fd.getAll('interest').map((x) => clean(x, 40)).join(', '),
    product: clean(fd.get('product'), 80), mode: clean(fd.get('mode'), 20), page: location.pathname.slice(-120), lang: ctx.lang,
    website: fd.get('website') || '', elapsed: Date.now() - (born.get(f) || Date.now()),
  };
  if (payload.website || payload.elapsed < 1500) return setMsg(f, t('Đã gửi thành công!'), true); // bot: giả vờ thành công
  const btn = $('[type=submit]', f); btn.disabled = true;
  try {
    if (hasApi()) await apiPost(payload);
    else { const l = LS.get('cw_demo_leads') || []; l.unshift({ ...payload, id: 'L' + Date.now(), created: new Date().toISOString(), status: 'new' }); LS.set('cw_demo_leads', l.slice(0, 200)); }
    sessionStorage.setItem('cw_lead_ts', Date.now());
    setMsg(f, t('Cảm ơn bạn! Chuyên viên sẽ liên hệ trong thời gian sớm nhất.'), true);
    toast(t('Đăng ký thành công!'));
    track('generate_lead', { product: payload.product, mode: payload.mode });
    f.reset();
    const m = f.closest('.modal'); if (m) setTimeout(() => closeModal(m), 1800);
  } catch (e) {
    setMsg(f, e.code === 'RATE' ? t('Bạn gửi quá nhiều yêu cầu, vui lòng thử lại sau.') : t('Gửi chưa thành công, vui lòng gọi hotline.'));
  } finally { btn.disabled = false; }
}

async function submitReview(f) {
  const fd = new FormData(f);
  const name = clean(fd.get('name'), 60), content = clean(fd.get('content'), 1000);
  if (name.length < 2) return setMsg(f, t('Vui lòng nhập họ tên.'));
  if (content.length < 10) return setMsg(f, t('Nội dung tối thiểu 10 ký tự.'));
  if (!fd.get('agree')) return setMsg(f, t('Vui lòng đồng ý điều khoản.'));
  const phone = String(fd.get('phone') || '').replace(/[\s.\-()]/g, '');
  if (phone && !PHONE.test(phone)) return setMsg(f, t('Số điện thoại chưa đúng định dạng.'));
  const payload = { action: 'review', name, phone, content, product: clean(fd.get('product'), 80), rating: Math.min(5, Math.max(1, +fd.get('rating') || 5)), website: fd.get('website') || '', elapsed: Date.now() - (born.get(f) || Date.now()) };
  if (payload.website || payload.elapsed < 2000) return setMsg(f, t('Đã gửi thành công!'), true);
  const btn = $('[type=submit]', f); btn.disabled = true;
  try {
    if (hasApi()) await apiPost(payload);
    else { const l = LS.get('cw_demo_reviews') || []; l.unshift({ ...payload, id: 'R' + Date.now(), date: new Date().toISOString().slice(0, 10), visible: false }); LS.set('cw_demo_reviews', l.slice(0, 100)); }
    setMsg(f, t('Cảm ơn bạn! Đánh giá sẽ hiển thị sau khi được duyệt.'), true); f.reset();
  } catch { setMsg(f, t('Gửi chưa thành công, vui lòng thử lại.')); } finally { btn.disabled = false; }
}

export function mountForms(root = document) {
  $$('form[data-form]', root).forEach((f) => {
    if (f.dataset.bound) return; f.dataset.bound = '1'; born.set(f, Date.now());
    on(f, 'submit', (e) => { e.preventDefault(); (f.dataset.form === 'review' ? submitReview : submitLead)(f); });
  });
  if (document.body.dataset.consultBound) return;
  document.body.dataset.consultBound = '1';
  on(document, 'click', (e) => {
    const b = e.target.closest('[data-consult]'); if (!b) return;
    e.preventDefault();
    closeModal();
    const m = openModal('consult'); if (!m) return;
    const p = findProduct(b.dataset.consult), f = $('form', m); born.set(f, Date.now());
    $('[name=product]', f).value = p ? p.id : '';
    $('[name=mode]', f).value = b.dataset.consultMode ? b.dataset.consultMode + (b.dataset.pkg && +b.dataset.pkg ? ` +HS${b.dataset.pkg}` : '') : '';
    const lab = $('[data-consult-product]', m);
    lab.textContent = p ? `${t(p.shortName)} · ${p.model}${b.dataset.consultMode === 'rent' ? ' · ' + t('Thuê theo tháng') : b.dataset.consultMode === 'buy' ? ' · ' + t('Mua đứt') : ''}` : t('Chuyên viên sẽ gọi lại trong giờ làm việc.');
    track('open_consult', { product: p?.id || '' });
  });
}
