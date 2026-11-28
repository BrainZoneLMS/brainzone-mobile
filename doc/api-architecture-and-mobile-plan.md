# Kiến trúc API Web & Kế hoạch triển khai Mobile

## 1. Kiến trúc HTTP Client & Cơ chế chung (Core Network Layer)

Toàn bộ API client nằm trong `src/api/`, sử dụng `axios` với 2 cơ chế cốt lõi trong `src/api/axiosClientApi.js`:

1. **Request Interceptor**
   - Đính kèm `Authorization: Bearer <accessToken>` từ `tokenStorage`.
   - Đính kèm Gateway Identity Headers từ JWT/session: `X-User-Id` (UUID) và `X-User-Roles` (`ROLE_STUDENT`, `ROLE_INSTRUCTOR`, `ROLE_ADMIN`).
   - Tự xóa `Content-Type` khi body là `FormData` để client tự sinh multipart boundary.
2. **Response Interceptor (Token Rotation & Queue)**
   - Tự động unwrap `response.data`.
   - Khi nhận `401 Unauthorized` (trừ các endpoint auth công khai như `/login`, `/register`, `/verify`, `/forgot-password`, `/reset-password`, `/resend-otp`): đưa các request lỗi vào `failedQueue`, gọi `POST /api/v1/auth/refresh-token` 1 lần duy nhất (`isRefreshing`), lưu cặp token mới rồi replay toàn bộ queue.
   - Nếu refresh thất bại → `clearSession()` và phát sự kiện `auth:session-expired`.

---

## 2. Bảng tổng hợp các API được gọi theo từng Microservice

### 2.1. Auth, User Profile & Admin Service (`src/api/auth-service.js`)

| Nhóm | Method & Endpoint (chính / fallback) | Tác dụng / Nghiệp vụ | Nơi gọi trên Web & Role |
|---|---|---|---|
| Auth | `POST /api/v1/auth/login` | Đăng nhập email/mật khẩu (`authType: 'EMAIL_PASSWORD'`). Trả về token (Student) hoặc `MFA_REQUIRED` (Instructor/Admin) | `src/context/AuthContext.jsx:135`, `src/pages/common/LoginPage.jsx` (Public) |
| Auth | `POST /api/v1/auth/register` | Đăng ký tài khoản mới (`fullName`, `email`, `password`, `confirmPassword`) | `src/context/AuthContext.jsx:218`, `src/pages/common/RegisterPage.jsx`, `src/hooks/useAdminUsers.js:209` |
| Auth | `POST /api/v1/auth/verify-otp` | Xác minh OTP 6 số cho 3 luồng: `REGISTER` (kích hoạt), `LOGIN_MFA` (đăng nhập 2 bước → trả token), `PASSWORD_RESET` (trả `resetToken`) | `src/context/AuthContext.jsx:241-329`, `LoginPage.jsx`, `RegisterPage.jsx`, `ForgotPasswordPage.jsx` |
| Auth | `POST /api/v1/auth/resend-otp` | Gửi lại OTP qua email (Server cooldown 60s), theo `otpType` | `src/context/AuthContext.jsx:341` |
| Auth | `POST /api/v1/auth/forgot-password` | Yêu cầu gửi OTP khôi phục mật khẩu qua email | `src/pages/common/ForgotPasswordPage.jsx:81` |
| Auth | `POST /api/v1/auth/reset-password` | Đặt lại mật khẩu mới bằng `resetToken` | `src/pages/common/ForgotPasswordPage.jsx:198` |
| Auth | `POST /api/v1/auth/refresh-token` | Làm mới `accessToken` & `refreshToken` (Token Rotation) | `src/api/axiosClientApi.js:178` (tự động khi 401) |
| Auth | `POST /api/v1/auth/logout` | Thu hồi token phiên hiện tại hoặc `allSessions` rồi xóa phiên local | `src/context/AuthContext.jsx:351` |
| User | `GET /api/v1/users/me` (fallback `/api/v1/user/me`) | Lấy thông tin hồ sơ & quyền hạn của user đang đăng nhập | `src/context/AuthContext.jsx:40`, `src/components/common/ProfileModal.jsx:109` |
| User | `PATCH /api/v1/users/me` (fallback `/api/v1/user/me`) | Cập nhật `fullName`, `userName`, `bio`, `phoneNumber`, `avatarObjectKey`, `avatarUrl` | `src/context/AuthContext.jsx:390`, `ProfileModal.jsx:306` |
| User | `POST /api/v1/users/me/avatar/presigned-url` (fallback `/user/me/...`) | Xin Pre-signed URL để upload avatar trực tiếp lên MinIO S3 | `ProfileModal.jsx:211` → `src/api/auth-service.js:278` |
| Storage | `PUT <presignedUploadUrl>` (MinIO S3) | Tải binary ảnh đại diện trực tiếp lên MinIO (không gửi header Authorization) | `src/api/auth-service.js:325` |
| User | `POST /api/v1/users/me/avatar` (fallback `/user/me/avatar`) | Fallback upload avatar `multipart/form-data` qua backend nếu direct PUT MinIO lỗi | `src/api/auth-service.js:384` |
| User | `POST /api/v1/users/me/change-password` (fallback `/user/me/...`) | Đổi mật khẩu của user đang đăng nhập (dựa trên JWT) | `ProfileModal.jsx:364` |
| Admin | `GET /api/v1/admin/users` | Danh sách user phân trang, lọc (`search`, `role`, `status`, `page`, `size`) | `src/hooks/useAdminUsers.js:186` → AdminConsolePage (`ROLE_ADMIN`) |
| Admin | `GET /api/v1/admin/users/{userId}` (fallback `/auth/users/`, `/users/`) | Xem chi tiết thông tin 1 user | `src/hooks/useAdminUsers.js:309` |
| Admin | `PUT /api/v1/admin/users/{userId}/roles` (fallback `/admin/{id}/roles`) | Cấp / thay đổi danh sách roles cho user | `src/hooks/useAdminUsers.js:246` |
| Admin | `PATCH /api/v1/admin/users/{userId}/status` (fallback `/admin/{id}/status`) | Khóa (`LOCKED`) hoặc mở khóa (`ACTIVE`) tài khoản kèm lý do | `src/hooks/useAdminUsers.js:266` |
| Admin | `DELETE /api/v1/admin/users/{userId}` (fallback `/admin/delete/{id}`) | Xóa tài khoản user | `src/hooks/useAdminUsers.js:286` |
| Admin | `GET /api/v1/admin/audit-logs`, `GET .../audit-logs/{id}` | Tra cứu & xem chi tiết nhật ký kiểm toán hệ thống | `src/hooks/useAuditLogs.js:29-79` |
| Internal | `GET /api/internal/metrics`, `GET /api/internal/users/{id}` | Lấy thống kê tổng hợp user cho Admin Dashboard/Services | `src/hooks/useInternalMetrics.js:22-57` |

