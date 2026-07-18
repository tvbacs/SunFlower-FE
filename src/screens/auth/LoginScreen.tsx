import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Text } from "../../components/common/CustomText";
import { View, StyleSheet, Platform, TouchableOpacity, KeyboardAvoidingView, ScrollView, StatusBar, Animated, Image } from 'react-native';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { SocialButton } from '../../components/common/SocialButton';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useAuthStore } from '../../store/authStore';
import { useAlert } from '../../contexts/AlertContext';
import axios from 'axios';
import { ENDPOINTS } from '../../constants/endpoints';
import { useTheme } from '../../contexts/ThemeContext';
import { useLoading } from '../../contexts/LoadingContext';

export const LoginScreen = ({ navigation }: any) => {
  const { Colors } = useTheme();
  const styles = useMemo(() => getStyles(Colors), [Colors]);
  const { setIsLoading } = useLoading();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  const { showAlert } = useAlert();
  const { setUser } = useAuthStore();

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

  const handleLogin = async () => {
    if (!email || !password) {
      return showAlert('Lỗi', 'Vui lòng nhập đầy đủ thông tin', 'error');
    }

    setLoading(true);
    setIsLoading(true);
    try {
      const response = await axios.post(`${ENDPOINTS.API_URL}/auth/login`, { email, password });

      if (response.data.success) {
        const { user, token } = response.data.data;
        setUser(user, token, rememberMe);
      }
    } catch (error: any) {
      const message = error.response?.data?.message || 'Đăng nhập thất bại';
      showAlert('Lỗi', message, 'error');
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
        <View style={styles.headerContentRow}>
          <View style={styles.headerTextContainer}>
            <Text 
              style={styles.mainTitle} 
              numberOfLines={1} 
              adjustsFontSizeToFit
              minimumFontScale={0.7}
            >
              Xin chào
            </Text>
            <Text style={styles.subTitle}>Chào mừng bạn trở lại!</Text>
          </View>

          {/* Decorative Shape Right */}
          <Animated.View style={[
            styles.decorativeShape, 
            { transform: [{ translateY }, { rotate }] }
          ]}>
            <View style={styles.blobCircle} />
            <Image 
              source={require('../../../assets/welcome.png')} 
              style={{ width: 100, height: 100, zIndex: 1 }} 
              resizeMode="contain"
            />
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
            <Text style={styles.cardTitle}>Đăng nhập</Text>
            <Text style={styles.cardDesc}>Vui lòng nhập thông tin để truy cập vào tài khoản của bạn.</Text>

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

            <View style={styles.formGroup}>
              <Text style={styles.inputLabel}>Mật khẩu</Text>
              <Input
                icon="lock-closed-outline"
                placeholder="********"
                value={password}
                onChangeText={setPassword}
                isPassword
                containerStyle={styles.inputCustom}
              />
            </View>

            <View style={styles.optionsRow}>
              <TouchableOpacity 
                style={styles.rememberMe} 
                onPress={() => setRememberMe(!rememberMe)}
                activeOpacity={0.7}
              >
                <View style={[styles.checkbox, rememberMe && styles.checkboxChecked]}>
                  {rememberMe && <Ionicons name="checkmark" size={12} color="#fff" />}
                </View>
                <Text style={styles.rememberText}>Lưu mật khẩu</Text>
              </TouchableOpacity>

              <TouchableOpacity onPress={() => navigation.navigate('ForgotPassword')}>
                <Text style={styles.forgotText}>Quên mật khẩu?</Text>
              </TouchableOpacity>
            </View>

            <Button
              title={loading ? "Đang xử lý..." : "Đăng nhập ngay"}
              onPress={handleLogin}
              disabled={loading}
              style={styles.loginButton}
              textStyle={styles.loginButtonText}
            />

            <TouchableOpacity 
              style={styles.createAccountBtn}
              onPress={() => navigation.navigate('Register')}
            >
              <Text style={styles.createAccountText}>Tạo tài khoản mới</Text>
            </TouchableOpacity>

            <View style={styles.dividerContainer}>
              <View style={styles.line} />
              <Text style={styles.dividerText}>Hoặc</Text>
              <View style={styles.line} />
            </View>

            <SocialButton />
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
    height: 300,
    backgroundColor: Colors.primary, // Changed to Primary
    paddingHorizontal: 32,
    paddingTop: Platform.OS === 'ios' ? 80 : 60,
  },
  headerContentRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
  },
  decorativeShape: {
    position: 'absolute',
    right: -20,
    top: 0,
    width: 120,
    height: 120,
    justifyContent: 'center',
    alignItems: 'center',
  },
  blobCircle: {
    position: 'absolute',
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(255,255,255,0.15)',
    zIndex: 0,
  },
  flowerBgIcon: {
    zIndex: 1,
  },
  headerTextContainer: {
    flex: 3, // Give more room to text
  },
  mainTitle: {
    fontSize: 48,
    fontWeight: '900',
    color: '#FFFFFF', // White for dark bg
    marginBottom: 4,
  },
  subTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.8)', // Light white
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
    fontSize: 24,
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
  optionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 5,
    marginBottom: 32,
  },
  rememberMe: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  checkbox: {
    width: 20,
    height: 20,
    borderWidth: 2,
    borderColor: '#4CAF50',
    borderRadius: 10, // Circular like the image
    marginRight: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxChecked: {
    backgroundColor: '#4CAF50',
    borderColor: '#4CAF50',
  },
  rememberText: {
    fontSize: 13,
    color: '#1A1A1A',
    fontWeight: '700',
  },
  forgotText: {
    fontSize: 13,
    color: '#1A1A1A',
    fontWeight: '800',
    textDecorationLine: 'underline',
  },
  loginButton: {
    backgroundColor: Colors.secondary,
    height: 60,
    borderRadius: 20,
    marginBottom: 16,
    ...Platform.select({ ios: { shadowColor: Colors.secondary, shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.4, shadowRadius: 10 }, default: { elevation: 8, shadowColor: Colors.secondary } }),
  },
  loginButtonText: {
    fontSize: 16,
    fontWeight: '900',
    color: '#1A1A1A',
  },
  createAccountBtn: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  createAccountText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#1A1A1A',
  },
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 20,
  },
  line: {
    flex: 1,
    height: 1,
    backgroundColor: '#F0F0F0',
  },
  dividerText: {
    marginHorizontal: 15,
    color: '#999',
    fontSize: 12,
    fontWeight: '600',
  },
});