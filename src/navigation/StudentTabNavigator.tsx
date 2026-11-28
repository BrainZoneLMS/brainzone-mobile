import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import React from 'react';
import { StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppIcon } from '../components/common/AppIcon';
import { CertificatesScreen } from '../screens/student/CertificatesScreen';
import { DashboardScreen } from '../screens/student/DashboardScreen';
import { ProfileScreen } from '../screens/student/ProfileScreen';
import { ProgressScreen } from '../screens/student/ProgressScreen';
import { CoursesScreen } from '../screens/courses/CoursesScreen';
import { COLORS } from '../theme/tokens';
import { StudentTabParamList } from './types';

const Tab = createBottomTabNavigator<StudentTabParamList>();

export const StudentTabNavigator: React.FC = () => {
  const insets = useSafeAreaInsets();

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: COLORS.red500,
        tabBarInactiveTintColor: COLORS.ink300,
        tabBarLabelStyle: styles.tabLabel,
        tabBarStyle: [
          styles.tabBar,
          {
            height: 58 + insets.bottom,
            paddingBottom: Math.max(insets.bottom, 8),
          },
        ],
      }}
    >
      <Tab.Screen
        name="DashboardTab"
        component={DashboardScreen}
        options={{
          title: 'Trang chủ',
          tabBarIcon: ({ color }) => <AppIcon name="home" size={22} color={color} />,
        }}
      />
      <Tab.Screen
        name="CoursesTab"
        component={CoursesScreen}
        options={{
          title: 'Khoá học',
          tabBarIcon: ({ color }) => <AppIcon name="courses" size={22} color={color} />,
        }}
      />
      <Tab.Screen
        name="ProgressTab"
        component={ProgressScreen}
        options={{
          title: 'Tiến độ',
          tabBarIcon: ({ color }) => <AppIcon name="progress" size={22} color={color} />,
        }}
      />
      <Tab.Screen
        name="CertificatesTab"
        component={CertificatesScreen}
        options={{
          title: 'Chứng chỉ',
          tabBarIcon: ({ color }) => <AppIcon name="certificate" size={22} color={color} />,
        }}
      />
      <Tab.Screen
        name="ProfileTab"
        component={ProfileScreen}
        options={{
          title: 'Cài đặt',
          tabBarIcon: ({ color }) => <AppIcon name="settings" size={22} color={color} />,
        }}
      />
    </Tab.Navigator>
  );
};

const styles = StyleSheet.create({
  tabBar: {
    borderTopWidth: 1,
    borderTopColor: COLORS.line200,
    backgroundColor: COLORS.white,
    paddingTop: 6,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
});
