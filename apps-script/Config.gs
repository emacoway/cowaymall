/**
 * ============================================================
 *  COWAY MALL – BACKEND GOOGLE APPS SCRIPT
 *  Cấu hình chung
 * ============================================================
 * Các khóa bí mật KHÔNG ghi trong mã nguồn mà lưu ở
 *   Project Settings › Script Properties:
 *     GEMINI_API_KEY   : khóa API Gemini (Google AI Studio)
 *     GEMINI_MODEL     : (tuỳ chọn) mặc định gemini-3.5-flash-lite
 *     DRIVE_FOLDER_ID  : tự tạo khi chạy setup()
 *     SPREADSHEET_ID   : (tuỳ chọn) nếu script KHÔNG gắn trực tiếp vào Google Sheet
 */
var CFG = {
  COLLECTIONS: ['sections', 'banners', 'categories', 'products', 'news', 'promotions', 'reviews', 'faqs', 'showrooms', 'pages'],
  SHEET: { settings: 'Settings', leads: 'Leads', users: 'Users', i18n: 'I18N', log: 'Log' },
  SESSION_SECONDS: 6 * 3600,        // phiên đăng nhập 6 giờ (tối đa của CacheService)
  MAX_LOGIN_FAIL: 5,                // sai 5 lần -> khóa
  LOCK_SECONDS: 15 * 60,            // khóa 15 phút
  HASH_ROUNDS: 1000,
  LEADS_PER_HOUR: 80,               // giới hạn toàn hệ thống (chống spam)
  LEADS_PER_PHONE_DAY: 3,
  LEAD_RETENTION_DAYS: 90,          // khớp cam kết lưu trữ 90 ngày trên form
  TRANSLATE_PUBLIC_PER_HOUR: 40,    // số lượt dịch tự động từ khách truy cập / giờ
  UPLOAD_MAX_BYTES: 8 * 1024 * 1024,
  UPLOAD_MIME: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
  DRIVE_FOLDER_NAME: 'CowayMall_Uploads',
  DEFAULT_MODEL: 'gemini-3.5-flash-lite',
  PUBLIC_CACHE_SECONDS: 600,
  // Khóa không được dịch (mã, link, ảnh, số...)
  NO_TRANSLATE_KEYS: /^(id|slug|model|link|url|href|image|imageMobile|img|icon|thumb|gallery|ogImage|bg\w*|color|hex|textColor|video|map\w*|date|startDate|endDate|order|visible|price|rental|hs1|hs2|rating|bestRank|featured|stock|category|product|productId|tag|tags|type|value|suffix|num|sample|highlight|phone|email|zalo|messenger|facebook|youtube|instagram|tiktok|shopee|logo\w*|favicon|siteUrl|gaId|_\w*|primary\w*|accent\w*|cta\w*|softBg|radius|fontFamily|hotline|taxCode|consultantPhoto|popupImage|notifyEmail|float\w*|show\w*|noticeVisible|popupVisible|noticeBg|noticeLink|popupLink|author)$/,
  PRIVATE_SETTINGS: ['notifyEmail'],
};

function props_() { return PropertiesService.getScriptProperties(); }
function ss_() {
  var id = props_().getProperty('SPREADSHEET_ID');
  return id ? SpreadsheetApp.openById(id) : SpreadsheetApp.getActiveSpreadsheet();
}
function sheet_(name, headers) {
  var ss = ss_();
  var sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    if (headers && headers.length) { sh.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold').setBackground('#e8f1fb'); sh.setFrozenRows(1); }
  }
  return sh;
}
