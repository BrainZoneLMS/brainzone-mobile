# BrainZone Mobile (LMS React Native App)

Ứng dụng di động học trực tuyến **BrainZone LMS** được xây dựng bằng **React Native (Expo SDK 52 + TypeScript)** với **100% Native Components & `StyleSheet.create` thuần** (không HTML/DOM, không Tailwind/NativeWind), kết nối trực tiếp tới hệ thống backend microservices thông qua **API Gateway**.

---

## 1. Phạm vi nghiệp vụ (Scope)

Theo quy chuẩn của dự án ([AGENTS.md](AGENTS.md), [INDEX.md](INDEX.md), [doc/APP.md](doc/APP.md)), ứng dụng tập trung vào **Khách vãng lai** và **Học viên**:

- **Khách vãng lai (`UC-GUEST-01..04`)**:
  - Khám phá danh mục & khóa học nổi bật (`HomeGuestScreen`), tìm kiếm debounce, lọc đa tiêu chí & phân trang (`CoursesScreen`).
  - Xem chi tiết khóa học, đề cương, đánh giá và học thử bài giảng `isFreePreview` (`CourseDetailScreen` + `LessonPreviewSheet`).
  - Đăng ký tài khoản kèm OTP 6 số, đăng nhập (hỗ trợ MFA OTP nếu tài khoản yêu cầu) và khôi phục mật khẩu 3 bước OTP (`AuthScreen`).
- **Người dùng xác thực dùng chung (`UC-COM-01..06`)**:
  - Tự động giữ phiên & xoay vòng token khi `401` (`refresh-token` rotation queue).
  - Cập nhật hồ sơ (`fullName`, `userName`, `phoneNumber`, `bio`), đổi ảnh đại diện lên MinIO S3 (Pre-signed URL PUT → fallback multipart), đổi mật khẩu, đăng xuất (`ProfileScreen`).
  - Trung tâm thông báo phân loại (`COURSE`, `ENROLLMENT`, `ASSESSMENT`, `COMMUNITY`, `SYSTEM`), đếm badge chưa đọc, đánh dấu đã đọc & xóa (`NotificationContext`, `NotificationPopoverModal`, `NotificationsScreen`).
- **Học viên (`UC-STU-01..10`)**:
  - Ghi danh 1-click (`enrollCourse`), Dashboard cá nhân (`DashboardScreen`) và Tiến độ học tập (`ProgressScreen`).
  - Phòng học VOD (`LearningScreen`): phát video MinIO (`expo-video`) và YouTube (`WebView`), khóa luồng đơn `409 Conflict` (Single Active Stream Mutex), Heartbeat mỗi 10s, tự hoàn thành ở mốc `>= 90%`, hàng đợi đồng bộ offline (`NetInfo` + `AppState`), tài liệu đính kèm, ghi chú cục bộ theo mốc thời gian, hỏi đáp Q&A 2 cấp và thông báo khóa học.
  - Phòng thi trắc nghiệm (`QuizListScreen`, `QuizScreen`): tổng quan & lịch sử thi, `SINGLE_CHOICE` / `MULTIPLE_CHOICE` / `TRUE_FALSE`, lưu nháp đáp án theo thời gian thực, đếm ngược tự động thu bài (`auto-submit`) và xem giải thích chi tiết.
  - Chứng chỉ số (`CertificatesScreen`): tra cứu & xác thực UUID công khai, tải và chia sẻ bản PDF có `Authorization: Bearer <token>`.

> **Lưu ý phạm vi:** Các phân hệ của **Instructor Studio** (`ROLE_INSTRUCTOR`) và **Admin Console** (`ROLE_ADMIN`) không nằm trong phạm vi ứng dụng di động này.

---

## 2. Công nghệ sử dụng

- **Core**: Expo `~52.0.23`, React `18.3.1`, React Native `0.76.5`, TypeScript `^5.3.3`
- **Navigation**: `@react-navigation/native`, `@react-navigation/native-stack`, `@react-navigation/bottom-tabs`
- **Networking & Storage**: `axios`, `expo-secure-store`, `@react-native-async-storage/async-storage`, `@react-native-community/netinfo`
- **Media, Files & UI**: `expo-video`, `react-native-webview`, `expo-image-picker`, `expo-file-system`, `expo-sharing`, `react-native-svg`, `react-native-safe-area-context`

---

## 3. Kiến trúc thư mục

