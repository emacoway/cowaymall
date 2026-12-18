# Coway Mall Việt Nam — Website bán hàng + Trang quản trị + Google Sheets/Apps Script

Website giới thiệu & bán/cho thuê máy lọc nước, máy lọc không khí Coway, cấu trúc lấy cảm hứng từ `top.cowaymall.co.kr`, dữ liệu 15 sản phẩm lấy từ `cowayvina.com.vn` (giá cập nhật 12/2026). Có bản **tiếng Việt** và **tiếng Hàn** (dịch tự động bằng **Gemini API**), chuẩn **SEO + GEO**, bảo mật nhiều lớp, tối ưu PC & Mobile, và **trang quản trị** chỉnh được gần như toàn bộ website.

---

## 1. Cấu trúc thư mục

```
coway-vn-mall/
├─ site/                          ← THƯ MỤC ĐƯA LÊN HOSTING
│  ├─ index.html, san-pham.html, tin-tuc.html, khuyen-mai.html, danh-gia.html,
│  │  lien-he.html, chinh-sach.html, so-sanh.html, 404.html   (sinh tự động bởi build)
│  ├─ san-pham/*.html   danh-muc/*.html   tin-tuc/*.html      (mỗi sản phẩm/bài viết 1 trang SEO)
│  ├─ ko/**                       ← bản tiếng Hàn (cùng cấu trúc)
│  ├─ admin/                      ← TRANG QUẢN TRỊ (index.html, js/, css/)
│  ├─ assets/
│  │  ├─ css/modules/*.css        ← CSS chia module (01-base … 06-pages) → gộp thành app.css
│  │  ├─ js/config.js             ← ★ dán URL Apps Script vào đây
│  │  ├─ js/core/                 ← html an toàn, i18n, icon, kết nối API, ngữ cảnh
│  │  ├─ js/render/               ← render giao diện (dùng chung trình duyệt + build SEO)
│  │  ├─ js/ui/                   ← hiệu ứng & tương tác (slider, gallery, form, so sánh…)
│  │  └─ img/                     ← ảnh minh hoạ SVG (sản phẩm, banner, công nghệ, tin tức…)
│  ├─ data/site-data.json         ← dữ liệu mặc định / bản chụp để build
│  ├─ data/i18n-ko.json           ← từ điển tiếng Hàn đã dịch sẵn
│  ├─ sitemap.xml, robots.txt, llms.txt, llms-full.txt, manifest.webmanifest
│  └─ _headers (Netlify/Cloudflare), .htaccess (cPanel/Apache) ← header bảo mật
├─ apps-script/                   ← BACKEND: dán vào Google Apps Script
│  ├─ Config.gs  Code.gs  Data.gs  Auth.gs  Drive.gs  Translate.gs  Leads.gs  Setup.gs
│  └─ appsscript.json
├─ tools/
│  ├─ build.mjs                   ← build trang tĩnh SEO (VI + KO), sitemap, llms.txt
│  └─ gen-images.py               ← sinh lại bộ ảnh minh hoạ
└─ .github/workflows/build-deploy.yml  ← tự build & xuất bản GitHub Pages mỗi 6 giờ
```

## 2. Chạy thử ngay (chế độ DEMO, chưa cần Google)

```bash
cd site
python3 -m http.server 8080        # hoặc: npx serve .
```
- Website: <http://localhost:8080>
- Quản trị: <http://localhost:8080/admin/> — đăng nhập demo **admin / admin123**

Ở chế độ demo, mọi chỉnh sửa trong trang quản trị lưu trên trình duyệt (localStorage) và website **cùng trình duyệt** hiển thị ngay để bạn xem thử. Tài khoản demo tự vô hiệu khi bạn kết nối Apps Script.

## 3. Kết nối Google Sheet + Apps Script (lưu dữ liệu thật)

1. Tạo **Google Sheet** mới (ví dụ “Coway Mall – Dữ liệu”).
2. Menu **Tiện ích mở rộng › Apps Script**. Xoá mã mặc định, tạo các tệp `Config.gs, Code.gs, Data.gs, Auth.gs, Drive.gs, Translate.gs, Leads.gs, Setup.gs` và dán nội dung tương ứng từ thư mục `apps-script/`.
   Bật **Project Settings › Show "appsscript.json"** rồi dán nội dung `appsscript.json`.
