# BrainZone Mobile — Agent Workspace Rules

> Quy tắc bắt buộc cho toàn bộ AI Agent làm việc trong repository `brainzone-mobile`.

## 1. Phạm vi nghiệp vụ (Scope Boundary)
- Chỉ triển khai và bảo trì các màn hình, luồng dữ liệu, API thuộc quyền **Khách vãng lai (`UC-GUEST-01..04`)**, **Người dùng xác thực dùng chung (`UC-COM-01..06`)** và **Học viên (`UC-STU-01..10`)**.
- **KHÔNG** tạo màn hình, component, API call hay state cho `ROLE_INSTRUCTOR` (Instructor Studio, Shadow Draft, Question Bank CRUD) và `ROLE_ADMIN` (Admin Console, Audit Logs, Category CRUD, User Moderation).

## 2. Quy chuẩn công nghệ React Native
- **100% React Native Native Components**: Chỉ dùng `View`, `Text`, `ScrollView`, `FlatList`, `Pressable`, `TouchableOpacity`, `TextInput`, `Modal`, `SafeAreaView`, `react-native-svg`.
- **CẤM HTML/DOM**: Tuyệt đối không dùng thẻ HTML (`div`, `span`, `a`, `button`, `input`, `form`, `details`), không dùng `document`, `window`, `localStorage`, `sessionStorage`, hoặc file `.html`/`.css` trong `src/`.
- **CSS thuần (Plain React Native StyleSheet)**: Dùng `StyleSheet.create(...)` và token từ `src/theme/tokens.ts`. **CẤM** dùng Tailwind CSS, NativeWind (`className`), Styled Components, hay CSS-in-JS ngoài chuẩn `StyleSheet`.

## 3. Quy tắc tách lớp & đặt file (Chống chạy lung tung)
- **Screens** (`src/screens/<feature>/*Screen.tsx`): Chỉ xử lý bố cục màn hình và kết nối hook/context; tách style riêng ra `*Screen.styles.ts`.
- **Components** (`src/components/<domain>/*.tsx`): Component dùng lại, không chứa logic gọi API trực tiếp nếu không cần thiết.
- **API Layer** (`src/api/*.ts`): Toàn bộ endpoint nằm ở `src/api/endpoints.ts`; mọi HTTP call phải đi qua `src/api/client.ts` (trừ Direct PUT lên MinIO Pre-signed URL).
- **Storage** (`src/storage/*.ts`): Token dùng `SecureStore`, `deviceId` và hàng đợi offline tách file riêng.
- **Mock/Demo Data** (`src/data/*.ts`): Tách riêng khỏi UI để dễ thay thế bằng dữ liệu API thật.

## 4. Quy tắc tra cứu nhanh trước khi sửa code
1. Tra `INDEX.md` để xác định đúng màn hình, API service, use-case và file styles liên quan.
2. Kiểm tra `doc/APP.md` và `doc/api-architecture-and-mobile-plan.md` (chỉ phần Guest & Student) khi cần đối chiếu nghiệp vụ.
3. Sau khi sửa code, luôn chạy `npx tsc --noEmit` để đảm bảo không lỗi type.