---

### 2.2. Course & Content Service (`src/api/course-service.js`)

| Nhóm | Method & Endpoint | Tác dụng / Nghiệp vụ | Nơi gọi trên Web & Role |
|---|---|---|---|
| Public | `GET /api/v1/categories` | Lấy cây danh mục khóa học | `src/pages/common/HomePage.jsx:587`, InstructorStudioPage, AdminConsolePage |
| Public | `GET /api/v1/categories/{id}` | Lấy chi tiết 1 danh mục | `src/components/admin/modals/CategoryDetailModal.jsx:37` |
| Public | `GET /api/v1/courses` | Tìm kiếm, lọc (`search`, `categoryId`, `level`, `isFree`, `sort`, `page`, `size`) | `HomePage.jsx:640`, CourseDetailPage, LearnPlayerPage, AdminConsolePage |
| Public | `GET /api/v1/courses/{id}` | Lấy chi tiết khóa học kèm đề cương (chapters/modules) | `src/pages/common/CourseDetailPage.jsx:143`, LearnPlayerPage, QuizRoomPage |
| Public | `GET /api/v1/courses/{courseId}/preview-lessons/{lessonId}` | Học thử bài học `isFreePreview` (video hoặc reading) cho khách chưa ghi danh | `CourseDetailPage.jsx:454`, `src/pages/user/LearnPlayerPage.jsx:554` |
| Public/BFF | `GET /api/v1/courses/chapters/{chapterId}/quizzes` | Lấy danh sách bài quiz thuộc chapter (BFF gọi sang Assessment Service) | `LearnPlayerPage.jsx:874`, `src/pages/user/QuizRoomPage.jsx:117`, InstructorStudioPage |
| Lesson | `GET /api/v1/courses/{courseId}/lessons/{lessonId}/video`, `GET /api/v1/lessons/{lessonId}` | Fallback lấy URL video / chi tiết bài học nếu playback-session không trả về | `src/api/course-service.js:685-705` ← `LearnPlayerPage.jsx:572-589` |
| Instructor | `GET/POST/PUT/DELETE /api/v1/instructor/courses[/{id}]` | CRUD khóa học nháp / danh sách khóa học của giảng viên | `src/pages/instructor/InstructorStudioPage.jsx` (`ROLE_INSTRUCTOR`) |
| Instructor | `POST /api/v1/instructor/courses/{id}/chapters`, `PUT/DELETE .../chapters/{id}`, `PUT .../chapters/reorder` | Tạo, sửa, xóa và sắp xếp thứ tự chương mục | `InstructorStudioPage.jsx:1029-1134` |
| Instructor | `POST .../chapters/{id}/lessons`, `PUT/DELETE .../lessons/{id}` | Tạo, sửa (gồm bài đọc), xóa bài học | `InstructorStudioPage.jsx:1261-1378` |
| Instructor | `POST .../lessons/{id}/video/upload-url` → `PUT <MinIO>` → `POST .../video/confirm` hoặc `PUT .../video/youtube` | Upload video lên MinIO qua Pre-signed URL & xác nhận thời lượng, hoặc gán link YouTube | `InstructorStudioPage.jsx:1443-1544` |
| Instructor | `POST .../attachments/upload-url` → `PUT <MinIO>` → `POST .../attachments`, `GET .../attachments`, `DELETE .../attachments/{id}` | Quản lý tài liệu đính kèm bài học | `InstructorStudioPage.jsx:380-1802` |
| Instructor | `POST /api/v1/instructor/courses/{id}/submit-review` | Nộp khóa học nháp để Admin duyệt | `InstructorStudioPage.jsx:2450` |
| Instructor | `POST/GET/PUT/DELETE /api/v1/instructor/courses/{id}/shadow-draft`, `POST .../shadow-draft/submit-review` | Vòng đời bản nháp song song (sửa khóa học đã xuất bản mà không ảnh hưởng bản live) | `InstructorStudioPage.jsx:959-2446` |
| Admin | `GET .../pending-review`, `POST .../approve`, `POST .../reject` | Kiểm duyệt khóa học mới | `src/pages/admin/AdminConsolePage.jsx:1035-1241` (`ROLE_ADMIN`) |
| Admin | `GET .../pending-updates`, `GET .../shadow-draft/diff`, `POST .../shadow-draft/approve`, `POST .../shadow-draft/reject` | Kiểm duyệt & đối soát Diff bản cập nhật Shadow Draft (Atomic Swap) | `AdminConsolePage.jsx:1063-1238`, `src/components/admin/modals/DiffModal.jsx:28` |
| Admin | `POST .../suspend`, `POST .../unsuspend` | Tạm ẩn / khôi phục khóa học vi phạm | `AdminConsolePage.jsx:1262-1275` |
| Admin | `POST/PUT/DELETE /api/v1/admin/categories[/{id}]` | Quản lý cây danh mục (chặn xóa `409` nếu có khóa học con) | `AdminConsolePage.jsx:1293-1405` |

