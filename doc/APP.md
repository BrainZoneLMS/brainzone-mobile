# LMS Mobile Prototype — Screen Architecture & Navigation

> **Nguồn chuẩn:** Các màn hình HTML trong [`designs/`](designs/) là nguồn chuẩn hiện tại của preview app. Tài liệu này mô tả đúng phạm vi đã được thiết kế, không xem các tính năng chưa có màn hình là đã triển khai.
>
> **Target:** iOS / Android, canvas mobile 390px x 844px (`deviceType: MOBILE`)  
> **Visual language:** Architectural Studio Light (`DES-002` / [`../DESIGN.md`](../DESIGN.md))  
> **Prototype runtime:** HTML + CSS + JavaScript dùng chung `style.css` và `app.js`

---

## 1. Product Scope

Preview hiện bao phủ hai trạng thái truy cập:

- **Khách vãng lai:** Khám phá và tìm kiếm khóa học, xem chi tiết, xem trailer / bài học học thử, đăng ký, đăng nhập và khôi phục mật khẩu.
- **Học viên đã xác thực:** Theo dõi dashboard, học bài, tải tài liệu, ghi chú Markdown, hỏi đáp, làm quiz, xem tiến độ, quản lý chứng chỉ và hồ sơ cá nhân.

Các HTML hiện mô phỏng hành vi bằng JavaScript phía trình duyệt. Đồng bộ backend, xác thực JWT thật, thanh toán, lưu trữ offline, PiP và QR verification chưa thuộc phạm vi preview này.

## 2. Navigation Architecture

### 2.1 Guest flow

`index.html` là điểm vào của khách vãng lai. Các điểm đến chính:

1. `index.html` -> `courses.html`: khám phá toàn bộ khóa học.
2. `courses.html` -> `course-detail.html`: xem thông tin, chương trình học, đánh giá và trailer.
3. `course-detail.html` -> `auth.html?tab=register`: đăng ký trước khi mua / ghi danh.
4. `auth.html`: chuyển đổi Đăng nhập / Đăng ký, mở luồng Quên mật khẩu.

### 2.2 Authenticated bottom navigation

Các màn hình có bottom navigation dùng **5 mục**, theo đúng HTML:

| Mục | Nhãn UI | Màn hình | Vai trò |
|---|---|---|---|
| 1 | Trang chủ | `dashboard.html` | Dashboard học tập, tiếp tục học, quiz gần đây, thông báo |
| 2 | Khoá học | `courses.html` | Tìm kiếm và lọc khóa học |
| 3 | Tiến độ | `progress.html` | Thống kê thời lượng, khóa học và lịch sử quiz |
| 4 | Chứng chỉ | `certificates.html` | Chứng chỉ đã cấp và điều kiện hoàn thành |
| 5 | Cài đặt | `profile.html` | Hồ sơ, đổi mật khẩu, lịch sử mua hàng, đăng xuất |

Các màn hình tác vụ sâu (`course-detail.html`, `learning.html`, `quiz.html`) dùng top bar với nút quay lại và action bar cố định khi cần.

## 3. Screen Inventory

### 3.1 Entry and authentication

| File | Màn hình và nội dung đã thiết kế |
|---|---|
| `index.html` | Landing mobile: thương hiệu STUDIO.LMS, hero, thống kê, danh mục nổi bật, khóa học phổ biến, lý do chọn LMS và CTA đăng ký. |
| `auth.html` | Đăng nhập bằng email / mật khẩu, social login Google/Facebook, đăng ký, điều khoản, hiện mật khẩu, quên mật khẩu và trạng thái thành công. |

### 3.2 Learning discovery

| File | Màn hình và nội dung đã thiết kế |
|---|---|
| `courses.html` | Thanh tìm kiếm, chip lọc `Tất cả`, `Miễn phí`, `Trả phí`, `Cơ bản`, `Nâng cao`, danh sách khóa học và empty state. |
| `course-detail.html` | Trailer, thông tin giảng viên, rating, ba tab `Tổng quan`, `Nội dung (12)`, `Đánh giá`, accordion chương học, bài học khóa / học thử, quiz và CTA mua khóa học. |

### 3.3 Study and assessment

| File | Màn hình và nội dung đã thiết kế |
|---|---|
| `dashboard.html` | Lời chào, 3 thống kê học tập, tiếp tục học, quiz gần đây và notification popover. |
| `learning.html` | Video player, đánh dấu hoàn thành, tiến độ bài học, tab `Tài liệu`, `Ghi chú`, `Hỏi đáp`, tải PDF, lưu ghi chú, Q&A có timestamp và điều hướng bài trước / bài tiếp theo. |
| `quiz.html` | Quiz 10 câu có timer 10:00, thanh tiến độ, chọn đáp án, điều hướng câu hỏi, nộp bài, kết quả điểm và làm lại. |
| `progress.html` | Tổng thời lượng học, số khóa đang học / đã hoàn thành, tiến độ từng khóa và lịch sử làm quiz với nút làm lại. |

### 3.4 Account and achievement

| File | Màn hình và nội dung đã thiết kế |
|---|---|
| `certificates.html` | Chứng chỉ đã hoàn thành có UUID và tải PDF; các khóa chưa đủ điều kiện có phần trăm còn thiếu và CTA học tiếp. |
| `profile.html` | Thông tin tài khoản, cập nhật hồ sơ, đổi mật khẩu, lịch sử mua hàng, liên kết chứng chỉ và đăng xuất. |

### 3.5 Reference screen

| File | Màn hình và nội dung đã thiết kế |
|---|---|
| `usecases.html` | Sơ đồ chức năng, nhóm tác nhân và liên kết từ các use case tới màn hình prototype. Đây là màn hình tham chiếu, không phải tab điều hướng chính. |