3. Chọn hàm **`setup`** › **Run** › cấp quyền. Cửa sổ thông báo (hoặc *Nhật ký thực thi*) hiện **mật khẩu admin tạm thời** — hãy lưu lại.
   `setup` tạo các tab: `Settings, sections, banners, categories, products, news, promotions, reviews, faqs, showrooms, pages, Leads, I18N, Users, Log`, thư mục ảnh `CowayMall_Uploads` trên Drive và lịch xoá dữ liệu cá nhân quá 90 ngày.
4. **Project Settings › Script Properties › Add**: `GEMINI_API_KEY` = khoá lấy tại Google AI Studio. (Tuỳ chọn `GEMINI_MODEL`, mặc định `gemini-3.5-flash-lite`.)
5. **Deploy › New deployment › Web app** — *Execute as*: **Me**, *Who has access*: **Anyone** › Deploy › copy URL kết thúc bằng `/exec`.
6. Mở `site/assets/js/config.js`, dán URL vào `API_URL`.
7. Vào `/admin/`, đăng nhập `admin` + mật khẩu tạm › **Đổi mật khẩu** (góc phải) › **Dữ liệu & sao lưu › Nhập dữ liệu mẫu** để đưa 15 sản phẩm, banner, tin tức… lên Sheet.
8. **Cài đặt chung › SEO**: nhập tên miền thật vào *siteUrl*.

> Khi sửa mã Apps Script, nhớ **Deploy › Manage deployments › Edit › New version** để cập nhật.

## 4. Đưa website lên mạng

| Hosting | Cách làm |
|---|---|
| **Netlify / Cloudflare Pages** (khuyên dùng, miễn phí, HTTPS) | Kéo thả thư mục `site/` hoặc nối GitHub, *build command*: `node tools/build.mjs`, *publish dir*: `site`. Tệp `_headers` tự áp dụng header bảo mật. |
| **GitHub Pages** | Đẩy toàn bộ dự án lên GitHub, tạo Secret `API_URL`, bật Pages (Source: GitHub Actions). Workflow tự build mỗi 6 giờ. |
| **cPanel / hosting Việt Nam** | Upload nội dung thư mục `site/` vào `public_html`. Tệp `.htaccess` đã có HTTPS, header bảo mật, nén gzip. |

**Cập nhật bản SEO tĩnh** (sau khi thêm sản phẩm / bài viết mới):
```bash
API_URL="https://script.google.com/macros/s/XXX/exec" node tools/build.mjs
```
Lệnh này kéo dữ liệu mới nhất từ Sheet, sinh lại toàn bộ trang VI/KO, `sitemap.xml`, `llms.txt`. Nội dung thay đổi trong Admin vẫn **hiển thị ngay** cho khách (trình duyệt tự tải dữ liệu mới và render lại); build chỉ để Google/AI đọc được bản mới nhất. Sản phẩm mới chưa build vẫn xem được qua `product.html?p=<mã>`.

## 5. Trang quản trị làm được gì

| Mục | Chức năng |
|---|---|
| Trang chủ (các khối) | Bật/tắt, sắp xếp 13 khối; sửa tiêu đề, mô tả, **màu nền, ảnh nền, màu chữ** từng khối; sửa thẻ danh mục, đặc quyền, công nghệ, con số, sản phẩm đặc biệt, bộ tìm sản phẩm |
| Banner | Thêm/ẩn/sắp xếp slide, ảnh PC + ảnh mobile riêng, màu nền, nút & liên kết |
| Sản phẩm | Thêm/sửa/nhân bản/ẩn/xoá; giá mua, giá thuê, Heart Service; màu sắc liên kết; **album ảnh**; biểu tượng chức năng; điểm nổi bật; **khối chi tiết**, **công nghệ**, **thông số**, **lõi lọc**, hỏi đáp; video YouTube; SEO riêng |
| Danh mục, Tin tức, Khuyến mãi, FAQ, Showroom, Chính sách | CRUD đầy đủ, trình soạn thảo HTML an toàn, đếm ngược khuyến mãi |
| Đánh giá | Duyệt đánh giá khách gửi, chọn hiển thị trang chủ |
| Khách đăng ký | Danh sách lead, trạng thái (Mới/Đang tư vấn/Đã chốt/Huỷ), ghi chú nội bộ, xuất CSV; email báo khi có khách mới (*Cài đặt › Liên hệ › notifyEmail*) |
| Cài đặt chung | Logo (ảnh hoặc chữ), favicon, hotline, Zalo, mạng xã hội, thông tin doanh nghiệp, **màu chủ đạo/nhấn/nút/nền**, phông chữ, bo góc, thanh thông báo, popup, từ khoá tìm kiếm, nút nổi, SEO, Google Analytics |
| Bản dịch tiếng Hàn | Dịch tự động phần còn thiếu bằng Gemini, sửa tay từng câu |
| Thư viện ảnh | Tải ảnh (tự nén ≤1920px, WebP) lên Google Drive, copy link, xoá; mọi ô ảnh đều có **Tải lên / Thư viện / Dán link** |
| Người dùng | Vai trò **admin** (toàn quyền) / **editor** (nội dung), khoá/mở tài khoản |
| Dữ liệu & sao lưu | Xuất/nhập JSON, nhập dữ liệu mẫu, làm mới cache |

