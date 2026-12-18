/**
 * Định nghĩa form quản trị cho từng loại dữ liệu.
 * Thêm/bớt trường ở đây là trang quản trị tự hiển thị tương ứng (Sheet tự thêm cột).
 * type: text | textarea | html | number | money | bool | select | color | image | images | tags | lines | list | date | icon | json
 */
import { ICON_NAMES } from '../../assets/js/core/icons.js';

const ICONS = ICON_NAMES.map((v) => ({ v, l: v }));
const base = [
  { k: 'visible', label: 'Hiển thị', type: 'bool', w: 'third' },
  { k: 'order', label: 'Thứ tự', type: 'number', w: 'third' },
];

export const COLLECTIONS = {
  products: {
    label: 'Sản phẩm', icon: 'drop', titleKey: 'name', subKey: 'model', thumbKey: 'thumb', filterKey: 'category',
    meta: (it, fmt) => `${it.rental ? 'Thuê ' + fmt(it.rental) + '/th · ' : ''}Mua ${fmt(it.price)}${it.stock === 'out' ? ' · Hết hàng' : ''}`,
    tabs: [
      { name: 'Cơ bản', fields: [
        { k: 'name', label: 'Tên sản phẩm đầy đủ', type: 'text', req: true },
        { k: 'shortName', label: 'Tên ngắn (hiển thị thẻ)', type: 'text', w: 'half' },
        { k: 'model', label: 'Model', type: 'text', w: 'half' },
        { k: 'id', label: 'Mã / đường dẫn (slug)', type: 'text', w: 'half', help: 'Tự tạo từ tên nếu để trống. Không nên đổi sau khi đã công bố.' },
        { k: 'category', label: 'Danh mục', type: 'select', w: 'half', options: 'categories' },
        { k: 'stock', label: 'Tình trạng', type: 'select', w: 'third', options: [{ v: 'in', l: 'Còn hàng' }, { v: 'out', l: 'Tạm hết hàng' }] },
        ...base,
        { k: 'featured', label: 'Sản phẩm nổi bật', type: 'bool', w: 'third' },
        { k: 'bestRank', label: 'Hạng bán chạy (1–5)', type: 'number', w: 'third', help: 'Dùng cho khối CATEGORY\'S BEST' },
        { k: 'badges', label: 'Nhãn (BEST, NEW, HOT, PREMIUM...)', type: 'tags' },
        { k: 'tags', label: 'Thẻ tính năng (cho bộ tìm sản phẩm)', type: 'tags', help: 'VD: nong-lanh, lam-da, uv, gia-dinh, van-phong, phong-ngu, phong-lon, pm25, mui, gia-tot' },
      ] },
      { name: 'Giá', fields: [
        { k: 'price', label: 'Giá mua (₫)', type: 'money', w: 'half' },
        { k: 'rental', label: 'Giá thuê / tháng (₫)', type: 'money', w: 'half' },
        { k: 'hs1', label: 'Heart Service 1 năm (₫)', type: 'money', w: 'half' },
        { k: 'hs2', label: 'Heart Service 2 năm (₫)', type: 'money', w: 'half' },
        { k: 'colorName', label: 'Tên màu', type: 'text', w: 'half' },
        { k: 'colors', label: 'Các phiên bản màu (liên kết sản phẩm)', type: 'list', fields: [{ k: 'name', label: 'Tên màu', type: 'text', w: 'third' }, { k: 'hex', label: 'Mã màu', type: 'color', w: 'third' }, { k: 'slug', label: 'Sản phẩm', type: 'select', options: 'products', w: 'third' }] },
      ] },
      { name: 'Hình ảnh', fields: [
        { k: 'thumb', label: 'Ảnh đại diện', type: 'image' },
        { k: 'gallery', label: 'Album ảnh (kéo thả thứ tự bằng nút ↑↓)', type: 'images' },
        { k: 'ogImage', label: 'Ảnh chia sẻ mạng xã hội (1200×630)', type: 'image' },
        { k: 'video', label: 'Video YouTube (link)', type: 'text', placeholder: 'https://www.youtube.com/watch?v=...' },
      ] },
      { name: 'Giới thiệu', fields: [
        { k: 'summary', label: 'Mô tả ngắn', type: 'textarea' },
        { k: 'expertComment', label: 'Nhận xét chuyên gia', type: 'textarea' },
        { k: 'hashtags', label: 'Hashtag', type: 'tags' },
        { k: 'icons', label: 'Biểu tượng chức năng', type: 'list', fields: [{ k: 'icon', label: 'Icon', type: 'icon', w: 'half' }, { k: 'label', label: 'Nhãn', type: 'text', w: 'half' }] },
        { k: 'highlights', label: 'Điểm nổi bật (mỗi dòng một ý)', type: 'lines' },
        { k: 'details', label: 'Khối chi tiết sản phẩm (ảnh + chữ xen kẽ)', type: 'list', fields: [{ k: 'title', label: 'Tiêu đề', type: 'text' }, { k: 'desc', label: 'Nội dung', type: 'textarea' }, { k: 'image', label: 'Ảnh', type: 'image' }] },
        { k: 'techs', label: 'Giới thiệu công nghệ', type: 'list', fields: [{ k: 'title', label: 'Tên công nghệ', type: 'text', w: 'half' }, { k: 'icon', label: 'Icon', type: 'icon', w: 'half' }, { k: 'desc', label: 'Mô tả', type: 'textarea' }, { k: 'image', label: 'Ảnh', type: 'image' }] },
      ] },
      { name: 'Thông số & lõi lọc', fields: [
        { k: 'specs', label: 'Thông số kỹ thuật', type: 'list', fields: [{ k: 'label', label: 'Thông số', type: 'text', w: 'half' }, { k: 'value', label: 'Giá trị', type: 'text', w: 'half' }] },
        { k: 'filters', label: 'Lõi / màng lọc', type: 'list', fields: [{ k: 'name', label: 'Tên', type: 'text', w: 'half' }, { k: 'stage', label: 'Cấp', type: 'text', w: 'quarter' }, { k: 'cycle', label: 'Chu kỳ thay', type: 'text', w: 'quarter' }, { k: 'price', label: 'Giá (₫)', type: 'money', w: 'half' }, { k: 'desc', label: 'Mô tả', type: 'text', w: 'half' }] },
        { k: 'faq', label: 'Hỏi đáp riêng của sản phẩm', type: 'list', fields: [{ k: 'q', label: 'Câu hỏi', type: 'text' }, { k: 'a', label: 'Trả lời', type: 'textarea' }] },
      ] },
      { name: 'SEO', fields: [
        { k: 'seoTitle', label: 'Tiêu đề SEO (để trống = tự động)', type: 'text', max: 70 },
        { k: 'seoDescription', label: 'Mô tả SEO (để trống = tự động)', type: 'textarea', max: 160 },
      ] },
    ],
  },
  banners: {
    label: 'Banner trang chủ', icon: 'sparkle', titleKey: 'title', subKey: 'eyebrow', thumbKey: 'image',
    tabs: [{ name: 'Banner', fields: [
      { k: 'eyebrow', label: 'Dòng nhỏ phía trên', type: 'text', w: 'half' }, ...base,
      { k: 'title', label: 'Tiêu đề (xuống dòng bằng Enter)', type: 'textarea' },
      { k: 'desc', label: 'Mô tả', type: 'textarea' },
      { k: 'btnText', label: 'Chữ trên nút', type: 'text', w: 'half' }, { k: 'link', label: 'Liên kết nút', type: 'text', w: 'half', help: 'VD: san-pham/villaem-3-chp-7320l-g.html hoặc #tu-van (mở form tư vấn)' },
      { k: 'image', label: 'Ảnh nền máy tính (1600×640)', type: 'image' }, { k: 'imageMobile', label: 'Ảnh riêng cho điện thoại (tuỳ chọn)', type: 'image' },
      { k: 'bgColor', label: 'Màu nền', type: 'color', w: 'half' }, { k: 'textColor', label: 'Màu chữ', type: 'select', w: 'half', options: [{ v: 'dark', l: 'Chữ tối (nền sáng)' }, { v: 'light', l: 'Chữ trắng (nền tối)' }] },
    ] }],
  },
  categories: {
    label: 'Danh mục', icon: 'filter', titleKey: 'name', subKey: 'eng', thumbKey: 'image',
    tabs: [{ name: 'Danh mục', fields: [
      { k: 'name', label: 'Tên danh mục', type: 'text', w: 'half' }, { k: 'eng', label: 'Tên tiếng Anh (WATER CARE...)', type: 'text', w: 'half' },
      { k: 'id', label: 'Mã (slug)', type: 'text', w: 'half' }, { k: 'icon', label: 'Icon', type: 'icon', w: 'half' }, ...base,
      { k: 'desc', label: 'Mô tả', type: 'textarea' }, { k: 'image', label: 'Ảnh danh mục', type: 'image' },
    ] }],
  },
  news: {
    label: 'Tin tức', icon: 'edit', titleKey: 'title', subKey: 'date', thumbKey: 'image', filterKey: 'category',
    tabs: [{ name: 'Bài viết', fields: [
      { k: 'title', label: 'Tiêu đề', type: 'text' },
      { k: 'id', label: 'Đường dẫn (slug)', type: 'text', w: 'half' }, { k: 'date', label: 'Ngày đăng', type: 'date', w: 'half' },
      { k: 'category', label: 'Chuyên mục', type: 'text', w: 'third' }, { k: 'author', label: 'Tác giả', type: 'text', w: 'third' }, { k: 'visible', label: 'Hiển thị', type: 'bool', w: 'third' },
      { k: 'summary', label: 'Tóm tắt', type: 'textarea' }, { k: 'image', label: 'Ảnh bìa (1200×675)', type: 'image' },
      { k: 'content', label: 'Nội dung', type: 'html' }, { k: 'tags', label: 'Từ khoá', type: 'tags' },
    ] }],
  },
  promotions: {
    label: 'Khuyến mãi', icon: 'gift', titleKey: 'title', subKey: 'endDate', thumbKey: 'image',
    tabs: [{ name: 'Chương trình', fields: [
      { k: 'title', label: 'Tên chương trình', type: 'text' }, { k: 'badge', label: 'Nhãn', type: 'text', w: 'third' }, ...base,
      { k: 'startDate', label: 'Bắt đầu', type: 'date', w: 'half' }, { k: 'endDate', label: 'Kết thúc (hiện đồng hồ đếm ngược)', type: 'date', w: 'half' },
      { k: 'summary', label: 'Tóm tắt', type: 'textarea' }, { k: 'image', label: 'Ảnh (1200×600)', type: 'image' },
      { k: 'content', label: 'Chi tiết', type: 'html' }, { k: 'link', label: 'Liên kết', type: 'text' },
    ] }],
  },
  reviews: {
    label: 'Đánh giá', icon: 'star', titleKey: 'name', subKey: 'content', filterKey: 'visible',
    meta: (it) => `${'★'.repeat(+it.rating || 5)} · ${it.date || ''}${it.visible === false ? ' · CHỜ DUYỆT' : ''}${it.phone ? ' · ' + it.phone : ''}`,
    tabs: [{ name: 'Đánh giá', fields: [
      { k: 'name', label: 'Tên khách hàng', type: 'text', w: 'half' }, { k: 'product', label: 'Sản phẩm', type: 'select', options: 'products', w: 'half' },
      { k: 'rating', label: 'Số sao (1–5)', type: 'number', w: 'third' }, { k: 'date', label: 'Ngày', type: 'date', w: 'third' }, { k: 'order', label: 'Thứ tự', type: 'number', w: 'third' },
      { k: 'visible', label: 'Đã duyệt – hiển thị', type: 'bool', w: 'third' }, { k: 'highlight', label: 'Hiện ở trang chủ', type: 'bool', w: 'third' }, { k: 'sample', label: 'Là đánh giá mẫu', type: 'bool', w: 'third' },
      { k: 'content', label: 'Nội dung', type: 'textarea' }, { k: 'phone', label: 'SĐT (không công khai)', type: 'text', readonly: true },
    ] }],
  },
  faqs: {
    label: 'Câu hỏi thường gặp', icon: 'chat', titleKey: 'q', subKey: 'group',
    tabs: [{ name: 'FAQ', fields: [{ k: 'q', label: 'Câu hỏi', type: 'text' }, { k: 'a', label: 'Trả lời', type: 'textarea' }, { k: 'group', label: 'Nhóm', type: 'text', w: 'third' }, ...base] }],
  },
  showrooms: {
    label: 'Showroom', icon: 'map', titleKey: 'name', subKey: 'address',
    tabs: [{ name: 'Showroom', fields: [{ k: 'name', label: 'Tên', type: 'text' }, { k: 'address', label: 'Địa chỉ', type: 'textarea' }, { k: 'phone', label: 'Điện thoại', type: 'text', w: 'third' }, { k: 'hours', label: 'Giờ mở cửa', type: 'text', w: 'third' }, ...base, { k: 'mapEmbed', label: 'Link nhúng Google Maps (https://www.google.com/maps/embed?...)', type: 'text' }] }],
  },
  pages: {
    label: 'Chính sách & trang', icon: 'shield', titleKey: 'title', subKey: 'id',
    tabs: [{ name: 'Trang', fields: [{ k: 'title', label: 'Tiêu đề', type: 'text' }, { k: 'id', label: 'Mã (dùng cho liên kết #...)', type: 'text', w: 'third' }, ...base, { k: 'content', label: 'Nội dung', type: 'html' }] }],
  },
};

