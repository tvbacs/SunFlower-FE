import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Text } from "../../components/common/CustomText";
import { View, StyleSheet, TouchableOpacity, Platform, KeyboardAvoidingView, ScrollView, StatusBar, Animated } from 'react-native';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import Ionicons from 'react-native-vector-icons/Ionicons';
import axios from 'axios';
import { ENDPOINTS } from '../../constants/endpoints';
import { useTheme } from '../../contexts/ThemeContext';
import { useAlert } from '../../contexts/AlertContext';
import { useLoading } from '../../contexts/LoadingContext';

export const ForgotPasswordScreen = ({ navigation }: any) => {
  const { Colors } = useTheme();
  const styles = useMemo(() => getStyles(Colors), [Colors]);
  const { showAlert } = useAlert();
  const { setIsLoading } = useLoading();

  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);

  // Animation for decorative shapes
  const floatAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, { toValue: 1, duration: 4000, useNativeDriver: true }),
        Animated.timing(floatAnim, { toValue: 0, duration: 4000, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  const translateY = floatAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -15],
  });

  const rotate = floatAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '15deg'],
  });

  const handleSendOTP = async () => {
    if (!email) {
      return showAlert('Lỗi', 'Vui lòng nhập email của bạn', 'error');
    }
    setLoading(true);
    setIsLoading(true);
    try {
      const { data } = await axios.post(`${ENDPOINTS.API_URL}/auth/forgot-password`, { email: email.toLowerCase() });
      if (data.success) {
        showAlert('Thành công', data.message, 'success');
        setStep(2);
      }
    } catch (error: any) {
      showAlert('Lỗi', error.response?.data?.message || 'Không thể gửi yêu cầu', 'error');
    } finally {
      setLoading(false);
      setIsLoading(false);
    }
  };

  const handleResetPassword = async () => {
    if (!otp || !newPassword || !confirmPassword) {
      return showAlert('Lỗi', 'Vui lòng điền đầy đủ thông tin', 'error');
    }
    if (newPassword !== confirmPassword) {
      return showAlert('Lỗi', 'Mật khẩu xác nhận không khớp', 'error');
    }
    setLoading(true);
    setIsLoading(true);
    try {
      const { data } = await axios.post(`${ENDPOINTS.API_URL}/auth/reset-password`, { 
        email: email.toLowerCase(), 
        otp, 
        newPassword 
      });
      if (data.success) {
        showAlert('Thành công', data.message, 'success');
        navigation.navigate('Login');
      }
    } catch (error: any) {
      showAlert('Lỗi', error.response?.data?.message || 'Mã OTP không đúng hoặc đã hết hạn', 'error');
    } finally {
      setLoading(false);
      setIsLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      
      {/* Yellow Top Section */}
      <View style={styles.yellowHeader}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => step === 2 ? setStep(1) : navigation.goBack()}
        >
          <Ionicons name="chevron-back" size={24} color="#FFF" />
        </TouchableOpacity>

        <View style={styles.headerContentRow}>
          <View style={styles.headerTextContainer}>
            <Text 
              style={styles.mainTitle} 
              numberOfLines={1} 
              adjustsFontSizeToFit
            >
              Quên mật khẩu
            </Text>
            <Text style={styles.subTitle}>
              {step === 1 ? 'Khôi phục lại tài khoản của bạn' : 'Xác thực tài khoản của bạn'}
            </Text>
          </View>

          {/* Decorative Shape Right */}
          <Animated.View style={[
            styles.decorativeShape, 
            { transform: [{ translateY }, { rotate }] }
          ]}>
            <View style={styles.blobCircle} />
            <Ionicons name="key-outline" size={80} color="rgba(255,255,255,0.25)" style={styles.flowerBgIcon} />
          </Animated.View>
        </View>
      </View>

      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1, marginTop: -60 }}
      >
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* White Content Card */}
          <View style={styles.contentCard}>
            <Text style={styles.cardTitle}>{step === 1 ? 'Nhập Email' : 'Đặt mật khẩu mới'}</Text>
            <Text style={styles.cardDesc}>
              {step === 1 
                ? 'Nhập địa chỉ email đã đăng ký. Chúng tôi sẽ gửi mã OTP gồm 6 chữ số để bạn đặt lại mật khẩu.' 
                : 'Vui lòng nhập mã OTP đã nhận được qua email và mật khẩu mới bạn muốn sử dụng.'}
            </Text>

            {step === 1 ? (
              <View style={styles.formContainer}>
                <View style={styles.formGroup}>
                  <Text style={styles.inputLabel}>Địa chỉ Email</Text>
                  <Input
                    icon="mail-outline"
                    placeholder="Nhập email của bạn"
                    value={email}
                    onChangeText={setEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    containerStyle={styles.inputCustom}
                  />
                </View>

                <Button
                  title={loading ? "Đang gửi..." : "Gửi mã xác nhận"}
                  onPress={handleSendOTP}
                  disabled={loading}
                  style={styles.actionButton}
                  textStyle={styles.actionButtonText}
                />
              </View>
            ) : (
              <View style={styles.formContainer}>
                <View style={styles.formGroup}>
                  <Text style={styles.inputLabel}>Mã OTP</Text>
                  <Input
                    icon="key-outline"
                    placeholder="Nhập mã 6 chữ số"
                    value={otp}
                    onChangeText={setOtp}
                    keyboardType="number-pad"
                    maxLength={6}
                    containerStyle={styles.inputCustom}
                  />
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.inputLabel}>Mật khẩu mới</Text>
                  <Input
                    icon="lock-closed-outline"
                    placeholder="********"
                    value={newPassword}
                    onChangeText={setNewPassword}
                    isPassword
                    containerStyle={styles.inputCustom}
                  />
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.inputLabel}>Xác nhận mật khẩu mới</Text>
                  <Input
                    icon="lock-closed-outline"
                    placeholder="********"
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    isPassword
                    containerStyle={styles.inputCustom}
                  />
                </View>

                <Button
                  title={loading ? "Đang xử lý..." : "Cập nhật mật khẩu"}
                  onPress={handleResetPassword}
                  disabled={loading}
                  style={styles.actionButton}
                  textStyle={styles.actionButtonText}
                />
              </View>
            )}

            <TouchableOpacity 
              style={styles.backToLoginBtn}
              onPress={() => navigation.navigate('Login')}
            >
              <Text style={styles.backToLoginText}>Quay lại Đăng nhập</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};

