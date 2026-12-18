/**
 * CẤU HÌNH WEBSITE
 * ------------------------------------------------------------------
 * API_URL : URL Web App của Google Apps Script (kết thúc bằng /exec).
 *           Để trống => website chạy ở chế độ DEMO, đọc dữ liệu từ
 *           data/site-data.json và trang quản trị lưu trên trình duyệt.
 */
export const CONFIG = {
  API_URL: '',
  CACHE_MINUTES: 5,          // thời gian cache dữ liệu trên trình duyệt
  REQUEST_TIMEOUT: 8000,     // ms
  COMPARE_MAX: 3,            // số sản phẩm tối đa khi so sánh
};