---

### 2.3. Enrollment & Progress Service (`src/api/enrollment-service.js`)

| Nhóm | Method & Endpoint (chính / fallback) | Tác dụng / Nghiệp vụ | Nơi gọi trên Web & Role |
|---|---|---|---|
| Enroll | `POST /api/v1/courses/{courseId}/enroll` (fallback `POST /api/v1/enrollments`) | Ghi danh 1-click vào khóa học (Idempotent) | `CourseDetailPage.jsx:290`, `LearnPlayerPage.jsx:538` (`ROLE_STUDENT`) |
| Enroll | `GET /api/v1/me/enrollments` (fallback `GET /api/v1/enrollments/me`) | Lấy danh sách khóa học đã ghi danh & tiến độ (`status`, `page`, `size`) | `src/pages/user/StudentDashboardPage.jsx:78-204`, LearnPlayerPage, `useEnrollment` |
| Enroll | `GET /api/v1/courses/{courseId}/enrollment-status` | Kiểm tra nhanh user đã ghi danh khóa học chưa (client kiểm tra `getMyEnrollments` trước rồi mới fallback endpoint này) | `CourseDetailPage.jsx:250` |
| Progress | `GET /api/v1/courses/{courseId}/progress` (fallback `/api/v1/enrollments/{id}/progress`) | Lấy chi tiết tiến độ khóa học: % hoàn thành, chế độ tuần tự (`isSequential`), danh sách bài đã mở khóa/hoàn thành | `LearnPlayerPage.jsx:1131`, `StudentDashboardPage.jsx:159` |
| Streaming | `POST /api/v1/courses/lessons/{lessonId}/playback-session` (fallback `/api/v1/lessons/...`) | Khởi tạo phiên phát video, gửi `deviceId` để chiếm khóa Redis Mutex Single Stream (trả `409` nếu đang xem ở thiết bị khác), nhận `streamUrl` & `lastPositionSeconds` | `LearnPlayerPage.jsx:514` |
| Streaming | `POST /api/v1/courses/lessons/{lessonId}/heartbeat` (fallback `/api/v1/lessons/...`) | Gửi định kỳ mỗi 10 giây khi video đang chạy (`sessionId`, `deviceId`, `currentPositionSeconds`, `durationSeconds`) để giữ lock stream & đồng bộ mốc xem | `LearnPlayerPage.jsx:715` |
| Progress | `POST /api/v1/courses/lessons/{lessonId}/complete` (fallback `/api/v1/lessons/...`) | Đánh dấu hoàn thành bài học (khi đạt >= 90% hoặc bấm chuyển bài), mở khóa bài tiếp theo, trả `certificateUuid` nếu xong 100% | `LearnPlayerPage.jsx:388` |
| Offline Sync | `POST /api/v1/courses/progress/sync` (fallback `/api/v1/progress/sync`) | Đồng bộ hàng loạt tiến độ học offline (tối đa 50 items/lần, Monotonic Guard) khi có mạng lại | `LearnPlayerPage.jsx:284` |
| Certificate | `GET /api/v1/certificates/{certificateUuid}` (fallback `.../verify/{uuid}`) | Tra cứu và xác thực thông tin chứng chỉ số | `src/pages/common/CertificateVerifyPage.jsx:55` (Public) |
| Certificate | `GET /api/v1/certificates/{certificateUuid}/download` | Tải file PDF chứng chỉ (hoặc 302 redirect sang Presigned URL) | `StudentDashboardPage.jsx:229`, `CertificateVerifyPage.jsx:135` |

