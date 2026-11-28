import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { CompositeNavigationProp, useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, RefreshControl, ScrollView, Text, View } from 'react-native';
import { assessmentApi } from '../../api/assessmentApi';
import { enrollmentApi } from '../../api/enrollmentApi';
import { extractErrorMessage, mapCertificateFromEnrollment } from '../../api/mappers';
import { AppButton } from '../../components/common/AppButton';
import { AppIcon } from '../../components/common/AppIcon';
import { AppInput } from '../../components/common/AppInput';
import { EmptyState } from '../../components/common/EmptyState';
import { TopBar } from '../../components/common/TopBar';
import { ENV } from '../../config/env';
import { useToast } from '../../context/ToastContext';
import { RootStackParamList, StudentTabParamList } from '../../navigation/types';
import { tokenStorage } from '../../storage/tokenStorage';
import { commonStyles } from '../../theme/commonStyles';
import { COLORS } from '../../theme/tokens';
import { CertificateItem } from '../../types/enrollment';
import { styles } from './CertificatesScreen.styles';

type NavProp = CompositeNavigationProp<
  BottomTabNavigationProp<StudentTabParamList, 'CertificatesTab'>,
  NativeStackNavigationProp<RootStackParamList>
>;

export const CertificatesScreen: React.FC = () => {
  const navigation = useNavigation<NavProp>();
  const { showToast } = useToast();

  const [certificates, setCertificates] = useState<CertificateItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const [verifyCode, setVerifyCode] = useState('');
  const [verifying, setVerifying] = useState(false);

  const loadCertificates = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const page = await enrollmentApi.getMyEnrollments({ size: 50 });
      const mapped = await Promise.all(
        page.items.map(async (enr) => {
          if (enr.certificateUuid) {
            try {
              const detail = await enrollmentApi.getCertificateByUuid(enr.certificateUuid);
              return {
                ...mapCertificateFromEnrollment(enr),
                ...detail,
                courseId: enr.courseId,
                isEarned: true,
              };
            } catch {
              return mapCertificateFromEnrollment(enr);
            }
          }
          return mapCertificateFromEnrollment(enr);
        }),
      );
      setCertificates(mapped);
    } catch {
      // Giữ state hiện tại
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadCertificates();
    }, [loadCertificates]),
  );

  const handleDownloadPdf = async (cert: CertificateItem) => {
    const uuid = cert.certificateUuid;
    if (!uuid) {
      showToast('Chứng chỉ chưa có mã UUID.');
      return;
    }

    setDownloadingId(cert.id);
    try {
      const token = await tokenStorage.getAccessToken();
      const endpointPath = enrollmentApi.getCertificateDownloadEndpoint(uuid);
      const downloadUrl = `${ENV.API_GATEWAY_URL}${endpointPath}`;
      const targetUri = `${FileSystem.cacheDirectory ?? FileSystem.documentDirectory}Certificate_${uuid}.pdf`;

      const res = await FileSystem.downloadAsync(downloadUrl, targetUri, {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });

      if (res.status >= 400) {
        throw new Error(`Máy chủ trả về mã ${res.status}`);
      }

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(res.uri, {
          mimeType: 'application/pdf',
          dialogTitle: `Chứng chỉ ${cert.courseTitle}`,
        });
      } else {
        showToast('Đã lưu chứng chỉ PDF vào bộ nhớ ứng dụng.');
      }
    } catch (err) {
      Alert.alert('Tải chứng chỉ thất bại', extractErrorMessage(err));
    } finally {
      setDownloadingId(null);
    }
  };

  const handleVerifyCode = async () => {
    const code = verifyCode.trim();
    if (!code) {
      Alert.alert('Thiếu mã', 'Vui lòng nhập mã UUID chứng chỉ cần xác thực.');
      return;
    }
    setVerifying(true);
    try {
      let info: { courseTitle?: string; studentName?: string; issuedAt?: string } | null = null;
      try {
        const cert = await enrollmentApi.getCertificateByUuid(code);
        info = {
          courseTitle: cert.courseTitle,
          studentName: cert.studentName,
          issuedAt: cert.issuedAt,
        };
      } catch {
        const verified = await assessmentApi.verifyCertificate(code);
        if (verified.valid) {
          info = {
            courseTitle: verified.courseTitle,
            studentName: verified.studentName,
            issuedAt: verified.issuedAt,
          };
        }
      }

      if (!info) {
        Alert.alert('Không hợp lệ', 'Không tìm thấy chứng chỉ với mã vừa nhập.');
        return;
      }

      Alert.alert(
        'Chứng chỉ hợp lệ',
        [
          info.courseTitle ? `Khoá học: ${info.courseTitle}` : '',
          info.studentName ? `Học viên: ${info.studentName}` : '',
          info.issuedAt
            ? `Ngày cấp: ${new Date(info.issuedAt).toLocaleDateString('vi-VN')}`
            : '',
        ]
          .filter(Boolean)
          .join('\n'),
      );
    } catch (err) {
      Alert.alert('Xác thực thất bại', extractErrorMessage(err));
    } finally {
      setVerifying(false);
    }
  };

  return (
    <View style={commonStyles.screen}>
      <TopBar
        title="Chứng chỉ của tôi"
        leftIcon="back"
        leftAccessibilityLabel="Quay lại"
        onLeftPress={() => navigation.navigate('DashboardTab')}
      />

      <ScrollView
        contentContainerStyle={commonStyles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => loadCertificates(true)} />
        }
      >
        <View style={commonStyles.section}>
          <Text style={styles.introText}>
            Hoàn thành 100% video bài giảng và đạt toàn bộ quiz để nhận chứng chỉ hoàn thành khoá học.
          </Text>

          <View style={[commonStyles.card, commonStyles.cardPad, { marginBottom: 14 }]}>
            <Text style={[styles.certTitle, { marginBottom: 8 }]}>Xác thực chứng chỉ số</Text>
            <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
              <View style={{ flex: 1 }}>
                <AppInput
                  placeholder="Nhập mã UUID chứng chỉ..."
                  value={verifyCode}
                  onChangeText={setVerifyCode}
                  autoCapitalize="none"
                  containerStyle={{ marginBottom: 0 }}
                />
              </View>
              <AppButton
                title="Kiểm tra"
                size="sm"
                variant="outline"
                loading={verifying}
                onPress={handleVerifyCode}
              />
            </View>
          </View>

          {loading && certificates.length === 0 ? (
            <ActivityIndicator color={COLORS.red500} style={{ marginVertical: 24 }} />
          ) : certificates.length === 0 ? (
            <EmptyState
              icon="certificate"
              title="Chưa có chứng chỉ nào"
              description="Ghi danh và hoàn thành khoá học để nhận chứng chỉ số."
            />
          ) : (
            <View style={styles.listStack}>
              {certificates.map((cert) => (
                <View key={cert.id} style={[commonStyles.card, styles.certCard]}>
                  <View
                    style={[
                      styles.badge,
                      cert.isEarned ? styles.badgeEarned : styles.badgeLocked,
                    ]}
                  >
                    <AppIcon
                      name={cert.isEarned ? 'certificate' : 'lock'}
                      size={22}
                      color={cert.isEarned ? COLORS.gold700 : COLORS.ink300}
                    />
                  </View>

                  <View style={commonStyles.flex1Min0}>
                    <Text
                      style={[
                        styles.certTitle,
                        !cert.isEarned && styles.certTitleLocked,
                      ]}
                      numberOfLines={2}
                    >
                      {cert.courseTitle}
                    </Text>
                    <Text style={styles.certSub}>
                      {cert.isEarned
                        ? cert.completedDateLabel || 'Đã đủ điều kiện nhận chứng chỉ'
                        : `Còn ${cert.remainingPercent ?? 0}% nội dung để đủ điều kiện nhận chứng chỉ`}
                    </Text>
                    {cert.certificateUuid ? (
                      <Text style={styles.certUuid} numberOfLines={1}>
                        UUID: {cert.certificateUuid}
                      </Text>
                    ) : null}
                  </View>

                  {cert.isEarned && cert.certificateUuid ? (
                    <AppButton
                      title="Tải về"
                      size="sm"
                      variant="outline"
                      loading={downloadingId === cert.id}
                      onPress={() => handleDownloadPdf(cert)}
                    />
                  ) : (
                    <AppButton
                      title="Học tiếp"
                      size="sm"
                      variant="soft"
                      onPress={() =>
                        navigation.navigate('Learning', { courseId: cert.courseId })
                      }
                    />
                  )}
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
};
