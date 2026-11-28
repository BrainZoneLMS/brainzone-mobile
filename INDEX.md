# INDEX.md — Bản Đồ Tra Cứu Nhanh (`brainzone-mobile`)

> Dùng file này để tra cứu **ngay lập tức** khi có bug UI, lỗi API, lỗi điều hướng hoặc cần đối chiếu Use Case (chỉ phạm vi **Guest** & **Student**).

---

## 1. Bản đồ Màn hình (HTML Prototype cũ → React Native mới)

| Màn hình cũ (`src/designs/`) | Screen mới (`src/screens/`) | Stylesheet | Navigation Route | Vai trò / Use Cases |
|---|---|---|---|---|
| `index.html` | `guest/HomeGuestScreen.tsx` | `HomeGuestScreen.styles.ts` | `HomeGuest` | Khách vãng lai: Landing, Danh mục, Khóa phổ biến, Drawer |
| `auth.html` | `auth/AuthScreen.tsx` | `AuthScreen.styles.ts` | `Auth` (`tab?: 'login' \| 'register'`) | `UC-GUEST-03`, `UC-GUEST-04`, `UC-COM-01` |
| `courses.html` | `courses/CoursesScreen.tsx` | `CoursesScreen.styles.ts` | `CoursesTab` / `Courses` | `UC-GUEST-01`: Tìm kiếm & lọc khóa học |
| `course-detail.html` | `courses/CourseDetailScreen.tsx` | `CourseDetailScreen.styles.ts` | `CourseDetail` (`courseId`) | `UC-GUEST-02`, `UC-STU-01`, `UC-STU-04`, `UC-STU-06` |
| `dashboard.html` | `student/DashboardScreen.tsx` | `DashboardScreen.styles.ts` | `DashboardTab` | `UC-STU-09`, `UC-COM-06`: KPI, Tiếp tục học, Quiz, Chuông |
| `learning.html` | `learning/LearningScreen.tsx` | `LearningScreen.styles.ts` | `Learning` (`courseId`, `lessonId?`) | `UC-STU-02`, `UC-STU-03`, `UC-STU-05` |
| `quiz-list.html` | `assessment/QuizListScreen.tsx` | `QuizListScreen.styles.ts` | `QuizList` | Danh sách bài quiz theo khóa học |
| `quiz.html` | `assessment/QuizScreen.tsx` | `QuizScreen.styles.ts` | `Quiz` (`quizId`) | `UC-STU-07`, `UC-STU-08`: Làm bài, timer, kết quả |
| `progress.html` | `student/ProgressScreen.tsx` | `ProgressScreen.styles.ts` | `ProgressTab` | `UC-STU-08`, `UC-STU-09`: Thời lượng, tiến độ, lịch sử quiz |
| `certificates.html` | `student/CertificatesScreen.tsx` | `CertificatesScreen.styles.ts` | `CertificatesTab` | `UC-STU-10`: Chứng chỉ đã cấp & điều kiện còn thiếu |
| `notifications.html` | `student/NotificationsScreen.tsx` | `NotificationsScreen.styles.ts` | `Notifications` | `UC-COM-06`: Trung tâm thông báo |
| `profile.html` | `student/ProfileScreen.tsx` | `ProfileScreen.styles.ts` | `ProfileTab` | `UC-COM-03`, `UC-COM-04`, `UC-COM-05`: Hồ sơ, Đổi MK, Mua hàng |
| `usecases.html` | `reference/UseCasesScreen.tsx` | `UseCasesScreen.styles.ts` | `UseCases` | Màn hình tham chiếu Use Case (Guest / Common / Student) |

---

## 2. Bản đồ API & Nơi Đính Kết (Guest & Student)

| Nhóm API | File Service | Endpoints chính | Màn hình / Context gọi |
|---|---|---|---|
| **HTTP Core & Refresh** | `src/api/client.ts` | `POST /api/v1/auth/refresh-token` | Tự động khi `401` (`UC-COM-02`) |
| **Auth & User Profile** | `src/api/authApi.ts` | `POST /auth/login`, `/register`, `/verify-otp`, `/resend-otp`, `/forgot-password`, `/reset-password`, `/logout`; `GET/PATCH /users/me`; `POST /users/me/avatar/presigned-url`, `PUT <MinIO>`, `POST /users/me/avatar`, `POST /users/me/change-password` | `AuthContext`, `AuthScreen`, `ProfileScreen` |
| **Catalog & Content** | `src/api/courseApi.ts` | `GET /categories`, `GET /courses`, `GET /courses/{id}`, `GET /courses/{cId}/preview-lessons/{lId}`, `GET /courses/chapters/{chId}/quizzes`, `GET /lessons/{lId}` | `HomeGuestScreen`, `CoursesScreen`, `CourseDetailScreen`, `LearningScreen`, `QuizListScreen` |
| **Enrollment & Stream** | `src/api/enrollmentApi.ts` | `POST /courses/{id}/enroll`, `GET /me/enrollments`, `GET /courses/{id}/enrollment-status`, `GET /courses/{id}/progress`, `POST /lessons/{id}/playback-session`, `heartbeat`, `complete`, `POST /courses/progress/sync`, `GET /certificates/{uuid}`, `/download` | `CourseDetailScreen`, `DashboardScreen`, `ProgressScreen`, `LearningScreen`, `CertificatesScreen` |
| **Assessment (Quiz)** | `src/api/assessmentApi.ts` | `GET /quizzes/{id}/overview`, `POST /quizzes/{id}/start`, `PUT /attempts/{id}/answers`, `POST /submit`, `/auto-submit`, `GET /quizzes/{id}/attempts`, `GET /attempts/{id}`, `GET /certificates/verify/{code}` | `QuizListScreen`, `QuizScreen`, `ProgressScreen`, `CertificatesScreen` |
| **Community (Review/Q&A)** | `src/api/communityApi.ts` | `GET/POST/PUT/DELETE /courses/{id}/reviews[/me]`, `GET /reviews/summary`, `GET/POST /lessons/{id}/qa/threads`, `GET /qa/threads/{id}`, `POST /answers`, `PATCH /resolve`, `DELETE /threads/{id}`, `GET /courses/{id}/announcements` | `CourseDetailScreen`, `LearningScreen` |
| **Notifications** | `src/api/notificationApi.ts` | `GET /notifications`, `GET /notifications/unread-count`, `GET /notifications/{id}`, `PATCH /read`, `/read-all`, `DELETE /notifications/{id}` | `NotificationContext`, `DashboardScreen`, `NotificationsScreen` |