---

### 2.4. Assessment Service (`src/api/assessment-service.js`)

| Nhóm | Method & Endpoint | Tác dụng / Nghiệp vụ | Nơi gọi trên Web & Role |
|---|---|---|---|
| Student Quiz | `GET /api/v1/quizzes/{id}/overview` (fallback `/api/v1/quizzes/{id}`) | Lấy thông tin đề thi: thời gian, điểm đạt, số lượt còn lại, `activeAttemptId`, `canStart` | `QuizRoomPage.jsx:274`, `LearnPlayerPage.jsx:973` |
| Student Quiz | `POST /api/v1/quizzes/{id}/start` | Bắt đầu lượt thi (`attemptId`), nhận danh sách câu hỏi/đáp án đã xáo trộn & `remainingSeconds` | `QuizRoomPage.jsx:329` |
| Student Quiz | `PUT /api/v1/quizzes/attempts/{attemptId}/answers` | Lưu nháp đáp án theo thời gian thực ngay khi học viên chọn đáp án | `QuizRoomPage.jsx:461` |
| Student Quiz | `POST /api/v1/quizzes/attempts/{attemptId}/submit` | Nộp bài thi chính thức, chấm điểm tức thì và trả `reviewDetails` (đáp án đúng + giải thích) | `QuizRoomPage.jsx:518` |
| Student Quiz | `POST /api/v1/quizzes/attempts/{attemptId}/auto-submit` | Tự động thu bài khi hết đồng hồ đếm ngược | `QuizRoomPage.jsx:509` |
| Student Quiz | `GET /api/v1/quizzes/{id}/attempts` | Lấy lịch sử các lần thi của học viên (phân trang) | `QuizRoomPage.jsx:234` |
| Student Quiz | `GET /api/v1/quizzes/attempts/{attemptId}` | Xem chi tiết kết quả & giải thích của 1 lần thi đã nộp (hoặc ngay sau auto-submit) | `QuizRoomPage.jsx:511-631` |
| Certificate | `GET /api/v1/certificates/verify/{certCode}` | Đối soát chứng chỉ số bên Assessment Service (fallback bước 2 ở màn xác thực) | `CertificateVerifyPage.jsx:81` |
| Instructor | `GET/POST /api/v1/instructor/question-banks[/{bankId}]` | Quản lý ngân hàng câu hỏi & lấy danh sách câu hỏi | InstructorStudioPage, AssignQuestionsModal |
| Instructor | `POST/PUT/DELETE .../questions[/{id}]`, `POST .../questions/upload-csv` | Tạo/sửa/xóa câu hỏi hoặc import hàng loạt từ CSV | InstructorStudioPage, QuestionCsvUploadModal |
| Instructor | `POST/GET/PUT .../instructor/quizzes[/{id}]`, `POST .../publish`, `GET .../analytics` | Cấu hình quiz cho chương, phát hành đề thi và xem thống kê phổ điểm | InstructorStudioPage, AssignQuestionsModal, QuizScoreModal, InstructorAnalyticsTab |
| Chưa gắn UI | `GET /api/v1/certificates/my`, `GET .../{code}/pdf`, `POST .../issue` | Khai báo sẵn trong `assessment-service.js`, hiện UI đang lấy chứng chỉ qua Enrollment Service | Chưa gọi trực tiếp trên UI |

---

### 2.5. Community Service (`src/api/community-service.js`)