Bạn cũng có thể sửa trực tiếp trên Google Sheet (mỗi tab một loại dữ liệu; ô dạng `[...]`/`{...}` là JSON). Website tự làm mới cache khi Sheet được chỉnh.

## 6. Tiếng Hàn tự động (Gemini)

- Nút **VI | KO** trên header chuyển sang `/ko/...` (URL riêng, có `hreflang` cho SEO).
- Chuỗi giao diện cố định đã dịch sẵn; nội dung (sản phẩm, tin tức…) lấy từ **bộ nhớ dịch** (tab `I18N`).
- Khi khách mở bản KO mà còn câu chưa dịch, Apps Script gọi Gemini dịch và lưu lại (giới hạn 40 lượt/giờ, **chỉ dịch câu có trên website** nên không bị lợi dụng). Khoá API chỉ nằm ở Script Properties, không bao giờ lộ ra trình duyệt.
- Quản trị: *Bản dịch tiếng Hàn › Dịch tự động phần còn thiếu* hoặc menu **Coway Admin** trên Google Sheet.

## 7. SEO & GEO (tối ưu cho Google và các công cụ AI)

- HTML **dựng sẵn** cho mọi trang (không phụ thuộc JavaScript), `title`/`description` riêng, `canonical`, `hreflang vi/ko/x-default`, Open Graph + ảnh chia sẻ 1200×630 cho từng sản phẩm.
- **Schema.org JSON-LD**: Organization, WebSite + SearchAction, Product (Offer mua + Offer thuê theo tháng, thông số `additionalProperty`, AggregateRating khi có đánh giá thật), BreadcrumbList, FAQPage, Article, CollectionPage/ItemList, LocalBusiness cho showroom.
- **GEO**: `llms.txt` + `llms-full.txt` (tóm tắt & toàn văn thông số cho AI), khối *Thông tin nhanh* dạng `<dl>`, bảng thông số `<table>` chuẩn, FAQ trên mỗi trang sản phẩm, `robots.txt` cho phép GPTBot/ClaudeBot/PerplexityBot.
- `sitemap.xml` có ảnh và bản KO; URL thân thiện (`/san-pham/villaem-3-chp-7320l-g.html`).
- Hiệu năng: CSS 1 tệp, JS module + `modulepreload`, ảnh SVG nhẹ + `loading="lazy"`, ảnh đầu trang `fetchpriority="high"`, font `display=swap`.

## 8. Bảo mật

- **CSP** chặt (không cho script nội tuyến, chỉ nguồn tin cậy), `X-Frame-Options`, `HSTS`, `nosniff`, `Permissions-Policy`, trang admin `noindex`, `no-store`.
- Mọi dữ liệu render đều **escape tự động** (template `html\`\``); nội dung HTML soạn thảo lọc bằng danh sách trắng ở cả trình duyệt và máy chủ; chặn `javascript:` trong link.
- Đăng nhập: mật khẩu băm SHA-256 + salt riêng × 1000 vòng, so sánh thời gian hằng, **khoá 15 phút sau 5 lần sai**, phiên token ngẫu nhiên 256-bit hết hạn 6 giờ, phân quyền admin/editor, nhật ký thao tác.
- Form khách: honeypot + đo thời gian điền chống bot, giới hạn 3 lần/SĐT/ngày và 80 lead/giờ, kiểm tra định dạng SĐT Việt Nam, chống **formula injection** khi ghi vào Sheet & khi xuất CSV.
- Upload: chỉ JPG/PNG/WEBP/GIF, kiểm tra *magic bytes*, ≤ 8MB, tên tệp được làm sạch; chỉ xoá được ảnh trong thư mục của website.
- Dữ liệu cá nhân **tự xoá sau 90 ngày** (khớp cam kết trên form), SĐT người đánh giá không công khai.
- Khuyến nghị: bật xác minh 2 bước cho tài khoản Google sở hữu Sheet; không chia sẻ Sheet công khai; đổi mật khẩu admin định kỳ.