---

## 3. Thành phần dùng chung (UI & State)

| Cần tìm gì? | Đường dẫn | Ghi chú |
|---|---|---|
| Màu sắc, spacing, radius, font, shadow | `src/theme/tokens.ts` | Đồng bộ từ `style.css` cũ |
| Style dùng chung (card, button, input, tag) | `src/theme/commonStyles.ts` | StyleSheet thuần |
| Icon vector SVG | `src/components/common/AppIcon.tsx` | Dùng `react-native-svg` |
| Top bar & nút back/menu/action | `src/components/common/TopBar.tsx` | Tự tính `SafeAreaInsets` |
| Tab Bar 5 mục Student | `src/navigation/StudentTabNavigator.tsx` | Trang chủ, Khoá học, Tiến độ, Chứng chỉ, Cài đặt |
| Drawer Menu của Guest | `src/components/navigation/GuestDrawerModal.tsx` | Mở từ nút menu ở `HomeGuestScreen` |
| Bottom Sheet xem trước bài học | `src/components/course/LessonPreviewSheet.tsx` | Mở từ `CourseDetailScreen` |
| Bottom Sheet chọn tài khoản Google/FB | `src/components/auth/SocialAccountSheet.tsx` | Mở từ `AuthScreen` |
| Popover thông báo nhanh | `src/components/notifications/NotificationPopoverModal.tsx` | Mở từ chuông ở `DashboardScreen` |
| Toast thông báo ngắn | `src/context/ToastContext.tsx` | Dùng `useToast().showToast(msg)` |
| Phiên đăng nhập & User | `src/context/AuthContext.tsx` | `useAuth()` |
| Trạng thái thông báo | `src/context/NotificationContext.tsx` | `useNotifications()` |
| Token & `deviceId` & Offline queue | `src/storage/*.ts` | SecureStore + AsyncStorage |

---

## 4. Tra Cứu Lỗi Thường Gặp (Troubleshooting)

| Triệu chứng / Vấn đề | Nguyên nhân thường gặp | File kiểm tra đầu tiên |
|---|---|---|
| `Network Error` trên Android Emulator | Backend đang trỏ `localhost` thay vì `10.0.2.2` | `src/config/env.ts` |
| Ảnh avatar / video MinIO không tải trên thiết bị thật | URL nội bộ `http://minio:9000` chưa rewrite sang host LAN/HTTPS | `src/config/env.ts` (`resolveMediaUrl`) |
| `401` lặp vô tận khi gọi nhiều API song song | Lỗi hàng đợi `failedQueue` hoặc endpoint public lọt vào interceptor refresh | `src/api/client.ts` |
| Video báo `409 Conflict` | Đang phát bài học ở thiết bị khác (Single Active Stream Mutex) hoặc `deviceId` thay đổi mỗi lần mở app | `src/storage/deviceStorage.ts`, `src/screens/learning/LearningScreen.tsx` |
| Timer Heartbeat vẫn chạy khi ẩn app | Chưa lắng nghe `AppState` để tạm dừng interval 10s và flush offline queue | `src/screens/learning/LearningScreen.tsx`, `src/storage/offlineQueueStorage.ts` |
| Upload avatar lên MinIO bị `400` / `403` | Gửi kèm header `Authorization` khi `PUT <presignedUploadUrl>` | `src/api/authApi.ts` |
| Sai số liệu / badge chưa đọc ở chuông & drawer | Chưa đồng bộ qua `NotificationContext` | `src/context/NotificationContext.tsx` |
| Lỗi font / layout tràn ngang trên màn nhỏ (`<= 360px`) | Dùng width cố định thay vì `flex: 1`, `minWidth: 0` | `src/screens/<screen>/<Screen>.styles.ts` |