| Nhóm | Method & Endpoint | Tác dụng / Nghiệp vụ | Nơi gọi trên Web & Role |
|---|---|---|---|
| Reviews | `GET /api/v1/courses/{courseId}/reviews` | Danh sách đánh giá công khai (phân trang, lọc theo số sao, sort) | `CourseDetailPage.jsx:194` |
| Reviews | `GET /api/v1/courses/{courseId}/reviews/summary` | Điểm trung bình & tỷ lệ phân bổ 1–5 sao | `CourseDetailPage.jsx:171`, InstructorAnalyticsTab |
| Reviews | `GET/POST/PUT/DELETE /api/v1/courses/{courseId}/reviews[/me]` | Xem, tạo mới, sửa, xóa đánh giá của chính học viên (yêu cầu đã ghi danh) | `CourseDetailPage.jsx:236-425` |
| Lesson Q&A | `GET /api/v1/lessons/{lessonId}/qa/threads` | Danh sách câu hỏi thảo luận theo bài học (ghim lên đầu) | `LearnPlayerPage.jsx:1204`, InstructorStudioPage |
| Lesson Q&A | `GET /api/v1/qa/threads/{threadId}` | Chi tiết thread + cây câu trả lời 2 cấp (root answers + replies) | `communityService.getLessonQaThreads(..., { includeAnswers: true })` |
| Lesson Q&A | `POST /api/v1/lessons/{lessonId}/qa/threads` | Tạo câu hỏi mới gắn mốc thời gian video (`videoTimestampSeconds`) | `LearnPlayerPage.jsx:1276` |
| Lesson Q&A | `POST /api/v1/qa/threads/{threadId}/answers` | Trả lời câu hỏi hoặc phản hồi lồng (`parentId`) | `LearnPlayerPage.jsx:1358`, InstructorStudioPage |
| Lesson Q&A | `PATCH /api/v1/qa/threads/{threadId}/resolve`, `DELETE .../qa/threads/{threadId}` | Đánh dấu đã giải quyết hoặc xóa câu hỏi | `LearnPlayerPage.jsx:1389-1406`, InstructorStudioPage |
| Lesson Q&A | `PATCH /api/v1/instructor/qa/threads/{threadId}/pin` | Giảng viên/Admin ghim hoặc bỏ ghim thread Q&A | InstructorStudioPage (`ROLE_INSTRUCTOR`) |
| Announcements | `GET /api/v1/courses/{courseId}/announcements`, `POST/PUT/DELETE /api/v1/instructor/courses/{courseId}/announcements[/{id}]` | Quản lý & xem bản tin thông báo khóa học | InstructorStudioPage (học viên chưa có màn hiển thị trên web) |
| Chưa gắn UI | `PUT/DELETE /api/v1/qa/answers/{id}`, `PUT /api/v1/qa/threads/{id}`, `GET .../ping`, `GET /internal/reviews/...` | Khai báo sẵn trong `community-service.js` | Chưa gọi từ UI |

---

### 2.6. Notification Service & Gateway Health (`src/api/notification-service.js`)

| Nhóm | Method & Endpoint | Tác dụng / Nghiệp vụ | Nơi gọi trên Web & Role |
|---|---|---|---|
| Notification | `GET /api/v1/notifications` | Lấy danh sách thông báo phân trang, lọc `isRead` & `type` (`COURSE`, `ENROLLMENT`, `ASSESSMENT`, `COMMUNITY`, `SYSTEM`) | `src/hooks/useNotifications.js:88` → `src/components/common/NotificationCenter.jsx` |
| Notification | `GET /api/v1/notifications/unread-count` | Lấy số lượng thông báo chưa đọc để hiển thị badge | `useNotifications.js:53` |
| Notification | `GET /api/v1/notifications/{id}` | Xem chi tiết 1 thông báo | `useNotifications.js:146` |
| Notification | `PATCH /api/v1/notifications/{id}/read`, `PATCH .../read-all` | Đánh dấu 1 thông báo hoặc toàn bộ là đã đọc | `useNotifications.js:172-212` |
| Notification | `DELETE /api/v1/notifications/{id}` | Xóa mềm 1 thông báo (ẩn với Admin variant) | `useNotifications.js:246` |
| Ops / Admin | `GET /internal/notifications/metrics`, `GET /actuator/health` | Lấy metric Notification Service & kiểm tra sức khỏe API Gateway | `useInternalMetrics.js:41`, `AdminConsolePage.jsx:1479` |

---

## 3. Luồng hoạt động chính (Core Flows)

### A. Luồng Xác thực, MFA & Phân quyền (Auth + RBAC)

