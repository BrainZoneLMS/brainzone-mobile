import { RootStackParamList } from '../navigation/types';

export interface UseCaseActor {
  id: 'guest' | 'common' | 'student';
  title: string;
  subtitle: string;
  targets: string[];
  accentRed?: boolean;
}

export interface UseCaseItem {
  code: string;
  name: string;
  description: string;
  screenLabel: string;
  targetRoute?: keyof RootStackParamList;
  targetParams?: Record<string, string>;
  isBackground?: boolean;
}

export const USE_CASE_ACTORS: UseCaseActor[] = [
  {
    id: 'guest',
    title: 'Khách vãng lai',
    subtitle: 'Chưa đăng nhập, truy cập từ Mobile Guest Mode — UC-GUEST-01..04',
    targets: ['HomeGuestScreen', 'CoursesScreen', 'CourseDetailScreen', 'AuthScreen'],
  },
  {
    id: 'common',
    title: 'Người dùng đã xác thực',
    subtitle: 'Áp dụng chung cho tài khoản đã đăng nhập — UC-COM-01..06',
    targets: ['AuthScreen', 'DashboardScreen', 'ProfileScreen'],
  },
  {
    id: 'student',
    title: 'Học viên (Student)',
    subtitle: 'Vai trò chính trên Mobile — UC-STU-01..10',
    targets: ['CourseDetailScreen', 'LearningScreen', 'ProgressScreen', 'CertificatesScreen'],
    accentRed: true,
  },
];

export const GUEST_USE_CASES: UseCaseItem[] = [
  {
    code: 'UC-GUEST-01',
    name: 'Khám phá & Tìm kiếm khóa học',
    description:
      'Tìm kiếm theo từ khóa, lọc khóa học theo danh mục chủ đề, độ khó, sắp xếp theo đánh giá/mới nhất.',
    screenLabel: 'CoursesScreen',
    targetRoute: 'CoursesCatalog',
  },
  {
    code: 'UC-GUEST-02',
    name: 'Xem chi tiết & Học thử bài giảng',
    description:
      'Xem trang giới thiệu khóa học, đề cương chương mục/bài học, thông tin giảng viên, video trailer và học thử bài học mẫu miễn phí (Free Preview).',
    screenLabel: 'CourseDetailScreen',
    targetRoute: 'CourseDetail',
    targetParams: { courseId: 'python' },
  },
  {
    code: 'UC-GUEST-03',
    name: 'Đăng ký tài khoản mới',
    description:
      'Điền thông tin đăng ký tài khoản Học viên (STUDENT), nhận email kích hoạt tài khoản từ hệ thống.',
    screenLabel: 'AuthScreen · Đăng ký',
    targetRoute: 'Auth',
    targetParams: { initialTab: 'register' },
  },
  {
    code: 'UC-GUEST-04',
    name: 'Yêu cầu khôi phục mật khẩu',
    description:
      'Gửi yêu cầu quên mật khẩu qua Email, nhận mã xác thực/liên kết đặt lại mật khẩu an toàn.',
    screenLabel: 'AuthScreen · Quên mật khẩu',
    targetRoute: 'Auth',
    targetParams: { initialTab: 'login', initialSubView: 'forgot' },
  },
];

export const COMMON_USE_CASES: UseCaseItem[] = [
  {
    code: 'UC-COM-01',
    name: 'Đăng nhập hệ thống',
    description:
      'Xác thực thông tin tài khoản qua Email/Mật khẩu và nhận cặp JWT Token (Access/Refresh Token) để duy trì phiên làm việc.',
    screenLabel: 'AuthScreen · Đăng nhập',
    targetRoute: 'Auth',
  },
  {
    code: 'UC-COM-02',
    name: 'Gia hạn phiên làm việc',
    description:
      'Tự động làm mới Access Token bằng Refresh Token (Token Rotation) khi Access Token hết hạn mà không làm gián đoạn trải nghiệm người dùng.',
    screenLabel: 'Xử lý nền (src/api/client.ts)',
    isBackground: true,
  },
  {
    code: 'UC-COM-03',
    name: 'Đăng xuất khỏi hệ thống',
    description:
      'Hủy phiên làm việc hiện tại, thu hồi Access/Refresh Token và xóa SecureStore.',
    screenLabel: 'ProfileScreen · Đăng xuất',
    targetRoute: 'StudentTabs',
  },
  {
    code: 'UC-COM-04',
    name: 'Quản lý hồ sơ cá nhân',
    description:
      'Xem và cập nhật thông tin cá nhân (Họ tên, ảnh đại diện avatar, số điện thoại).',
    screenLabel: 'ProfileScreen',
    targetRoute: 'StudentTabs',
  },
  {
    code: 'UC-COM-05',
    name: 'Đổi mật khẩu tài khoản',
    description: 'Nhập mật khẩu hiện tại và thiết lập mật khẩu mới đảm bảo tiêu chuẩn an toàn.',
    screenLabel: 'ProfileScreen · Đổi mật khẩu',
    targetRoute: 'StudentTabs',
  },
  {
    code: 'UC-COM-06',
    name: 'Quản lý thông báo trong ứng dụng',
    description:
      'Xem danh sách thông báo (In-app Notification Center), đánh dấu đã đọc/chưa đọc.',
    screenLabel: 'NotificationsScreen · Chuông Dashboard',
    targetRoute: 'Notifications',
  },
];