const getStyles = (Colors: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  yellowHeader: {
    height: 280,
    backgroundColor: Colors.primary,
    paddingHorizontal: 32,
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  headerContentRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTextContainer: {
    flex: 3,
  },
  mainTitle: {
    fontSize: 32,
    fontWeight: '900',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  subTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.8)',
  },
  decorativeShape: {
    position: 'absolute',
    right: -20,
    top: 0,
    width: 100,
    height: 100,
    justifyContent: 'center',
    alignItems: 'center',
  },
  blobCircle: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255,255,255,0.15)',
    zIndex: 0,
  },
  flowerBgIcon: {
    zIndex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingBottom: 40,
  },
  contentCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 32,
    padding: 32,
    ...Platform.select({ ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.1, shadowRadius: 20 }, default: { elevation: 10, shadowColor: '#000' } }),
  },
  cardTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#1A1A1A',
    textAlign: 'center',
    marginBottom: 8,
  },
  cardDesc: {
    fontSize: 13,
    color: '#777',
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 32,
    paddingHorizontal: 10,
  },
  formContainer: {
    width: '100%',
  },
  formGroup: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '800',
    color: '#1A1A1A',
    marginBottom: 10,
  },
  inputCustom: {
    backgroundColor: '#F8F9FA',
    borderWidth: 1,
    borderColor: '#EAEAEA',
    borderRadius: 16,
    height: 56,
  },
  actionButton: {
    backgroundColor: Colors.secondary,
    height: 60,
    borderRadius: 20,
    marginTop: 10,
    marginBottom: 20,
    ...Platform.select({ ios: { shadowColor: Colors.secondary, shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.4, shadowRadius: 10 }, default: { elevation: 8, shadowColor: Colors.secondary } }),
  },
  actionButtonText: {
    fontSize: 16,
    fontWeight: '900',
    color: '#1A1A1A',
  },
  backToLoginBtn: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  backToLoginText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#1A1A1A',
    textDecorationLine: 'underline',
  },
});