```text
brainzone-mobile/
├── App.tsx                          # Root providers (SafeArea, Auth, Notification, Toast) & RootNavigator
├── app.json                         # Cấu hình Expo (Android package: com.brainzone.lms)
├── package.json                     # Dependencies & npm scripts
├── tsconfig.json                    # Cấu hình TypeScript
├── start-emulator.bat               # Script khởi động Android Emulator + adb reverse + Metro (port 8088)
├── AGENTS.md                        # Quy tắc bắt buộc cho AI Agent
├── INDEX.md                         # Bản đồ tra cứu nhanh màn hình, API & troubleshooting
├── README.md                        # Tài liệu tổng quan & hướng dẫn chạy dự án
├── doc/                             # Tài liệu đặc tả nghiệp vụ & kiến trúc API
└── src/
    ├── config/
    │   └── env.ts                   # ENV.API_GATEWAY_URL, MINIO_PUBLIC_URL & resolveMediaUrl()
    ├── types/                       # TypeScript interfaces (auth, course, enrollment, quiz, community, notification)
    ├── theme/
    │   ├── tokens.ts                # Design tokens (màu sắc, spacing, radius, font, shadow)
    │   └── commonStyles.ts          # StyleSheet dùng chung
    ├── storage/
    │   ├── tokenStorage.ts          # Lưu accessToken/refreshToken qua SecureStore & user profile
    │   ├── deviceStorage.ts         # Sinh & lưu deviceId bền vững cho Single Active Stream Mutex
    │   └── offlineQueueStorage.ts   # Hàng đợi tiến độ offline (tối đa 50 items/batch) & ghi chú khóa học
    ├── api/
    │   ├── endpoints.ts             # Khai báo tập trung toàn bộ endpoint /api/v1/*
    │   ├── client.ts                # Single gatewayClient, interceptor JWT/X-User-Id/X-User-Roles & 401 refresh queue
    │   ├── mappers.ts               # Unwrap ApiResponse/Spring Page, fallback 404/405 & chuẩn hóa DTO
    │   ├── authApi.ts               # Auth, OTP, Profile & MinIO Avatar upload
    │   ├── courseApi.ts             # Categories, Courses, Preview Lesson, Chapter Quizzes, Lesson Detail
    │   ├── enrollmentApi.ts         # Enroll, Progress, Playback Session, Heartbeat, Complete, Sync, Certificates
    │   ├── assessmentApi.ts         # Quiz Overview, Start, Draft Answer, Submit, Auto-submit, Attempts, Verify Cert
    │   ├── communityApi.ts          # Reviews & Rating Summary, Lesson Q&A Threads/Answers, Announcements
    │   └── notificationApi.ts       # Notifications List, Unread Count, Read/Read-All, Delete
    ├── utils/
    │   └── studentStats.ts          # Tính KPI học tập & tổng hợp lịch sử quiz theo khóa đã ghi danh
    ├── context/
    │   ├── AuthContext.tsx          # Quản lý phiên đăng nhập, OTP, MFA, profile & avatar
    │   ├── NotificationContext.tsx  # Đồng bộ danh sách thông báo & unreadCount theo trạng thái đăng nhập
    │   └── ToastContext.tsx         # Hiển thị toast toàn cục
    ├── navigation/
    │   ├── types.ts                 # RootStackParamList & StudentTabParamList
    │   ├── RootNavigator.tsx        # Stack điều hướng chính & Splash auto-login
    │   └── StudentTabNavigator.tsx  # Bottom Tab 5 mục (Trang chủ, Khoá học, Tiến độ, Chứng chỉ, Cài đặt)
    ├── components/
    │   ├── common/                  # Accordion, AppButton, AppIcon, AppInput, CourseThumb, EmptyState, SegmentedTabs, Tag/Avatar, TopBar
    │   ├── course/                  # CourseCard, LessonPreviewSheet
    │   ├── navigation/              # GuestDrawerModal
    │   └── notifications/           # NotificationPopoverModal
    ├── data/
    │   └── useCasesData.ts          # Dữ liệu sơ đồ tham chiếu Use Case cho UseCasesScreen
    └── screens/                     # 13 màn hình (tách riêng *.tsx và *.styles.ts)
        ├── guest/HomeGuestScreen.tsx
        ├── auth/AuthScreen.tsx
        ├── courses/{CoursesScreen,CourseDetailScreen}.tsx
        ├── learning/LearningScreen.tsx
        ├── assessment/{QuizListScreen,QuizScreen}.tsx
        ├── student/{DashboardScreen,ProgressScreen,CertificatesScreen,NotificationsScreen,ProfileScreen}.tsx
        └── reference/UseCasesScreen.tsx
```

---

## 4. Kiến trúc kết nối API

### 4.1. Lớp mạng cốt lõi ([client.ts](src/api/client.ts) & [env.ts](src/config/env.ts))
- **Single API Gateway**: Toàn bộ service gọi qua `apiClient` (`gatewayClient`) trỏ về `ENV.API_GATEWAY_URL` (trừ bước `PUT` trực tiếp lên MinIO Pre-signed URL không kèm header `Authorization`).
- **Identity & Auth Headers**: Request Interceptor tự động đính kèm `Authorization: Bearer <accessToken>`, `X-User-Id` (UUID) và `X-User-Roles` (trích xuất từ `user` hoặc giải mã payload JWT).
- **Token Rotation Queue**: Khi gặp `401` trên các API bảo vệ, request được đưa vào `failedQueue`, gọi `POST /api/v1/auth/refresh-token` một lần duy nhất (`isRefreshing`), lưu token mới và phát lại toàn bộ hàng đợi; nếu refresh thất bại sẽ xóa phiên và quay về trạng thái chưa đăng nhập.
- **Chuẩn hóa Media & DTO**:
  - `resolveMediaUrl()` trong [env.ts](src/config/env.ts) tự động đổi host nội bộ `http://minio:9000`, `http://localhost:9000` (trên Android Emulator) và key `avatars/...` sang `ENV.MINIO_PUBLIC_URL`.
  - [mappers.ts](src/api/mappers.ts) chuẩn hóa `ApiResponse<T>` / Spring `Page<T>` về các model trong `src/types/` và chỉ fallback sang endpoint dự phòng khi gặp `404` hoặc `405`.