export const STUDENT_USE_CASES: UseCaseItem[] = [
  {
    code: 'UC-STU-01',
    name: 'Ghi danh khóa học',
    description:
      'Thực hiện ghi danh (1-click enroll) vào khóa học đã xuất bản để mở quyền truy cập học liệu chính thức.',
    screenLabel: 'CourseDetailScreen · Mua khoá học',
    targetRoute: 'CourseDetail',
    targetParams: { courseId: 'python' },
  },
  {
    code: 'UC-STU-02',
    name: 'Xem bài giảng (Video/Reading) & Tài liệu',
    description:
      'Xem video VOD/YouTube, ghi chú Markdown và xem/tải tài liệu đính kèm (Slide, PDF).',
    screenLabel: 'LearningScreen',
    targetRoute: 'Learning',
    targetParams: { courseId: 'python' },
  },
  {
    code: 'UC-STU-03',
    name: 'Đồng bộ tiến độ xem đa nền tảng',
    description:
      'Lưu mốc thời gian đang xem, gửi heartbeat 10s và thực thi Single Active Stream (409) chống chia sẻ tài khoản.',
    screenLabel: 'LearningScreen · Video Stage',
    targetRoute: 'Learning',
    targetParams: { courseId: 'python' },
  },
  {
    code: 'UC-STU-04',
    name: 'Học tập theo mở khóa tuần tự',
    description:
      'Điều hướng học bài theo lộ trình bắt buộc (chỉ mở bài tiếp theo khi bài hiện tại đạt >= 90% hoặc pass quiz).',
    screenLabel: 'CourseDetailScreen · Chương trình học',
    targetRoute: 'CourseDetail',
    targetParams: { courseId: 'python' },
  },
  {
    code: 'UC-STU-05',
    name: 'Hỏi đáp & Thảo luận dưới bài học',
    description:
      'Đặt câu hỏi thắc mắc (gắn mốc video timestamp) hoặc phản hồi bình luận lồng nhau ngay dưới bài học.',
    screenLabel: 'LearningScreen · Tab Hỏi đáp',
    targetRoute: 'Learning',
    targetParams: { courseId: 'python' },
  },
  {
    code: 'UC-STU-06',
    name: 'Đánh giá & Nhận xét khóa học',
    description:
      'Gửi chấm điểm sao (1–5 sao) và viết nhận xét cảm nhận đối với khóa học đã ghi danh.',
    screenLabel: 'CourseDetailScreen · Tab Đánh giá',
    targetRoute: 'CourseDetail',
    targetParams: { courseId: 'python' },
  },
  {
    code: 'UC-STU-07',
    name: 'Làm bài kiểm tra trắc nghiệm (Quiz)',
    description:
      'Quiz có đồng hồ đếm ngược, chọn đáp án, chuyển câu, nộp bài và hiển thị kết quả tức thì.',
    screenLabel: 'QuizScreen',
    targetRoute: 'Quiz',
    targetParams: { quizId: 'python-overview' },
  },
  {
    code: 'UC-STU-08',
    name: 'Làm lại bài kiểm tra & Xem lịch sử',
    description: 'Hiển thị lịch sử điểm và nút làm lại từ Dashboard / Tiến độ.',
    screenLabel: 'ProgressScreen · Lịch sử làm bài',
    targetRoute: 'StudentTabs',
  },
  {
    code: 'UC-STU-09',
    name: 'Theo dõi Dashboard học tập cá nhân',
    description:
      'Xem tổng quan danh sách khóa học đang học, tỷ lệ % hoàn thành từng khóa, tổng thời lượng và bảng điểm.',
    screenLabel: 'DashboardScreen / ProgressScreen',
    targetRoute: 'StudentTabs',
  },
  {
    code: 'UC-STU-10',
    name: 'Nhận & Tải Giấy chứng nhận',
    description:
      'Khi hoàn thành 100% video và đạt toàn bộ quiz, nhận Chứng chỉ hoàn thành (UUID) để tải về.',
    screenLabel: 'CertificatesScreen',
    targetRoute: 'StudentTabs',
  },
];