/* Khối trang chủ: trường chung + trường riêng theo loại */
const SEC_BASE = [
  { k: 'eyebrow', label: 'Dòng nhỏ (eyebrow)', type: 'text', w: 'half' }, { k: 'visible', label: 'Hiển thị', type: 'bool', w: 'quarter' }, { k: 'order', label: 'Thứ tự', type: 'number', w: 'quarter' },
  { k: 'title', label: 'Tiêu đề khối', type: 'text' }, { k: 'subtitle', label: 'Mô tả khối', type: 'textarea' },
  { k: 'bgColor', label: 'Màu nền', type: 'color', w: 'third' }, { k: 'textColor', label: 'Màu chữ', type: 'select', w: 'third', options: [{ v: '', l: 'Mặc định' }, { v: 'light', l: 'Chữ trắng' }] }, { k: 'bgImage', label: 'Ảnh nền khối', type: 'image', w: 'third' },
];
export const SECTION_FIELDS = {
  hero: [{ k: 'visible', label: 'Hiển thị', type: 'bool', w: 'half' }, { k: 'order', label: 'Thứ tự', type: 'number', w: 'half' }, { k: '_note', type: 'note', label: 'Nội dung slider quản lý tại mục "Banner trang chủ".' }],
  categories: [...SEC_BASE, { k: 'items', label: 'Lối tắt danh mục', type: 'list', fields: [{ k: 'icon', label: 'Icon', type: 'icon', w: 'quarter' }, { k: 'label', label: 'Nhãn', type: 'text', w: 'quarter' }, { k: 'sub', label: 'Phụ đề', type: 'text', w: 'quarter' }, { k: 'link', label: 'Liên kết', type: 'text', w: 'quarter' }] }],
  best: [...SEC_BASE, { k: '_note', type: 'note', label: 'Sản phẩm hiển thị theo "Hạng bán chạy" trong từng sản phẩm.' }],
  special: [...SEC_BASE, { k: 'productId', label: 'Sản phẩm nổi bật', type: 'select', options: 'products' }, { k: 'points', label: 'Điểm nhấn (mỗi dòng một ý)', type: 'lines' }],
  finder: [...SEC_BASE, { k: 'needs', label: 'Tuỳ chọn "nhu cầu" theo danh mục (JSON)', type: 'json' }, { k: 'spaces', label: 'Tuỳ chọn "không gian" theo danh mục (JSON)', type: 'json' }],
  benefits: [...SEC_BASE, { k: 'items', label: 'Thẻ đặc quyền', type: 'list', fields: [{ k: 'num', label: 'Số', type: 'text', w: 'quarter' }, { k: 'title', label: 'Tiêu đề', type: 'text', w: 'quarter' }, { k: 'image', label: 'Ảnh', type: 'image', w: 'half' }, { k: 'desc', label: 'Mô tả', type: 'textarea' }] }],
  tech: [...SEC_BASE, { k: 'items', label: 'Thẻ công nghệ', type: 'list', fields: [{ k: 'title', label: 'Tên', type: 'text', w: 'half' }, { k: 'icon', label: 'Icon', type: 'icon', w: 'half' }, { k: 'desc', label: 'Mô tả', type: 'textarea' }, { k: 'image', label: 'Ảnh', type: 'image' }] }],
  stats: [...SEC_BASE, { k: 'items', label: 'Con số', type: 'list', fields: [{ k: 'value', label: 'Giá trị', type: 'number', w: 'quarter' }, { k: 'suffix', label: 'Hậu tố (+, %)', type: 'text', w: 'quarter' }, { k: 'label', label: 'Nhãn', type: 'text', w: 'half' }] }],
  reviews: SEC_BASE, promos: SEC_BASE, news: SEC_BASE, faq: SEC_BASE, consult: SEC_BASE,
};
export const SECTION_LABEL = { hero: 'Slider banner', categories: 'Lối tắt danh mục', best: 'Bán chạy theo danh mục', special: 'Sản phẩm đặc biệt', finder: 'Bộ tìm sản phẩm', benefits: 'Đặc quyền', tech: 'Công nghệ', stats: 'Con số ấn tượng', reviews: 'Đánh giá nổi bật', promos: 'Ưu đãi tháng', news: 'Tin tức', faq: 'Câu hỏi thường gặp', consult: 'Form tư vấn' };