1. **Khởi động App:** Đọc `accessToken` từ storage → nếu có thì gọi `GET /api/v1/users/me` để đồng bộ profile, đồng thời decode payload JWT lấy danh sách roles.
2. **Đăng nhập** (`POST /api/v1/auth/login`):
   - Nếu là Student: trả ngay `accessToken` + `refreshToken` → lưu token → gọi `getMe()` → điều hướng tới Student Dashboard.
   - Nếu là Instructor / Admin (`mfaRequired: true` / `tokenType === 'MFA_REQUIRED'`): chuyển sang bước nhập OTP 6 số → gọi `POST /api/v1/auth/verify-otp` (`otpType: 'LOGIN_MFA'`) → nhận token → gọi `getMe()` → điều hướng đúng portal.
3. **Đăng ký / Quên mật khẩu:**
   - Đăng ký: `POST /register` → nhập OTP → `POST /verify-otp` (`otpType: 'REGISTER'`) → chuyển về Login.
   - Quên mật khẩu: `POST /forgot-password` → `POST /verify-otp` (`otpType: 'PASSWORD_RESET'`) nhận `resetToken` → `POST /reset-password`.
4. **Refresh Token Rotation:** Mọi request trả 401 sẽ được xếp hàng đợi, gọi `POST /refresh-token` 1 lần, cập nhật token mới và gọi lại request cũ.

### B. Luồng Khám phá & Ghi danh Khóa học

1. **Catalog:** Gọi song song `GET /api/v1/categories` và `GET /api/v1/courses` (phân trang, tìm kiếm, lọc `categoryId`, `level`, `isFree`, `sort`).
2. **Chi tiết khóa học:** Gọi `GET /api/v1/courses/{id}` (lấy metadata + chapters) + `GET /api/v1/courses/{id}/reviews/summary` + `GET /api/v1/courses/{id}/reviews`. Nếu đã đăng nhập, gọi thêm `getMyReview` và kiểm tra ghi danh (`getMe`/`enrollments` → `enrollment-status`).
3. **Học thử / Ghi danh:**
   - Chưa ghi danh vẫn xem được bài `isFreePreview` qua `GET /api/v1/courses/{courseId}/preview-lessons/{lessonId}`.
   - Bấm ghi danh → `POST /api/v1/courses/{courseId}/enroll` → mở màn Learn Player.

### C. Luồng Học VOD, Single-Stream Mutex & Đồng bộ Offline

1. **Nạp đề cương & tiến độ:**
   - Lấy chi tiết khóa học (`GET /api/v1/courses/{id}`) + lấy quiz từng chương (`GET /api/v1/courses/chapters/{chapterId}/quizzes`) + lấy tiến độ (`GET /api/v1/courses/{courseId}/progress`).
   - Dựa vào `isSequential` và trạng thái từng bài để khóa/mở khóa các bài học kế tiếp.
2. **Phát Video (Single Active Stream):**
   - Tạo `deviceId` cố định cho thiết bị.
   - Gọi `POST /api/v1/courses/lessons/{lessonId}/playback-session` với `{ deviceId }`.
   - Nếu server trả `409 Conflict`: chặn phát và báo đang mở trên thiết bị khác.
   - Nếu hợp lệ: nhận `sessionId`, `streamUrl`, `lastPositionSeconds` (hiện banner Resume tới mốc cũ).
   - Fallback khi `isPreviewMode`: gọi `getPreviewLesson`, sau đó mới fallback `getLessonVideo` / `getLessonById`.
3. **Heartbeat & Hoàn thành bài:**
   - Khi video đang phát và có mạng: mỗi 10s gửi `POST .../heartbeat` (`sessionId`, `deviceId`, `currentPositionSeconds`, `durationSeconds`). Nếu nhận 409, dừng video ngay.
   - Khi đạt >= 90% thời lượng (hoặc bấm chuyển bài): gọi `POST .../complete` → mở khóa bài kế tiếp, cập nhật % khóa học, nhận `certificateUuid` nếu hoàn thành 100%.
4. **Offline Queue:**
   - Khi mất mạng hoặc request heartbeat/complete lỗi mạng: lưu tiến độ từng bài vào hàng đợi cục bộ (`lastPositionSeconds`, `durationSeconds`, `isCompleted`, `clientTimestamp`).
   - Khi mạng khôi phục / app foreground trở lại: gọi `POST /api/v1/courses/progress/sync` (tối đa 50 items/lần) và xóa các item đã đồng bộ.
5. **Q&A theo bài học:** `GET /api/v1/lessons/{lessonId}/qa/threads` → nạp thêm chi tiết trả lời (`GET /api/v1/qa/threads/{threadId}`) → tạo câu hỏi kèm `videoTimestampSeconds` hoặc trả lời/resolve.

### D. Luồng Thi Trắc Nghiệm (Quiz Room)