## 4. Implemented Interaction Map

- **Authentication:** form demo chuyển tới dashboard sau đăng nhập; đăng ký và khôi phục mật khẩu có success state; query `?tab=register` mở thẳng tab đăng ký.
- **Course discovery:** search và chip filter cập nhật danh sách, đồng thời hiển thị empty state khi không có kết quả.
- **Course detail:** tab chuyển nội dung; accordion mở / đóng chương; bài học học thử và quiz dẫn tới màn hình tương ứng; form đánh giá thêm review demo.
- **Learning:** player có play / pause demo, thanh tiến độ, đánh dấu hoàn thành, tải tài liệu, lưu ghi chú và gửi câu hỏi.
- **Quiz:** timer, chuyển câu, chọn đáp án, submit và result state được mô phỏng trong `app.js`.
- **Account:** notification popover, cập nhật hồ sơ, đổi mật khẩu, tải chứng chỉ và logout đều có trạng thái phản hồi demo.

## 5. Use-case Coverage & Web Traceability

Mobile dùng chung mã use case với Web, nhưng chỉ bao phủ hai actor **Guest** và **Student**. Trạng thái bên dưới mô tả mức độ của prototype Mobile, không thay thế đặc tả nghiệp vụ trong `requirements/usecases`.

| Use case | Màn hình Mobile | Trạng thái Mobile | Ghi chú đối chiếu Web |
|---|---|---|---|
| `UC-GUEST-01` | `courses.html` | Partial | Có search UI và chip filter; chưa có filter đa chiều, sort, pagination, retry backend. |
| `UC-GUEST-02` | `course-detail.html` | Partial | Có trailer, curriculum, preview và reviews; còn thiếu FAQ, related courses và preview guard thật. |
| `UC-GUEST-03..04` | `auth.html` | Prototype | Có đăng ký, đăng nhập, quên mật khẩu và success state; email/token chưa kết nối thật. |
| `UC-COM-01` | `auth.html` | Prototype | Form đăng nhập mô phỏng, chưa có JWT thật. |
| `UC-COM-02` | Không có màn hình riêng | Background | Gia hạn token là xử lý nền dùng chung Web/Mobile. |
| `UC-COM-03..06` | `profile.html`, `dashboard.html` | Prototype | Có logout, profile, đổi mật khẩu và notification demo; chưa có session/notification backend. |
| `UC-STU-01` | `course-detail.html` | Partial | CTA hiện là demo mua khóa học; chưa có enrollment/payment/return URL thật. |
| `UC-STU-02` | `learning.html` | Partial | Có player, tài liệu, ghi chú, Q&A; thiếu reading backend, signed URL, completion rule và retry. |
| `UC-STU-03` | `learning.html` | Not implemented | Thanh tiến độ chỉ là demo; chưa có heartbeat, playback sync hay single active stream. |
| `UC-STU-04` | `course-detail.html` | Partial | Có hiển thị bài khóa và ghi chú tuần tự; enforcement mở khóa chưa có backend. |
| `UC-STU-05` | `learning.html` | Prototype | Có tab Hỏi đáp và gửi câu hỏi demo; chưa lưu thread thật. |
| `UC-STU-06` | `course-detail.html` | Prototype | Có form rating/review demo; chưa ghi nhận và tính lại rating trên server. |
| `UC-STU-07` | `quiz.html` | Prototype | Có timer, câu hỏi, submit và result; chưa có randomization, persistence hoặc grading service. |
| `UC-STU-08` | `progress.html`, `quiz.html` | Partial | Có lịch sử và làm lại demo; thiếu attempt limit, explanation và điểm cao nhất. |
| `UC-STU-09` | `dashboard.html`, `progress.html` | Prototype | Có dashboard và progress UI; dữ liệu hiện hard-code. |
| `UC-STU-10` | `certificates.html` | Prototype | Có certificate card, UUID và download demo; chưa cấp/xác thực chứng chỉ thật. |

**Nguyên tắc đồng bộ:** Web và Mobile giữ cùng mã, tên và business rule của use case; mỗi nền tảng có thể có màn hình khác nhau, nhưng không được tự tạo biến thể nghiệp vụ riêng. Các trạng thái `Partial`, `Prototype`, `Not implemented` phải được cập nhật khi API và backend capability hoàn tất.

## 6. Design System Contract

- Khung ứng dụng dùng `.app-shell`, status bar giả lập 9:41, top bar và vùng nội dung mobile.
- Màu chủ đạo là đỏ thương hiệu (`--red-500`) trên nền sáng; trạng thái thành công dùng xanh lá và chứng chỉ dùng vàng.
- Component dùng chung: `card`, `btn`, `tag`, `input`, `progress-track`, `tabbar`, `accordion`, `bottom-nav`, `action-bar` và `toast`.
- Mọi màn hình HTML phải giữ liên kết tương đối tới `style.css`, `app.js` và các màn hình trong cùng thư mục.

## 7. Roadmap From Current Prototype

- [x] Hoàn thiện bộ màn hình HTML và liên kết điều hướng cơ bản.
- [x] Bao phủ guest discovery, authentication, learning, quiz, progress, certificates và profile.
- [ ] Kết nối API thật cho tài khoản, khóa học, ghi danh, tiến độ, quiz, đánh giá và thông báo.
- [ ] Bổ sung media backend, signed URL, lưu playback timestamp và đồng bộ đa thiết bị.
- [ ] Bổ sung download offline / quản lý dung lượng, PiP và xử lý trạng thái mất mạng sau khi có yêu cầu sản phẩm chính thức.
- [ ] Thay dữ liệu demo bằng dữ liệu từ microservices và kiểm thử trên iOS / Android thật.
