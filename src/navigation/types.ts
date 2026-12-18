import { NavigatorScreenParams } from '@react-navigation/native';

export type StudentTabParamList = {
  DashboardTab: undefined;
  CoursesTab: { initialCategory?: string; categoryId?: string } | undefined;
  ProgressTab: undefined;
  CertificatesTab: undefined;
  ProfileTab: undefined;
};

export type RootStackParamList = {
  HomeGuest: undefined;
  Auth:
    | {
        initialTab?: 'login' | 'register';
        initialSubView?: 'form' | 'forgot';
        initialEmail?: string;
      }
    | undefined;
  CoursesCatalog: { initialCategory?: string; categoryId?: string } | undefined;
  StudentTabs: NavigatorScreenParams<StudentTabParamList> | undefined;
  CourseDetail: { courseId: string };
  Learning: { courseId: string; lessonId?: string; preview?: boolean };
  QuizList: undefined;
  Quiz: { quizId?: string; courseId?: string; chapterId?: string };
  Notifications: undefined;
  UseCases: undefined;
};
