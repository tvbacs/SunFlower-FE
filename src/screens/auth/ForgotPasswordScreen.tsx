import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState } from 'react';
import { Text } from "../../components/common/CustomText";
import { View, StyleSheet, TouchableOpacity, Platform, Alert, KeyboardAvoidingView, ScrollView } from 'react-native';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import axios from 'axios';
import { ENDPOINTS } from '../../constants/endpoints';
import { useTheme } from '../../contexts/ThemeContext';

export const ForgotPasswordScreen = ({ navigation }: any) => {
  const { Colors } = useTheme();
  const styles = React.useMemo(() => getStyles(Colors), [Colors]);

  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSendOTP = async () => {
    if (!email) {
      Alert.alert('Lỗi', 'Vui lòng nhập email');
      return;
    }
    setLoading(true);
    try {
      const { data } = await axios.post(`${ENDPOINTS.API_URL}/auth/forgot-password`, { email: email.toLowerCase() });
      if (data.success) {
        Alert.alert('Thành công', data.message);
        setStep(2);
      }
    } catch (error: any) {
      Alert.alert('Lỗi', error.response?.data?.message || 'Không thể gửi yêu cầu');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async () => {
    if (!otp || !newPassword || !confirmPassword) {
      Alert.alert('Lỗi', 'Vui lòng điền đầy đủ thông tin');
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert('Lỗi', 'Mật khẩu xác nhận không khớp');
      return;
    }
    setLoading(true);
    try {
      const { data } = await axios.post(`${ENDPOINTS.API_URL}/auth/reset-password`, { 
        email: email.toLowerCase(), 
        otp, 
        newPassword 
      });
      if (data.success) {
        Alert.alert('Thành công', data.message, [
          { text: 'Đăng nhập ngay', onPress: () => navigation.navigate('Login') }
        ]);
      }
    } catch (error: any) {
      Alert.alert('Lỗi', error.response?.data?.message || 'Mã OTP không đúng hoặc đã hết hạn');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 40 : 0}
        style={{ flex: 1 }}
      >
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity onPress={() => step === 2 ? setStep(1) : navigation.goBack()} style={styles.backButton}>
              <Text style={styles.backIcon}>‹</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.titleContainer}>
            <Text style={styles.title}>Quên mật khẩu</Text>
            <Text style={styles.subtitle}>
              {step === 1 
                ? 'Nhập địa chỉ email của bạn để nhận mã OTP khôi phục mật khẩu.' 
                : 'Mã xác nhận gồm 6 chữ số đã được gửi tới email của bạn.'}
            </Text>
          </View>

          {/* Form */}
          <View style={styles.formContainer}>
            {step === 1 ? (
              <>
                <Input
                  icon="mail-outline"
                  placeholder="Địa chỉ Email"
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  style={{ marginBottom: 24 }}
                />
                <Button
                  title={loading ? "Đang gửi..." : "Tiếp tục"}
                  onPress={handleSendOTP}
                  disabled={loading}
                />
              </>
            ) : (
              <>
                <Input
                  icon="key-outline"
                  placeholder="Mã OTP (6 chữ số)"
                  value={otp}
                  onChangeText={setOtp}
                  keyboardType="number-pad"
                  maxLength={6}
                />
                <Input
                  icon="lock-closed-outline"
                  placeholder="Mật khẩu mới"
                  value={newPassword}
                  onChangeText={setNewPassword}
                  isPassword
                />
                <Input
                  icon="lock-closed-outline"
                  placeholder="Xác nhận mật khẩu mới"
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  isPassword
                  style={{ marginBottom: 24 }}
                />
                <Button
                  title={loading ? "Đang đổi mật khẩu..." : "Đổi mật khẩu"}
                  onPress={handleResetPassword}
                  disabled={loading}
                />
              </>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const getStyles = (Colors: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingBottom: 24,
  },
  header: {
    marginTop: 20,
    marginBottom: 40,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backIcon: {
    fontSize: 24,
    color: Colors.text,
    lineHeight: 24,
    marginLeft: -2,
  },
  titleContainer: {
    marginBottom: 40,
    alignItems: 'center',
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    color: Colors.text,
    marginBottom: 12,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 15,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: 10,
  },
  formContainer: {
    width: '100%',
    marginTop: 10,
  },
});
