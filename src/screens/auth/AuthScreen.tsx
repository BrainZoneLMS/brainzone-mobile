import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { extractErrorMessage } from '../../api/mappers';
import { AppButton } from '../../components/common/AppButton';
import { AppIcon } from '../../components/common/AppIcon';
import { AppInput } from '../../components/common/AppInput';
import { PillSegment } from '../../components/common/SegmentedTabs';
import { TopBar } from '../../components/common/TopBar';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { RootStackParamList } from '../../navigation/types';
import { commonStyles } from '../../theme/commonStyles';
import { COLORS } from '../../theme/tokens';
import { styles } from './AuthScreen.styles';

type Props = NativeStackScreenProps<RootStackParamList, 'Auth'>;
type AuthTab = 'login' | 'register';
type LoginSubView = 'form' | 'mfaOtp' | 'forgot' | 'forgotOtp' | 'resetPassword';
type RegisterSubView = 'form' | 'otp' | 'success';

export const AuthScreen: React.FC<Props> = ({ navigation, route }) => {
  const {
    login,
    verifyLoginMfa,
    register,
    verifyRegisterOtp,
    resendOtp,
    requestPasswordReset,
    verifyPasswordResetOtp,
    resetPassword,
  } = useAuth();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<AuthTab>(route.params?.initialTab ?? 'login');
  const [loginSubView, setLoginSubView] = useState<LoginSubView>(
    route.params?.initialSubView ?? 'form',
  );
  const [registerSubView, setRegisterSubView] = useState<RegisterSubView>('form');
  const [submitting, setSubmitting] = useState(false);

  // Login fields
  const [loginEmail, setLoginEmail] = useState(route.params?.initialEmail ?? '');
  const [loginPassword, setLoginPassword] = useState('');
  const [mfaOtp, setMfaOtp] = useState('');

  // Forgot & Reset fields
  const [forgotEmail, setForgotEmail] = useState(route.params?.initialEmail ?? '');
  const [forgotOtp, setForgotOtp] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [resendSeconds, setResendSeconds] = useState(0);

  // Register fields
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirm, setRegConfirm] = useState('');
  const [regOtp, setRegOtp] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);

  useEffect(() => {
    if (route.params?.initialTab) {
      setActiveTab(route.params.initialTab);
    }
    if (route.params?.initialSubView) {
      setActiveTab('login');
      setLoginSubView(route.params.initialSubView);
    }
    if (route.params?.initialEmail) {
      setForgotEmail(route.params.initialEmail);
      setLoginEmail((prev) => prev || route.params?.initialEmail || '');
    }
  }, [route.params?.initialTab, route.params?.initialSubView, route.params?.initialEmail]);

  useEffect(() => {
    if (resendSeconds <= 0) return;
    const timer = setInterval(() => {
      setResendSeconds((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendSeconds]);

  const handleLoginSubmit = async () => {
    if (!loginEmail.trim() || !loginPassword.trim()) {
      Alert.alert('Thiếu thông tin', 'Vui lòng nhập đầy đủ email và mật khẩu.');
      return;
    }
    setSubmitting(true);
    try {
      const outcome = await login({ email: loginEmail.trim(), password: loginPassword });
      if (outcome.mfaRequired) {
        setMfaOtp('');
        setLoginSubView('mfaOtp');
        setResendSeconds(60);
        showToast('Vui lòng nhập mã OTP 6 số gửi tới email của bạn.');
        return;
      }
      navigation.reset({ index: 0, routes: [{ name: 'StudentTabs' }] });
    } catch (err) {
      Alert.alert('Đăng nhập thất bại', extractErrorMessage(err, 'Vui lòng kiểm tra lại thông tin tài khoản.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleMfaOtpSubmit = async () => {
    if (mfaOtp.trim().length < 6) {
      Alert.alert('Thiếu mã OTP', 'Vui lòng nhập đủ 6 chữ số OTP.');
      return;
    }
    setSubmitting(true);
    try {
      await verifyLoginMfa(loginEmail.trim(), mfaOtp.trim());
      navigation.reset({ index: 0, routes: [{ name: 'StudentTabs' }] });
    } catch (err) {
      Alert.alert('Xác thực OTP thất bại', extractErrorMessage(err, 'Mã OTP không chính xác hoặc đã hết hạn.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotSubmit = async () => {
    const cleanEmail = forgotEmail.trim();
    if (!cleanEmail) {
      Alert.alert('Thiếu thông tin', 'Vui lòng nhập email đã đăng ký.');
      return;
    }
    setSubmitting(true);
    try {
      await requestPasswordReset(cleanEmail);
      setForgotOtp('');
      setLoginSubView('forgotOtp');
      setResendSeconds(60);
      showToast('Đã gửi mã OTP khôi phục mật khẩu tới email.');
    } catch (err) {
      Alert.alert('Không thể gửi yêu cầu', extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyForgotOtp = async () => {
    if (forgotOtp.trim().length < 6) {
      Alert.alert('Thiếu mã OTP', 'Vui lòng nhập đủ 6 chữ số OTP.');
      return;
    }
    setSubmitting(true);
    try {
      const token = await verifyPasswordResetOtp(forgotEmail.trim(), forgotOtp.trim());
      setResetToken(token);
      setNewPassword('');
      setConfirmNewPassword('');
      setLoginSubView('resetPassword');
    } catch (err) {
      Alert.alert('OTP không hợp lệ', extractErrorMessage(err, 'Mã OTP không đúng hoặc đã hết hạn.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPasswordSubmit = async () => {
    if (!newPassword || newPassword.length < 8) {
      Alert.alert('Mật khẩu yếu', 'Mật khẩu mới cần tối thiểu 8 ký tự.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      Alert.alert('Lỗi mật khẩu', 'Mật khẩu xác nhận chưa khớp.');
      return;
    }
    setSubmitting(true);
    try {
      await resetPassword({
        email: forgotEmail.trim(),
        resetToken,
        newPassword,
        confirmPassword: confirmNewPassword,
      });
      showToast('Đặt lại mật khẩu thành công. Hãy đăng nhập lại.');
      setLoginEmail(forgotEmail.trim());
      setLoginPassword('');
      setLoginSubView('form');
    } catch (err) {
      Alert.alert('Đặt lại mật khẩu thất bại', extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegisterSubmit = async () => {
    if (!regName.trim() || !regEmail.trim() || !regPassword) {
      Alert.alert('Thiếu thông tin', 'Vui lòng điền đầy đủ thông tin đăng ký.');
      return;
    }
    if (regPassword.length < 8) {
      Alert.alert('Mật khẩu yếu', 'Mật khẩu cần tối thiểu 8 ký tự.');
      return;
    }
    if (regPassword !== regConfirm) {
      Alert.alert('Lỗi mật khẩu', 'Mật khẩu xác nhận chưa khớp.');
      return;
    }
    if (!termsAccepted) {
      Alert.alert('Điều khoản', 'Vui lòng đồng ý với Điều khoản dịch vụ và Chính sách bảo mật.');
      return;
    }
    setSubmitting(true);
    try {
      await register({
        fullName: regName.trim(),
        email: regEmail.trim(),
        password: regPassword,
        confirmPassword: regConfirm,
      });
      setRegOtp('');
      setRegisterSubView('otp');
      setResendSeconds(60);
      showToast('Đã gửi mã OTP kích hoạt tới email của bạn.');
    } catch (err) {
      Alert.alert('Đăng ký thất bại', extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyRegisterOtp = async () => {
    if (regOtp.trim().length < 6) {
      Alert.alert('Thiếu mã OTP', 'Vui lòng nhập đủ 6 chữ số OTP.');
      return;
    }
    setSubmitting(true);
    try {
      await verifyRegisterOtp(regEmail.trim(), regOtp.trim());
      setRegisterSubView('success');
    } catch (err) {
      Alert.alert('Kích hoạt thất bại', extractErrorMessage(err, 'Mã OTP không đúng hoặc đã hết hạn.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async (email: string, otpType: 'REGISTER' | 'LOGIN_MFA' | 'PASSWORD_RESET') => {
    if (resendSeconds > 0) return;
    try {
      await resendOtp(email.trim(), otpType);
      setResendSeconds(60);
      showToast('Đã gửi lại mã OTP mới.');
    } catch (err) {
      Alert.alert('Không thể gửi lại OTP', extractErrorMessage(err));
    }
  };

  return (
    <View style={commonStyles.screen}>
      <TopBar
        title="Tài khoản"
        leftIcon="back"
        leftAccessibilityLabel="Quay lại"
        onLeftPress={() => navigation.goBack()}
      />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          <View style={styles.authBrand}>
            <View style={styles.brandMark}>
              <AppIcon name="layers" size={24} color={COLORS.white} />
            </View>
            <Text style={styles.brandTitle}>Chào mừng đến với LMS</Text>
            <Text style={styles.brandSubtitle}>
              Đăng nhập hoặc tạo tài khoản để bắt đầu học
            </Text>
          </View>

          <View style={styles.segmentWrap}>
            <PillSegment<AuthTab>
              options={[
                { key: 'login', label: 'Đăng nhập' },
                { key: 'register', label: 'Đăng ký' },
              ]}
              activeKey={activeTab}
              onChange={(tab) => {
                setActiveTab(tab);
                setLoginSubView('form');
                setRegisterSubView('form');
              }}
            />
          </View>

          {activeTab === 'login' ? (
            <View style={styles.formWrap}>
              {loginSubView === 'form' ? (
                <>
                  <AppInput
                    label="Email"
                    leadingIcon="mail"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    placeholder="ban@LMS.vn"
                    value={loginEmail}
                    onChangeText={setLoginEmail}
                  />
                  <AppInput
                    label="Mật khẩu"
                    leadingIcon="key"
                    isPassword
                    placeholder="Nhập mật khẩu"
                    value={loginPassword}
                    onChangeText={setLoginPassword}
                  />
                  <View style={styles.forgotRow}>
                    <Pressable
                      hitSlop={8}
                      onPress={() => {
                        if (!forgotEmail.trim() && loginEmail.trim()) {
                          setForgotEmail(loginEmail.trim());
                        }
                        setLoginSubView('forgot');
                      }}
                    >
                      <Text style={styles.linkText}>Quên mật khẩu?</Text>
                    </Pressable>
                  </View>

                  <AppButton
                    title="Đăng nhập"
                    variant="primary"
                    block
                    loading={submitting}
                    onPress={handleLoginSubmit}
                  />

                  <View style={styles.switchRow}>
                    <Text style={styles.switchText}>Chưa có tài khoản?</Text>
                    <Pressable
                      onPress={() => {
                        setActiveTab('register');
                        setLoginSubView('form');
                        setRegisterSubView('form');
                        setResendSeconds(0);
                      }}
                    >
                      <Text style={styles.linkText}>Đăng ký ngay</Text>
                    </Pressable>
                  </View>
                </>
              ) : null}

              {loginSubView === 'mfaOtp' ? (
                <>
                  <Text style={styles.forgotTitle}>Xác thực 2 bước (MFA)</Text>
                  <Text style={styles.forgotDesc}>
                    Nhập mã OTP 6 chữ số vừa được gửi đến {loginEmail.trim()}.
                  </Text>
                  <AppInput
                    label="Mã OTP"
                    keyboardType="number-pad"
                    maxLength={6}
                    placeholder="Nhập 6 chữ số"
                    value={mfaOtp}
                    onChangeText={setMfaOtp}
                  />
                  <AppButton
                    title="Xác nhận đăng nhập"
                    variant="primary"
                    block
                    loading={submitting}
                    onPress={handleMfaOtpSubmit}
                  />
                  <View style={styles.resendRow}>
                    <Text style={styles.resendMuted}>Chưa nhận được mã? </Text>
                    <Pressable
                      disabled={resendSeconds > 0}
                      onPress={() => handleResend(loginEmail, 'LOGIN_MFA')}
                    >
                      <Text style={styles.linkText}>
                        {resendSeconds > 0 ? `Gửi lại (${resendSeconds}s)` : 'Gửi lại'}
                      </Text>
                    </Pressable>
                  </View>
                  <AppButton
                    title="← Quay lại đăng nhập"
                    variant="ghost"
                    block
                    style={styles.backGhostBtn}
                    onPress={() => setLoginSubView('form')}
                  />
                </>
              ) : null}

              {loginSubView === 'forgot' ? (
                <>
                  <Text style={styles.forgotTitle}>Khôi phục mật khẩu</Text>
                  <Text style={styles.forgotDesc}>
                    Nhập email đã đăng ký, hệ thống sẽ gửi mã OTP 6 chữ số để đặt lại mật khẩu.
                  </Text>
                  <AppInput
                    label="Email"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    placeholder="ban@LMS.vn"
                    value={forgotEmail}
                    onChangeText={setForgotEmail}
                  />
                  <AppButton
                    title="Gửi mã OTP"
                    variant="primary"
                    block
                    loading={submitting}
                    onPress={handleForgotSubmit}
                  />
                  <AppButton
                    title="← Quay lại đăng nhập"
                    variant="ghost"
                    block
                    style={styles.backGhostBtn}
                    onPress={() => setLoginSubView('form')}
                  />
                </>
              ) : null}

              {loginSubView === 'forgotOtp' ? (
                <>
                  <Text style={styles.forgotTitle}>Nhập mã OTP khôi phục</Text>
                  <Text style={styles.forgotDesc}>
                    Mã OTP 6 chữ số đã được gửi tới{' '}
                    <Text style={styles.successDescStrong}>{forgotEmail.trim()}</Text>.
                  </Text>
                  <AppInput
                    label="Mã OTP"
                    keyboardType="number-pad"
                    maxLength={6}
                    placeholder="Nhập 6 chữ số"
                    value={forgotOtp}
                    onChangeText={setForgotOtp}
                  />
                  <AppButton
                    title="Xác minh OTP"
                    variant="primary"
                    block
                    loading={submitting}
                    onPress={handleVerifyForgotOtp}
                  />
                  <View style={styles.resendRow}>
                    <Text style={styles.resendMuted}>Không nhận được email? </Text>
                    <Pressable
                      disabled={resendSeconds > 0}
                      onPress={() => handleResend(forgotEmail, 'PASSWORD_RESET')}
                    >
                      <Text style={styles.linkText}>
                        {resendSeconds > 0 ? `Gửi lại (${resendSeconds}s)` : 'Gửi lại'}
                      </Text>
                    </Pressable>
                  </View>
                  <AppButton
                    title="← Quay lại"
                    variant="ghost"
                    block
                    style={styles.backGhostBtn}
                    onPress={() => setLoginSubView('forgot')}
                  />
                </>
              ) : null}

              {loginSubView === 'resetPassword' ? (
                <>
                  <Text style={styles.forgotTitle}>Cập nhật mật khẩu mới</Text>
                  <Text style={styles.forgotDesc}>
                    Tạo mật khẩu mới cho tài khoản {forgotEmail.trim()}.
                  </Text>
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
                    value={confirmNewPassword}
                    onChangeText={setConfirmNewPassword}
                  />
                  <AppButton
                    title="Cập nhật mật khẩu mới"
                    variant="primary"
                    block
                    loading={submitting}
                    onPress={handleResetPasswordSubmit}
                  />
                  <AppButton
                    title="← Quay lại đăng nhập"
                    variant="ghost"
                    block
                    style={styles.backGhostBtn}
                    onPress={() => setLoginSubView('form')}
                  />
                </>
              ) : null}
            </View>
          ) : (
            <View style={styles.formWrap}>
              {registerSubView === 'form' ? (
                <>
                  <AppInput
                    label="Họ và tên"
                    placeholder="Nguyễn Văn A"
                    value={regName}
                    onChangeText={setRegName}
                  />
                  <AppInput
                    label="Email"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    placeholder="ban@LMS.vn"
                    value={regEmail}
                    onChangeText={setRegEmail}
                  />
                  <AppInput
                    label="Mật khẩu"
                    isPassword
                    placeholder="Tối thiểu 8 ký tự"
                    value={regPassword}
                    onChangeText={setRegPassword}
                  />
                  <AppInput
                    label="Xác nhận mật khẩu"
                    isPassword
                    placeholder="Nhập lại mật khẩu"
                    value={regConfirm}
                    onChangeText={setRegConfirm}
                  />

                  <Pressable
                    onPress={() => setTermsAccepted((prev) => !prev)}
                    style={styles.checkRow}
                  >
                    <View style={[styles.checkbox, termsAccepted && styles.checkboxChecked]}>
                      {termsAccepted ? <AppIcon name="check" size={13} color={COLORS.white} /> : null}
                    </View>
                    <Text style={styles.checkText}>
                      Tôi đồng ý với <Text style={styles.checkBold}>Điều khoản dịch vụ</Text> và{' '}
                      <Text style={styles.checkBold}>Chính sách bảo mật</Text> của LMS.
                    </Text>
                  </Pressable>

                  <AppButton
                    title="Tạo tài khoản"
                    variant="primary"
                    block
                    loading={submitting}
                    onPress={handleRegisterSubmit}
                  />

                  <View style={styles.switchRow}>
                    <Text style={styles.switchText}>Đã có tài khoản?</Text>
                    <Pressable
                      onPress={() => {
                        setActiveTab('login');
                        setLoginSubView('form');
                        setRegisterSubView('form');
                        setResendSeconds(0);
                      }}
                    >
                      <Text style={styles.linkText}>Đăng nhập</Text>
                    </Pressable>
                  </View>
                </>
              ) : null}

              {registerSubView === 'otp' ? (
                <>
                  <Text style={styles.forgotTitle}>Kích hoạt tài khoản</Text>
                  <Text style={styles.forgotDesc}>
                    Nhập mã OTP 6 chữ số đã gửi đến{' '}
                    <Text style={styles.successDescStrong}>{regEmail.trim()}</Text> để hoàn tất đăng ký.
                  </Text>
                  <AppInput
                    label="Mã OTP"
                    keyboardType="number-pad"
                    maxLength={6}
                    placeholder="Nhập 6 chữ số"
                    value={regOtp}
                    onChangeText={setRegOtp}
                  />
                  <AppButton
                    title="Xác minh & Kích hoạt"
                    variant="primary"
                    block
                    loading={submitting}
                    onPress={handleVerifyRegisterOtp}
                  />
                  <View style={styles.resendRow}>
                    <Text style={styles.resendMuted}>Không nhận được mã? </Text>
                    <Pressable
                      disabled={resendSeconds > 0}
                      onPress={() => handleResend(regEmail, 'REGISTER')}
                    >
                      <Text style={styles.linkText}>
                        {resendSeconds > 0 ? `Gửi lại (${resendSeconds}s)` : 'Gửi lại'}
                      </Text>
                    </Pressable>
                  </View>
                  <AppButton
                    title="← Sửa thông tin đăng ký"
                    variant="ghost"
                    block
                    style={styles.backGhostBtn}
                    onPress={() => setRegisterSubView('form')}
                  />
                </>
              ) : null}

              {registerSubView === 'success' ? (
                <View style={styles.successBox}>
                  <View style={styles.successIcon}>
                    <AppIcon name="checkCircle" size={26} color={COLORS.green600} />
                  </View>
                  <Text style={styles.successTitle}>Kích hoạt thành công!</Text>
                  <Text style={styles.successDesc}>
                    Tài khoản {regEmail.trim()} đã sẵn sàng. Vui lòng đăng nhập để bắt đầu học.
                  </Text>
                  <AppButton
                    title="Về trang đăng nhập"
                    variant="primary"
                    block
                    onPress={() => {
                      setLoginEmail(regEmail.trim());
                      setRegisterSubView('form');
                      setActiveTab('login');
                    }}
                  />
                </View>
              ) : null}
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};
