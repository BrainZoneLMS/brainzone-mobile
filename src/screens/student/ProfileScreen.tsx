import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import {
  CommonActions,
  CompositeNavigationProp,
  useFocusEffect,
  useNavigation,
} from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import * as ImagePicker from 'expo-image-picker';
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { enrollmentApi } from '../../api/enrollmentApi';
import { extractErrorMessage, getInitials } from '../../api/mappers';
import { Accordion } from '../../components/common/Accordion';
import { AppButton } from '../../components/common/AppButton';
import { AppIcon } from '../../components/common/AppIcon';
import { AppInput } from '../../components/common/AppInput';
import { ConfirmModal } from '../../components/common/ConfirmModal';
import { Avatar, Tag } from '../../components/common/Tag';
import { TopBar } from '../../components/common/TopBar';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { RootStackParamList, StudentTabParamList } from '../../navigation/types';
import { commonStyles } from '../../theme/commonStyles';
import { COLORS } from '../../theme/tokens';
import { EnrollmentItem } from '../../types/enrollment';
import { styles } from './ProfileScreen.styles';

type NavProp = CompositeNavigationProp<
  BottomTabNavigationProp<StudentTabParamList, 'ProfileTab'>,
  NativeStackNavigationProp<RootStackParamList>
>;