### 4.2. Ánh xạ API theo chức năng

| Service | Màn hình / Context sử dụng | Nghiệp vụ chính |
|---|---|---|
| `authApi.ts` | `AuthContext`, `AuthScreen`, `ProfileScreen` | Đăng nhập, MFA OTP, Đăng ký + OTP, Quên/Đặt lại MK + OTP, Hồ sơ `GET/PATCH /users/me`, Đổi MK, Upload Avatar (MinIO Pre-signed PUT / Multipart) |
| `courseApi.ts` | `HomeGuestScreen`, `CoursesScreen`, `CourseDetailScreen`, `LessonPreviewSheet`, `LearningScreen`, `QuizListScreen` | Danh mục, Tìm kiếm/Lọc/Phân trang khóa học, Chi tiết đề cương, Học thử `preview-lessons`, Quiz theo chương, Chi tiết/Video bài học |
| `enrollmentApi.ts` | `CourseDetailScreen`, `DashboardScreen`, `ProgressScreen`, `LearningScreen`, `CertificatesScreen`, `ProfileScreen` | Ghi danh 1-click, Danh sách khóa đã ghi danh, Tiến độ khóa học (`isSequential`), `playback-session` (`409` Mutex), `heartbeat` 10s, `complete`, `progress/sync`, Chi tiết & Tải PDF chứng chỉ |
| `assessmentApi.ts` | `QuizListScreen`, `QuizScreen`, `DashboardScreen`, `ProgressScreen`, `CertificatesScreen` | Tổng quan quiz, Bắt đầu thi (`start`), Lưu nháp (`PUT .../answers`), Nộp bài / Tự thu bài (`auto-submit` + `getAttemptDetail`), Lịch sử thi, Xác thực chứng chỉ |
| `communityApi.ts` | `CourseDetailScreen`, `LearningScreen` | Điểm trung bình & phân bổ sao, Danh sách & CRUD đánh giá của học viên, Q&A theo bài học gắn `videoTimestampSeconds`, Thông báo khóa học |
| `notificationApi.ts` | `NotificationContext`, `NotificationPopoverModal`, `NotificationsScreen` | Lấy thông báo & `unread-count`, Lọc theo trạng thái/loại, Đánh dấu đã đọc 1 mục / tất cả, Xóa thông báo |

---

## 5. Cài đặt & Chạy ứng dụng

### 5.1. Yêu cầu môi trường & Cấu hình `.env`
Đảm bảo API Gateway đang chạy ở cổng `8080` và MinIO ở cổng `9000`.

- **Android Emulator**: Mặc định dùng `http://10.0.2.2:8080` và `http://10.0.2.2:9000` (không cần cấu hình thêm).
- **iOS Simulator**: Mặc định dùng `http://localhost:8080` và `http://localhost:9000`.
- **Thiết bị thật (Expo Go qua Wi-Fi)**: Tạo file `.env` tại thư mục gốc và trỏ về IP LAN máy chủ:
  ```env
  EXPO_PUBLIC_API_GATEWAY_URL=http://192.168.x.x:8080
  EXPO_PUBLIC_MINIO_PUBLIC_URL=http://192.168.x.x:9000
  EXPO_PUBLIC_MINIO_BUCKET=lms-docs
  ```

### 5.2. Cài đặt & Kiểm tra TypeScript

```bash
# 1. Cài đặt dependencies
npm install

# 2. Kiểm tra kiểu TypeScript
npm run typecheck
```

### 5.3. Khởi chạy trên Android Emulator / Thiết bị thật

- **Cách 1 — Dùng script tự động cho Android Emulator (Windows PowerShell)**:
  ```powershell
  .\start-emulator.bat
  ```
  *(Tự đặt `ANDROID_HOME`, khởi động AVD `medium_phone`, chạy `adb reverse tcp:8088 tcp:8088` và mở Metro Bundler ở cổng `8088`.)*

- **Cách 2 — Chạy qua Expo CLI**:
  ```bash
  npx expo start -c
  ```
  - Nhấn **`a`** để mở trên **Android Emulator** (cần set `ANDROID_HOME` và có AVD hoặc thiết bị USB Debugging đang kết nối).
  - Nhấn **`i`** để mở trên **iOS Simulator**.
  - Hoặc quét mã QR bằng **Expo Go** trên điện thoại thật.

> **Lưu ý khi phát video YouTube trên Mobile:** `LearningScreen` sử dụng `WebView` nhúng `https://www.youtube-nocookie.com/embed/...` kèm header `Referer: https://com.brainzone.lms` (khớp với `app.json`) để tránh lỗi cấu hình `Error 153` của YouTube trên thiết bị di động.