export const SETTINGS_TABS = [
  { name: 'Thông tin chung', fields: [
    { k: 'siteName', label: 'Tên website', type: 'text', w: 'half' }, { k: 'siteTagline', label: 'Khẩu hiệu', type: 'text', w: 'half' },
    { k: 'logo', label: 'Logo (để trống = logo chữ)', type: 'image', w: 'half' }, { k: 'logoWhite', label: 'Logo nền tối (footer)', type: 'image', w: 'half' },
    { k: 'logoText', label: 'Logo chữ – dòng chính', type: 'text', w: 'third' }, { k: 'logoSub', label: 'Logo chữ – dòng phụ', type: 'text', w: 'third' }, { k: 'favicon', label: 'Favicon', type: 'image', w: 'third' },
  ] },
  { name: 'Liên hệ', fields: [
    { k: 'hotline', label: 'Hotline', type: 'text', w: 'third' }, { k: 'hotlineLabel', label: 'Nhãn hotline', type: 'text', w: 'third' }, { k: 'workingHours', label: 'Giờ làm việc', type: 'text', w: 'third' },
    { k: 'email', label: 'Email', type: 'text', w: 'half' }, { k: 'notifyEmail', label: 'Email nhận thông báo khách đăng ký (không công khai)', type: 'text', w: 'half' },
    { k: 'zalo', label: 'Link Zalo', type: 'text', w: 'half' }, { k: 'messenger', label: 'Link Messenger', type: 'text', w: 'half' },
    { k: 'facebook', label: 'Facebook', type: 'text', w: 'half' }, { k: 'youtube', label: 'YouTube', type: 'text', w: 'half' },
    { k: 'instagram', label: 'Instagram', type: 'text', w: 'half' }, { k: 'tiktok', label: 'TikTok', type: 'text', w: 'half' }, { k: 'shopee', label: 'Shopee', type: 'text' },
  ] },
  { name: 'Doanh nghiệp & footer', fields: [
    { k: 'companyName', label: 'Tên công ty / đại lý', type: 'text', w: 'half' }, { k: 'representative', label: 'Người đại diện', type: 'text', w: 'quarter' }, { k: 'taxCode', label: 'Mã số thuế', type: 'text', w: 'quarter' },
    { k: 'address', label: 'Địa chỉ', type: 'text' }, { k: 'footerNote', label: 'Ghi chú cuối trang', type: 'textarea' }, { k: 'copyright', label: 'Bản quyền', type: 'text' },
    { k: 'rentalNote', label: 'Ghi chú giá thuê (trang sản phẩm)', type: 'text' },
  ] },
  { name: 'Giao diện', fields: [
    { k: 'primaryColor', label: 'Màu chủ đạo', type: 'color', w: 'quarter' }, { k: 'primaryDark', label: 'Màu chủ đạo đậm', type: 'color', w: 'quarter' }, { k: 'accentColor', label: 'Màu nhấn', type: 'color', w: 'quarter' }, { k: 'ctaColor', label: 'Màu nút kêu gọi', type: 'color', w: 'quarter' },
    { k: 'textColor', label: 'Màu chữ', type: 'color', w: 'quarter' }, { k: 'bgColor', label: 'Màu nền trang', type: 'color', w: 'quarter' }, { k: 'softBg', label: 'Màu nền khối xám', type: 'color', w: 'quarter' }, { k: 'radius', label: 'Bo góc (px)', type: 'number', w: 'quarter' },
    { k: 'fontFamily', label: 'Phông chữ', type: 'select', w: 'half', options: ['Be Vietnam Pro', 'Inter', 'Roboto', 'Noto Sans', 'Nunito Sans', 'Montserrat'].map((v) => ({ v, l: v })) },
  ] },
  { name: 'Thông báo & Popup', fields: [
    { k: 'noticeVisible', label: 'Hiện thanh thông báo đầu trang', type: 'bool', w: 'third' }, { k: 'noticeBg', label: 'Màu nền thanh', type: 'color', w: 'third' }, { k: 'noticeLink', label: 'Liên kết', type: 'text', w: 'third' },
    { k: 'noticeText', label: 'Nội dung thông báo', type: 'text' },
    { k: 'popupVisible', label: 'Hiện popup trang chủ (1 lần/ngày)', type: 'bool', w: 'half' }, { k: 'popupLink', label: 'Liên kết popup', type: 'text', w: 'half' },
    { k: 'popupTitle', label: 'Tiêu đề popup', type: 'text' }, { k: 'popupContent', label: 'Nội dung popup', type: 'textarea' }, { k: 'popupImage', label: 'Ảnh popup', type: 'image' },
  ] },
  { name: 'Tư vấn & tiện ích', fields: [
    { k: 'consultantName', label: 'Tên chuyên viên', type: 'text', w: 'third' }, { k: 'consultantTitle', label: 'Chức danh', type: 'text', w: 'third' }, { k: 'consultantPhoto', label: 'Ảnh chuyên viên', type: 'image', w: 'third' },
    { k: 'searchRecommended', label: 'Từ khoá chuyên gia gợi ý', type: 'tags' }, { k: 'searchPopular', label: 'Từ khoá tìm kiếm phổ biến', type: 'tags' },
    { k: 'floatCall', label: 'Nút gọi nổi', type: 'bool', w: 'quarter' }, { k: 'floatZalo', label: 'Nút Zalo', type: 'bool', w: 'quarter' }, { k: 'floatMessenger', label: 'Nút Messenger', type: 'bool', w: 'quarter' }, { k: 'floatConsult', label: 'Nút tư vấn', type: 'bool', w: 'quarter' },
    { k: 'showRecentLeads', label: 'Hiện "khách vừa đăng ký" (ẩn danh, dữ liệu thật)', type: 'bool' },
  ] },
  { name: 'SEO & Analytics', fields: [
    { k: 'siteUrl', label: 'Tên miền website (https://...)', type: 'text', help: 'Dùng cho canonical, sitemap, chia sẻ mạng xã hội' },
    { k: 'seoTitle', label: 'Tiêu đề trang chủ', type: 'text', max: 70 }, { k: 'seoDescription', label: 'Mô tả trang chủ', type: 'textarea', max: 160 },
    { k: 'seoKeywords', label: 'Từ khoá', type: 'text' }, { k: 'ogImage', label: 'Ảnh chia sẻ mặc định', type: 'image' }, { k: 'gaId', label: 'Google Analytics 4 (G-XXXX)', type: 'text', w: 'half' },
  ] },
];
export { ICONS };
