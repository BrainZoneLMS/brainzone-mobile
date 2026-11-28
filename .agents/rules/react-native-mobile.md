# React Native Mobile Architecture & Coding Rules

Quy tắc chi tiết khi phát triển hoặc sửa lỗi trong `src/`:

## 1. Cấu trúc thư mục bắt buộc
- `src/theme/` — Design tokens (`tokens.ts`) và style dùng chung (`commonStyles.ts`).
- `src/types/` — TypeScript DTOs & domain types (`auth.ts`, `course.ts`, `enrollment.ts`, `quiz.ts`, `community.ts`, `notification.ts`).
- `src/config/` — Cấu hình URL Gateway theo môi trường (`env.ts`).
- `src/storage/` — Lưu trữ an toàn token, `deviceId`, offline progress queue & ghi chú local.
- `src/api/` — Axios client (`client.ts`), endpoints (`endpoints.ts`), và 6 service theo microservice (`authApi.ts`, `courseApi.ts`, `enrollmentApi.ts`, `assessmentApi.ts`, `communityApi.ts`, `notificationApi.ts`).
- `src/context/` — `AuthContext`, `NotificationContext`, `ToastContext`.
- `src/navigation/` — React Navigation (`RootNavigator`, `StudentTabNavigator`, `types.ts`).
- `src/components/` — Pure RN components (`common/`, `navigation/`, `course/`, `auth/`, `notifications/`).
- `src/screens/` — 13 màn hình chia theo nhóm nghiệp vụ (`guest/`, `auth/`, `courses/`, `learning/`, `assessment/`, `student/`, `reference/`). Mỗi màn hình gồm `<Name>Screen.tsx` và `<Name>Screen.styles.ts`.

## 2. Quy chuẩn StyleSheet thuần (No Tailwind)
- Mọi màu sắc, spacing, radius, font size lấy từ `src/theme/tokens.ts` (`COLORS`, `SPACING`, `RADIUS`, `TYPOGRAPHY`, `SHADOWS`).
- Không hardcode lặp lại mã màu thương hiệu (`#E5382E`, `#17171C`, `#6E6E7A`, `#ECECF1`) ở nhiều màn hình; tham chiếu qua `COLORS`.
- Không dùng `className`, `tw`, `styled`, hoặc CSS stylesheet web.
- Touch target tối thiểu `44x44` điểm ảnh cho nút bấm và icon tương tác.

## 3. Quy chuẩn API & Token
- Mọi request có xác thực đi qua `apiClient` (`src/api/client.ts`), tự động gắn `Authorization`, `X-User-Id`, `X-User-Roles` và xử lý Refresh Token Rotation khi gặp `401`.
- Upload avatar trực tiếp lên MinIO qua `PUT <presignedUploadUrl>` **không** gửi header `Authorization`.
- Phát video bài học cần gửi `deviceId` qua `playback-session` và xử lý `409 Conflict` (Single Active Stream).
- Không tự ý thêm endpoint Admin hoặc Instructor vào `src/api/`.

## 4. Đồng bộ tài liệu
- Khi thêm màn hình, đổi route, hoặc gắn API mới cho màn hình, bắt buộc cập nhật `INDEX.md` và `README.md`.
