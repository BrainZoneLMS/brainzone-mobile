---
page: dashboard
deviceType: MOBILE
---
Tạo hoặc tiếp tục màn hình Dashboard học tập của prototype LMS Mobile trong bộ `.stitch/mobile/designs`. Đây là bản preview HTML tham chiếu, không phải màn hình native production. Giữ nhất quán với `dashboard.html`, `style.css`, `app.js` và `APP.md` hiện có.

**DESIGN SYSTEM (REQUIRED):**
- Visual language: LMS Light mobile preview. Canvas `#E7E7EE` outside the device shell; app surface `#FFFFFF`; soft surface `#F7F7F9`; borders `#ECECF1`; primary text `#17171C`; secondary text `#6E6E7A`.
- Brand accent: LMS Red `#E5382E`; use `--red-500`, `--red-50`, `--ink-*` and the existing tokens from `designs/style.css`.
- Device canvas: MOBILE, responsive shell with a 390px x 844px reference viewport and safe-area padding.
- Touch constraints: controls should be at least 44px high; preserve the existing compact mobile spacing and rounded card language.
- Typography: Be Vietnam Pro for interface text, matching `designs/style.css`. Do not introduce Geist, JetBrains Mono, teal accents or a second token system in this prototype.
- No emoji, rainbow gradient or unrelated visual theme.

**Page Structure (Single Column Scroll):**
1. Top bar: home icon, centered title `Trang cá nhân`, notification bell with unread badge `2` and notification popover.
2. Greeting section: avatar `A`, `Chào Nguyễn Văn A!` and `Hôm nay bạn muốn học gì nào?`.
3. Learning summary: three linked stats `3 Đang học`, `2 Hoàn thành`, `1 Chứng chỉ`.
4. `Tiếp tục học`: cards for `React & Node.js` at 65% and `UI/UX Mobile Design` at 25%, each linking to `learning.html`.
5. `Kết quả kiểm tra gần đây`: recent quiz scores linking to `progress.html`.
6. Fixed bottom navigation with **five** items, matching every authenticated screen:
   - `Trang chủ` -> `dashboard.html` (active).
   - `Khoá học` -> `courses.html`.
   - `Tiến độ` -> `progress.html`.
   - `Chứng chỉ` -> `certificates.html`.
   - `Cài đặt` -> `profile.html`.

**Prototype boundaries:** Use demo data and local relative links. Do not add offline caching, PiP, JWT behavior, backend calls or new screens unless explicitly requested. Keep all existing screen names and shared CSS/JS contracts unchanged.
