import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Text } from "../../components/common/CustomText";
import { View, StyleSheet, TouchableOpacity, Platform, KeyboardAvoidingView, ScrollView, StatusBar, Animated, Image } from 'react-native';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { SocialButton } from '../../components/common/SocialButton';
import axios from 'axios';
import { useAlert } from '../../contexts/AlertContext';
import { ENDPOINTS } from '../../constants/endpoints';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useTheme } from '../../contexts/ThemeContext';
import { useLoading } from '../../contexts/LoadingContext';

export const RegisterScreen = ({ navigation }: any) => {
  const { Colors } = useTheme();
  const styles = useMemo(() => getStyles(Colors), [Colors]);

  const { showAlert } = useAlert();
  const { setIsLoading } = useLoading();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);

  // Animation for decorative shapes
  const floatAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, { toValue: 1, duration: 5000, useNativeDriver: true }),
        Animated.timing(floatAnim, { toValue: 0, duration: 5000, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  const translateY = floatAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -20],
  });

  const scale = floatAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.1],
  });

  const handleRegister = async () => {
    if (!name || !email || !password || !confirmPassword) {
      return showAlert('Lỗi', 'Vui lòng nhập đầy đủ thông tin', 'error');
    }
    if (password !== confirmPassword) {
      return showAlert('Lỗi', 'Mật khẩu xác nhận không khớp', 'error');
    }

    setLoading(true);
    setIsLoading(true);
    try {
      const response = await axios.post(`${ENDPOINTS.API_URL}/auth/register`, {
        username: name,
        email: email,
        password: password, 
      });

      if (response.data.success) {
        showAlert('Thành công', 'Tài khoản đã được tạo! Vui lòng đăng nhập.', 'success', () => {
          navigation.navigate('Login');
        });
      }
    } catch (error: any) {
      const message = error.response?.data?.message || 'Đăng ký thất bại';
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
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Ionicons name="chevron-back" size={24} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
        <View style={styles.headerContentRow}>
          <View style={styles.headerTextContainer}>
            <Text 
              style={styles.mainTitle} 
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.7}
            >
              Tham gia
            </Text>
            <Text style={styles.subTitle}>Tạo tài khoản miễn phí</Text>
          </View>

          {/* Decorative Shape Right */}
          <Animated.View style={[
            styles.decorativeShape, 
            { transform: [{ translateY }, { scale }] }
          ]}>
            <View style={styles.blobSquare} />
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
            <Text style={styles.cardTitle}>Thông tin cá nhân</Text>
            <Text style={styles.cardDesc}>Điền đầy đủ thông tin bên dưới để bắt đầu học tập cùng cộng đồng.</Text>

            <View style={styles.formGroup}>
              <Text style={styles.inputLabel}>Họ và tên</Text>
              <Input
                icon="person-outline"
                placeholder="Nhập họ và tên của bạn"
                value={name}
                onChangeText={setName}
                containerStyle={styles.inputCustom}
              />
            </View>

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

            <View style={styles.formGroup}>
              <Text style={styles.inputLabel}>Xác nhận mật khẩu</Text>
              <Input
                icon="shield-checkmark-outline"
                placeholder="********"
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                isPassword
                containerStyle={styles.inputCustom}
              />
            </View>

            <Button
              title={loading ? "Đang tạo..." : "Đăng ký ngay"}
              onPress={handleRegister}
              disabled={loading}
              style={styles.registerButton}
              textStyle={styles.registerButtonText}
            />

            <TouchableOpacity 
              style={styles.backLoginBtn}
              onPress={() => navigation.navigate('Login')}
            >
              <Text style={styles.backLoginText}>Quay lại Đăng nhập</Text>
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
    backgroundColor: Colors.primary,
    paddingHorizontal: 24,
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
  },
  headerRow: {
    marginBottom: 10,
  },
  headerContentRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  decorativeShape: {
    position: 'absolute',
    right: -10,
    top: -20,
    width: 100,
    height: 100,
    justifyContent: 'center',
    alignItems: 'center',
  },
  blobSquare: {
    position: 'absolute',
    width: 100,
    height: 100,
    borderRadius: 30,
    backgroundColor: 'rgba(255,255,255,0.12)',
    transform: [{ rotate: '15deg' }],
  },
  decorIcon: {
    zIndex: 1,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTextContainer: {
    flex: 3,
  },
  mainTitle: {
    fontSize: 48,
    fontWeight: '900',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  subTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.8)',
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
  registerButton: {
    backgroundColor: Colors.secondary,
    height: 60,
    borderRadius: 20,
    marginTop: 10,
    marginBottom: 16,
    ...Platform.select({ ios: { shadowColor: Colors.secondary, shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.4, shadowRadius: 10 }, default: { elevation: 8, shadowColor: Colors.secondary } }),
  },
  registerButtonText: {
    fontSize: 16,
    fontWeight: '900',
    color: '#1A1A1A',
  },
  backLoginBtn: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  backLoginText: {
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