export const ProfileScreen: React.FC = () => {
  const navigation = useNavigation<NavProp>();
  const { user, updateProfile, uploadAvatar, changePassword, logout } = useAuth();
  const { showToast } = useToast();

  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [userName, setUserName] = useState(user?.userName ?? '');
  const [phoneNumber, setPhoneNumber] = useState(user?.phoneNumber ?? '');
  const [bio, setBio] = useState(user?.bio ?? '');

  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const [passwordOpen, setPasswordOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changingPwd, setChangingPwd] = useState(false);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const [enrollments, setEnrollments] = useState<EnrollmentItem[]>([]);

  useEffect(() => {
    if (user) {
      setFullName(user.fullName ?? '');
      setUserName(user.userName ?? '');
      setPhoneNumber(user.phoneNumber ?? '');
      setBio(user.bio ?? '');
    }
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      if (user) {
        enrollmentApi
          .getMyEnrollments({ size: 20 })
          .then((page) => {
            if (active) setEnrollments(page.items);
          })
          .catch(() => {});
      }
      return () => {
        active = false;
      };
    }, [user]),
  );

  const handlePickAvatar = async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        Alert.alert('Quyền truy cập', 'Vui lòng cấp quyền thư viện ảnh để đổi ảnh đại diện.');
        return;
      }
      const picked = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.85,
      });
      if (picked.canceled || !picked.assets?.[0]) return;
      const asset = picked.assets[0];
      setUploadingAvatar(true);
      await uploadAvatar({
        uri: asset.uri,
        name: asset.fileName || `avatar-${Date.now()}.jpg`,
        type: asset.mimeType || 'image/jpeg',
      });
      showToast('Đã cập nhật ảnh đại diện.');
    } catch (err) {
      Alert.alert('Tải ảnh thất bại', extractErrorMessage(err));
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSaveProfile = async () => {
    if (!fullName.trim()) {
      Alert.alert('Thiếu thông tin', 'Họ và tên không được để trống.');
      return;
    }
    setSavingProfile(true);
    try {
      await updateProfile({
        fullName: fullName.trim(),
        userName: userName.trim() || undefined,
        phoneNumber: phoneNumber.trim(),
        bio: bio.trim(),
      });
      showToast('Đã lưu thay đổi hồ sơ.');
    } catch (err) {
      Alert.alert('Cập nhật thất bại', extractErrorMessage(err));
    } finally {
      setSavingProfile(false);
    }
  };

  const handleUpdatePassword = async () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      Alert.alert('Thiếu thông tin', 'Vui lòng nhập đầy đủ các trường mật khẩu.');
      return;
    }
    if (newPassword.length < 8) {
      Alert.alert('Mật khẩu yếu', 'Mật khẩu mới cần tối thiểu 8 ký tự.');
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert('Lỗi mật khẩu', 'Mật khẩu xác nhận chưa khớp.');
      return;
    }
    setChangingPwd(true);
    try {
      await changePassword({ currentPassword, newPassword, confirmPassword });
      showToast('Đã cập nhật mật khẩu.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordOpen(false);
    } catch (err) {
      Alert.alert('Đổi mật khẩu thất bại', extractErrorMessage(err));
    } finally {
      setChangingPwd(false);
    }
  };

  const handleLogout = () => {
    setLogoutModalOpen(true);
  };

  const handleConfirmLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      setLogoutModalOpen(false);
      navigation.dispatch(
        CommonActions.reset({
          index: 0,
          routes: [{ name: 'HomeGuest' }],
        }),
      );
    } finally {
      setLoggingOut(false);
    }
  };

  const handleForgotPassword = () => {
    navigation.navigate('Auth', {
      initialTab: 'login',
      initialSubView: 'forgot',
      initialEmail: user?.email,
    });
  };

  const displayName = fullName.trim() || user?.fullName || 'Học viên';

  return (
    <View style={commonStyles.screen}>
      <TopBar
        title="Cài đặt & Hồ sơ"
        leftIcon="back"
        leftAccessibilityLabel="Quay lại"
        onLeftPress={() => navigation.navigate('DashboardTab')}
        rightElement={
          <Pressable
            onPress={handleLogout}
            accessibilityLabel="Đăng xuất"
            style={styles.topLogoutBtn}
          >
            <AppIcon name="logout" size={19} color={COLORS.red500} />
          </Pressable>
        }
      />

      <ConfirmModal
        visible={logoutModalOpen}
        title="Đăng xuất"
        description="Bạn có chắc muốn đăng xuất khỏi LMS?"
        confirmLabel="Đăng xuất"
        icon="logout"
        loading={loggingOut}
        onConfirm={handleConfirmLogout}
        onCancel={() => setLogoutModalOpen(false)}
      />

      <ScrollView
        contentContainerStyle={commonStyles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={commonStyles.section}>
          <View style={[commonStyles.card, styles.profileHeroCard]}>
            <Avatar
              initials={getInitials(displayName, 'HV')}
              avatarUrl={user?.avatarUrl}
              size="lg"
            />
            <Pressable
              onPress={handlePickAvatar}
              disabled={uploadingAvatar}
              style={styles.avatarEditBtn}
            >
              <Text style={styles.avatarEditText}>
                {uploadingAvatar ? 'Đang tải ảnh…' : 'Đổi ảnh đại diện'}
              </Text>
            </Pressable>
            <Text style={styles.profileName}>{displayName}</Text>
            <Text style={styles.profileEmail}>{user?.email ?? ''}</Text>
            <Tag label={user?.tierLabel ?? 'Học viên'} variant="red" />
          </View>
        </View>

        <View style={commonStyles.sectionCompactTop}>
          <View style={[commonStyles.card, styles.menuCard]}>
            <Accordion
              variant="simpleRow"
              title="Cập nhật mật khẩu mới"
              open={passwordOpen}
              onToggle={setPasswordOpen}
              leadingIcon={
                <View style={styles.rowIcon}>
                  <AppIcon name="key" size={16} color={COLORS.ink700} />
                </View>
              }
            >
              <AppInput
                label="Mật khẩu hiện tại"
                isPassword
                placeholder="Nhập mật khẩu hiện tại"
                value={currentPassword}
                onChangeText={setCurrentPassword}
              />
              <AppInput
                label="Mật khẩu mới"
                isPassword
                placeholder="Tối thiểu 8 ký tự"
                value={newPassword}
                onChangeText={setNewPassword}
              />
              <AppInput
                label="Xác nhận mật khẩu mới"
                isPassword
                placeholder="Nhập lại mật khẩu mới"
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                containerStyle={{ marginBottom: 10 }}
              />
              <View style={styles.forgotLinkRow}>
                <Pressable onPress={handleForgotPassword} hitSlop={8}>
                  <Text style={styles.forgotLinkText}>Quên mật khẩu?</Text>
                </Pressable>
              </View>
              <AppButton
                title="Cập nhật mật khẩu mới"
                size="sm"
                variant="primary"
                block
                loading={changingPwd}
                onPress={handleUpdatePassword}
              />
            </Accordion>

            <Accordion
              variant="simpleRow"
              title={`Khoá học đã ghi danh (${enrollments.length})`}
              leadingIcon={
                <View style={styles.rowIcon}>
                  <AppIcon name="creditCard" size={16} color={COLORS.ink700} />
                </View>
              }
            >
              {enrollments.length === 0 ? (
                <Text style={styles.purchaseDate}>Bạn chưa ghi danh khoá học nào.</Text>
              ) : (
                enrollments.map((item, idx) => (
                  <Pressable
                    key={item.id}
                    onPress={() => navigation.navigate('Learning', { courseId: item.courseId })}
                    style={[
                      styles.purchaseRow,
                      idx < enrollments.length - 1 && styles.purchaseRowBorder,
                    ]}
                  >
                    <View style={commonStyles.flex1Min0}>
                      <Text style={styles.purchaseTitle}>{item.courseTitle}</Text>
                      <Text style={styles.purchaseDate}>
                        {item.enrolledAt
                          ? `Ghi danh ${new Date(item.enrolledAt).toLocaleDateString('vi-VN')}`
                          : 'Đang tham gia'}
                      </Text>
                    </View>
                    <Text style={styles.purchaseAmount}>{item.progressPercent}%</Text>
                  </Pressable>
                ))
              )}
            </Accordion>

            <Pressable
              onPress={() => navigation.navigate('CertificatesTab')}
              style={styles.navRow}
            >
              <View style={styles.rowIcon}>
                <AppIcon name="certificate" size={16} color={COLORS.ink700} />
              </View>
              <Text style={styles.navRowLabel}>Chứng chỉ của tôi</Text>
              <AppIcon name="chevronRight" size={16} color={COLORS.ink300} />
            </Pressable>

            <Pressable
              onPress={handleLogout}
              style={[styles.navRow, styles.navRowLast]}
            >
              <View style={[styles.rowIcon, styles.rowIconDanger]}>
                <AppIcon name="logout" size={16} color={COLORS.red500} />
              </View>
              <Text style={[styles.navRowLabel, styles.navRowLabelDanger]}>
                Đăng xuất
              </Text>
            </Pressable>
          </View>
        </View>

        <View style={commonStyles.sectionCompactTop}>
          <View style={[commonStyles.card, commonStyles.cardPad]}>
            <View style={[commonStyles.sectionHeaderRow, { marginBottom: 14 }]}>
              <Text style={commonStyles.sectionTitle}>Thông tin tài khoản</Text>
            </View>
            <AppInput label="Họ và tên" value={fullName} onChangeText={setFullName} />
            <AppInput
              label="Tên hiển thị (Username)"
              autoCapitalize="none"
              value={userName}
              onChangeText={setUserName}
            />
            <AppInput
              label="Email"
              editable={false}
              value={user?.email ?? ''}
            />
            <AppInput
              label="Số điện thoại"
              keyboardType="phone-pad"
              value={phoneNumber}
              onChangeText={setPhoneNumber}
            />
            <AppInput
              label="Giới thiệu bản thân"
              multiline
              placeholder="Mô tả ngắn về mục tiêu học tập..."
              value={bio}
              onChangeText={setBio}
              containerStyle={{ marginBottom: 18 }}
            />
            <AppButton
              title="Lưu thay đổi"
              variant="primary"
              block
              loading={savingProfile}
              onPress={handleSaveProfile}
            />
          </View>
        </View>
      </ScrollView>
    </View>
  );
};