## 9. Thiết kế theo tâm lý tiêu dùng

| Nguyên lý | Áp dụng trên website |
|---|---|
| **Neo giá & chia nhỏ chi phí** | Giá thuê/tháng nổi bật hơn giá mua, kèm “≈ …₫/ngày” |
| **Bằng chứng xã hội** | Xếp hạng bán chạy 1–5, đánh giá khách hàng, “khách vừa đăng ký” (ẩn danh, **chỉ dùng dữ liệu thật**) |
| **Giảm tải lựa chọn** | Bộ tìm sản phẩm dạng câu (“Tôi đang tìm … có … dành cho …”), so sánh tối đa 3 máy, bộ lọc theo nhu cầu |
| **Uy tín / chuyên gia** | Nhận xét chuyên gia, chứng nhận NSF/WQA, giới thiệu công nghệ, Heart Service/Cody |
| **Khan hiếm có thật** | Đồng hồ đếm ngược theo ngày kết thúc khuyến mãi do bạn nhập |
| **Có đi có lại** | Tư vấn 1:1 miễn phí, đặc quyền khi mua qua website |
| **Giảm ma sát** | Form 2 trường bắt buộc, nút gọi/Zalo/tư vấn luôn hiện, thanh mua dính trên trang sản phẩm, popup tư vấn ghi sẵn sản phẩm & hình thức (thuê/mua) |

Không dùng thông báo mua hàng giả hay con số bịa: các số liệu trong khối “Vì sao nên chọn Coway”, khuyến mãi và đánh giá đều sửa được trong Admin — **4 đánh giá đang có là đánh giá mẫu (có nhãn “Đánh giá mẫu”) — hãy xoá và thay bằng đánh giá thật**; các chương trình khuyến mãi cũng là nội dung mẫu cần cập nhật theo chương trình thực tế.

## 10. Hình ảnh, logo & thương hiệu

- Toàn bộ ảnh hiện tại là **ảnh minh hoạ vẽ bằng SVG** (không phải ảnh chụp sản phẩm thật). Để bán hàng, hãy thay bằng ảnh chính hãng do Coway Vina cung cấp: Admin › Sản phẩm › Hình ảnh › *Tải lên*.
- Logo mặc định là logo chữ + biểu tượng giọt nước tự thiết kế; tải logo chính thức tại *Cài đặt chung › Thông tin chung*. Hãy dùng thương hiệu Coway theo quy định của Coway Vina dành cho đại lý.
- Kích thước khuyến nghị: sản phẩm 1000×1000, banner 1600×640 (mobile 800×1000), tin tức 1200×675, khuyến mãi 1200×600, ảnh chia sẻ 1200×630.
- Sinh lại ảnh minh hoạ: `python3 tools/gen-images.py` (ảnh `og/*.svg` cần chuyển sang JPG).

## 11. Giá & thông tin sản phẩm

Giá mua, giá thuê, Heart Service, thông số và chu kỳ lõi lọc lấy từ cowayvina.com.vn (12/2026). Một số điểm nguồn chưa thống nhất đã được ghi theo nội dung chính của trang (ví dụ CLASSIC ghi 33 m²; HARRY/CORE ghi lọc 5 bước). VILLAEM 2 đang **tạm hết hàng** trên trang chính hãng — website hiển thị “Tạm hết hàng – nhận đặt trước”. Hãy kiểm tra lại giá trước khi chạy quảng cáo.

## 12. Gỡ lỗi nhanh

- *Website không đổi sau khi lưu*: chờ tối đa 5 phút (cache trình duyệt) hoặc Admin › Dữ liệu › Làm mới cache; Ctrl+F5.
- *Admin báo lỗi CORS / không đăng nhập được*: kiểm tra Web App để **Anyone**, URL đúng `/exec`, đã *New version* sau khi sửa mã.
- *Ảnh Drive không hiện*: ảnh phải nằm trong `CowayMall_Uploads` (tự chia sẻ “Ai có link”). Link dạng `https://lh3.googleusercontent.com/d/<ID>`.
- *Quên mật khẩu admin*: chạy hàm `resetAdminPassword` trong Apps Script.
- *Tiếng Hàn chưa dịch*: kiểm tra `GEMINI_API_KEY`, sau đó Admin › Bản dịch › Dịch tự động.