1. **Chuẩn bị:** Nếu chưa có `quizId`, phân giải từ `chapterId` (`getChapterQuizzes`) hoặc `courseId` → gọi song song `GET /api/v1/quizzes/{id}/overview` và `GET /api/v1/quizzes/{id}/attempts`.
2. **Bắt đầu thi:** `POST /api/v1/quizzes/{id}/start` → nhận `attemptId`, `remainingSeconds`, danh sách câu hỏi (`SINGLE_CHOICE`, `MULTIPLE_CHOICE`, `TRUE_FALSE`).
3. **Trong khi thi:** Mỗi lần chọn đáp án → lưu state local + gọi ngay `PUT /api/v1/quizzes/attempts/{attemptId}/answers` (Real-time Draft Saving).
4. **Nộp bài / Hết giờ:**
   - Chủ động nộp: `POST /api/v1/quizzes/attempts/{attemptId}/submit` → nhận điểm, đạt/không đạt và `reviewDetails` (đáp án đúng + giải thích).
   - Hết giờ: `POST /api/v1/quizzes/attempts/{attemptId}/auto-submit` → sau đó gọi thêm `GET /api/v1/quizzes/attempts/{attemptId}` để lấy `reviewDetails`.

### E. Luồng Chứng Chỉ Số & Thông Báo

- **Chứng chỉ:** Lấy danh sách khóa hoàn thành từ `GET /api/v1/me/enrollments?status=COMPLETED` → Xác thực công khai qua `GET /api/v1/certificates/{uuid}` (fallback `assessmentService.verifyCertificate`) → Tải PDF qua `GET /api/v1/certificates/{uuid}/download`.
- **Thông báo:** Tải danh sách phân trang + `unread-count` → bấm xem chi tiết / đánh dấu đã đọc (`PATCH .../read` hoặc `read-all`) / xóa (`DELETE`).

---

## 4. Plan triển khai cho nền tảng Mobile

> **Định hướng phạm vi (Scope):** Web có 3 portal (Student, Instructor, Admin). Trên Mobile nên tập trung 100% trải nghiệm **Học viên + Public** ở giai đoạn chính (vì Instructor Studio soạn giáo án/Shadow Draft Diff và Admin Console hợp nhất trên desktop); phần giảng viên trả lời Q&A/thông báo nhanh có thể tách thành Phase mở rộng nếu cần.

### Phase 0: Nền tảng & Hạ tầng Mobile (3–4 ngày)

- **Network & Gateway Config:**
  - Cấu hình `API_GATEWAY_URL` theo môi trường (dev/staging/prod), không dùng proxy relative path như Vite; chú ý thiết bị thật/emulator không trỏ `localhost` (Android emulator dùng `10.0.2.2`, thiết bị thật dùng IP LAN hoặc domain HTTPS).
  - Xử lý rewrite URL nội bộ từ backend nếu gặp `http://minio:9000` (tương tự InstructorStudioPage đang replace sang host thực).
- **Auth & Token Storage Adapter:**
  - Thay `localStorage` bằng Secure Storage (Keychain / Keystore / `expo-secure-store`).
  - Viết lại `axiosClientApi` (giữ nguyên logic `X-User-Id`, `X-User-Roles`, `failedQueue`, Refresh Token Rotation); thay `window.dispatchEvent` bằng EventEmitter hoặc Auth Store (Zustand/Redux/Context).
  - Tạo `deviceId` bền vững theo thiết bị (lưu trong Secure Storage/MMKV) để phục vụ Redis Mutex Single Stream.

### Phase 1: Xác thực, Hồ sơ & Điều hướng (4–5 ngày)

- **Màn hình:** Splash (Auto-login + `getMe()`), Login (+ bước MFA OTP cho tài khoản có role đặc biệt), Register (+ bước OTP kích hoạt), Forgot Password (3 bước Request → OTP → Reset).
- **Hồ sơ & Bảo mật:**
  - Xem/cập nhật thông tin (`PATCH /api/v1/users/me`), Đổi mật khẩu (`POST /api/v1/users/me/change-password`).
  - Upload Avatar từ Camera/Gallery: xin Pre-signed URL → PUT binary file → fallback Multipart `/users/me/avatar` → `PATCH /users/me`.
- **Lưu ý Web → Mobile:** Bỏ checkbox giả lập `humanVerified` của web hoặc thay bằng rate-limit/Turnstile nếu backend yêu cầu; dùng `resolveAvatarUrl` chuẩn hóa URL ảnh.

### Phase 2: Khám phá Khóa học & Ghi danh (4–5 ngày)

- **Màn hình:** Home/Explore (Danh mục ngang từ `getCategories`, Tìm kiếm + Filter sheet cho `level`, `isFree`, `sort` + Infinite Scroll trên `GET /api/v1/courses`).
- **Course Detail:**
  - Tab Tổng quan, Đề cương (hiển thị bài học thử `isFreePreview`), Đánh giá (`reviews/summary` + danh sách reviews + tạo/sửa/xóa `reviews/me`).
  - CTA 1-click Enroll (`POST /api/v1/courses/{courseId}/enroll`) hoặc "Tiếp tục học" nếu đã ghi danh.

