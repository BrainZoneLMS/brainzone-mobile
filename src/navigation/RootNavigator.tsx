import {
  createNavigationContainerRef,
  DefaultTheme,
  NavigationContainer,
} from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React, { useEffect, useRef } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { QuizListScreen } from '../screens/assessment/QuizListScreen';
import { QuizScreen } from '../screens/assessment/QuizScreen';
import { AuthScreen } from '../screens/auth/AuthScreen';
import { CourseDetailScreen } from '../screens/courses/CourseDetailScreen';
import { CoursesScreen } from '../screens/courses/CoursesScreen';
import { HomeGuestScreen } from '../screens/guest/HomeGuestScreen';
import { LearningScreen } from '../screens/learning/LearningScreen';
import { UseCasesScreen } from '../screens/reference/UseCasesScreen';
import { NotificationsScreen } from '../screens/student/NotificationsScreen';
import { COLORS } from '../theme/tokens';
import { StudentTabNavigator } from './StudentTabNavigator';
import { RootStackParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();
const navigationRef = createNavigationContainerRef<RootStackParamList>();
const GUEST_ACCESSIBLE_ROUTES = new Set([
  'HomeGuest',
  'Auth',
  'CoursesCatalog',
  'CourseDetail',
  'UseCases',
]);

const AppTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: COLORS.white,
  },
};

export const RootNavigator: React.FC = () => {
  const { isAuthenticated, isHydrating } = useAuth();
  const prevAuthRef = useRef(isAuthenticated);

  useEffect(() => {
    const wasAuthenticated = prevAuthRef.current;
    prevAuthRef.current = isAuthenticated;

    if (wasAuthenticated && !isAuthenticated && navigationRef.isReady()) {
      const currentRoute = navigationRef.getCurrentRoute()?.name;
      if (currentRoute && !GUEST_ACCESSIBLE_ROUTES.has(currentRoute)) {
        navigationRef.reset({
          index: 0,
          routes: [{ name: 'HomeGuest' }],
        });
      }
    }
  }, [isAuthenticated]);

  if (isHydrating) {
    return (
      <View style={styles.splash}>
        <ActivityIndicator size="large" color={COLORS.red500} />
      </View>
    );
  }

  return (
    <NavigationContainer ref={navigationRef} theme={AppTheme}>
      <Stack.Navigator
        initialRouteName={isAuthenticated ? 'StudentTabs' : 'HomeGuest'}
        screenOptions={{ headerShown: false }}
      >
        <Stack.Screen name="HomeGuest" component={HomeGuestScreen} />
        <Stack.Screen name="Auth" component={AuthScreen} />
        <Stack.Screen name="CoursesCatalog" component={CoursesScreen} />
        <Stack.Screen name="StudentTabs" component={StudentTabNavigator} />
        <Stack.Screen name="CourseDetail" component={CourseDetailScreen} />
        <Stack.Screen name="Learning" component={LearningScreen} />
        <Stack.Screen name="QuizList" component={QuizListScreen} />
        <Stack.Screen name="Quiz" component={QuizScreen} />
        <Stack.Screen name="Notifications" component={NotificationsScreen} />
        <Stack.Screen name="UseCases" component={UseCasesScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
};

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