### Phase 3: Phòng Học VOD, Offline Sync & Q&A (7–10 ngày — Trọng tâm kỹ thuật)

- **Course Curriculum & Progress:** Tải `getCourseById` + `getChapterQuizzes` + `getCourseProgress`, render cây chương/bài theo rule `isSequential`.
- **Native Video Player & Single Stream:**
  - Hỗ trợ cả MinIO stream URL (ExoPlayer / AVPlayer / `react-native-video`) lẫn YouTube (nhúng player hoặc WebView).
  - Gọi `createPlaybackSession` trước khi phát; xử lý modal/alert khi gặp `409 Conflict`.
  - **Lifecycle Mobile rất quan trọng:** Dừng timer Heartbeat 10s khi app xuống background hoặc user pause video (trừ khi bật Picture-in-Picture/audio background), flush tiến độ khi app inactive/background.
  - Theo dõi mốc >= 90% để tự gọi `completeLesson`.
- **Offline Progress Queue:**
  - Dùng SQLite/MMKV + lắng nghe trạng thái mạng (NetInfo) và AppState (`active`) để tự động gọi `POST /api/v1/courses/progress/sync` (batch tối đa 50 items).
- **Tab Tài liệu, Ghi chú & Q&A:**
  - Attachments: tải/mở PDF/tài liệu bằng native viewer.
  - Notes: lưu cục bộ theo `courseId` (như web hiện tại) kèm tap-to-seek timestamp.
  - Q&A: danh sách thread, tạo câu hỏi tự động lấy `currentTime` làm `videoTimestampSeconds`, trả lời & resolve thread.
  - *(Khuyến nghị bổ sung)*: Hiển thị tab "Thông báo khóa học" gọi `GET /api/v1/courses/{courseId}/announcements` (backend + `community-service.js` đã có sẵn).

### Phase 4: Phòng Thi Trắc Nghiệm (Quiz Room) (5–6 ngày)

- **Màn hình:** Quiz Overview (kèm Drawer/Sheet Lịch sử các lần thi `getQuizAttemptsHistory`), Màn hình làm bài (Timer đếm ngược, thanh tiến độ & Question Matrix sheet, Flag câu hỏi).
- **Kỹ thuật:**
  - Hỗ trợ `SINGLE_CHOICE`, `MULTIPLE_CHOICE`, `TRUE_FALSE`.
  - Gọi `saveDraftAnswer` mỗi lần chọn (debounce nhẹ nếu bấm nhanh), xử lý khóa nút Back hệ thống bằng confirm dialog khi đang thi.
  - Tự động gọi `autoSubmitQuiz` + `getAttemptDetail` khi đồng hồ về 00:00.
  - Màn kết quả (Verdict) & chế độ Review từng câu kèm giải thích (`explanation`).

### Phase 5: Dashboard Học viên, Chứng chỉ số & Thông báo (4–5 ngày)

- **Student Dashboard:** KPI cá nhân + danh sách khóa học đã ghi danh (`getMyEnrollments`), tìm kiếm/lọc theo trạng thái (`in_progress` / `completed`), modal chi tiết tiến độ (`getCourseProgress`).
- **Chứng chỉ số & Xác thực:**
  - Kho chứng chỉ + màn hình quét QR/nhập mã xác thực (`getCertificateByUuid` → fallback `assessmentService.verifyCertificate`).
  - Tải & chia sẻ PDF (`GET /api/v1/certificates/{uuid}/download` kèm Bearer token → lưu vào cache filesystem rồi mở Share Sheet / PDF Reader).
- **Notification Center:**
  - Chuông thông báo + badge `unread-count`, lọc theo tab (`COURSE`, `ENROLLMENT`, `ASSESSMENT`, `COMMUNITY`, `SYSTEM`), mark read / mark all read / delete.
  - *(Mở rộng)*: Gắn Polling hoặc Push Notification (FCM/APNs) nếu backend bổ sung đăng ký device token.

### Phase 6: Kiểm thử & Tối ưu (3–4 ngày)

Test các edge case đặc thù từ backend:

- Token Rotation khi gọi song song nhiều API.
- `409` Single Stream giữa Web và Mobile cùng lúc.
- Mất mạng giữa chừng khi học & khi đang làm Quiz.
- Tải file/PDF qua endpoint có Auth.
- Khóa tuần tự bài học (`isSequential`).

---

> Có thể đào sâu thêm: Request/Response JSON schema của từng nhóm API để đội Mobile tạo DTO/Models, hoặc thiết kế chi tiết state & luồng offline sync / single-stream cho Mobile.
